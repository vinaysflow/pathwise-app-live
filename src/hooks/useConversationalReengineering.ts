/**
 * useConversationalReengineering
 *
 * When Vidya V2 returns a profileUpdateSuggestion, this hook:
 * 1. Parses the suggestion
 * 2. Runs matching engines client-side to compute impact diff
 * 3. Returns the diff for display (school reclassifications, new deal-breakers)
 * 4. Executes the profile update ONLY on explicit user confirmation
 */

import { useState, useCallback } from 'react';
import { calculateSchoolFit } from '../services/matching/FitScoreService';
import { updateUserProfile } from '../services/profileService';
import type { ProfileUpdateSuggestion } from '../services/counselor/contracts/CounselorContract';
import type { StudentFitProfile } from '../types/FitScore.types';
import type { School } from '../types/School.types';

// ============================================
// TYPES
// ============================================

export interface SchoolClassificationChange {
  schoolName: string;
  schoolId: string;
  oldClassification: string;
  newClassification: string;
  oldFitScore: number;
  newFitScore: number;
}

export interface ImpactDiff {
  fieldKey: string;
  currentValue: unknown;
  suggestedValue: unknown;
  confidence: number;
  schoolChanges: SchoolClassificationChange[];
  summary: string;
}

// ============================================
// FIELD KEY MAPPING
// ============================================

/**
 * Maps Vidya's fieldKey strings to StudentFitProfile property names
 * and the corresponding Supabase column name for persistence.
 */
const FIELD_KEY_MAP: Record<string, { fitProfileKey: keyof StudentFitProfile; dbColumn: string }> = {
  'testScores.sat': { fitProfileKey: 'satScore', dbColumn: 'sat_score' },
  'testScores.act': { fitProfileKey: 'actScore', dbColumn: 'act_score' },
  'gpa': { fitProfileKey: 'gpa', dbColumn: 'gpa' },
  'satScore': { fitProfileKey: 'satScore', dbColumn: 'sat_score' },
  'actScore': { fitProfileKey: 'actScore', dbColumn: 'act_score' },
  'apCourseCount': { fitProfileKey: 'apCourseCount', dbColumn: 'ap_course_count' },
  'budget': { fitProfileKey: 'budgetPreference', dbColumn: 'budget' },
  'homeState': { fitProfileKey: 'homeState', dbColumn: 'home_state' },
};

// ============================================
// HELPERS
// ============================================

function buildSummary(changes: SchoolClassificationChange[], fieldKey: string, suggestedValue: unknown): string {
  if (changes.length === 0) {
    return `Updating ${fieldKey} to ${String(suggestedValue)} would not change any school classifications.`;
  }

  const upgrades = changes.filter((c) => {
    const order = ['reach', 'match', 'safety'];
    return order.indexOf(c.newClassification) > order.indexOf(c.oldClassification);
  });
  const downgrades = changes.filter((c) => {
    const order = ['reach', 'match', 'safety'];
    return order.indexOf(c.newClassification) < order.indexOf(c.oldClassification);
  });

  const parts: string[] = [];
  if (upgrades.length > 0) {
    parts.push(`${upgrades.length} school${upgrades.length > 1 ? 's' : ''} would improve in classification`);
  }
  if (downgrades.length > 0) {
    parts.push(`${downgrades.length} school${downgrades.length > 1 ? 's' : ''} would drop in classification`);
  }
  return parts.join('; ') + '.';
}

// ============================================
// HOOK
// ============================================

export function useConversationalReengineering() {
  const [pendingSuggestion, setPendingSuggestion] = useState<ProfileUpdateSuggestion | null>(null);
  const [impactDiff, setImpactDiff] = useState<ImpactDiff | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  /**
   * Process a profileUpdateSuggestion from Vidya.
   * Computes hypothetical fit score changes for the student's school list.
   */
  const processSuggestion = useCallback(
    async (
      suggestion: ProfileUpdateSuggestion,
      currentFitProfile: StudentFitProfile,
      schools: School[],
    ) => {
      setPendingSuggestion(suggestion);
      setIsProcessing(true);

      try {
        const mapping = FIELD_KEY_MAP[suggestion.fieldKey];
        if (!mapping) {
          // Unknown field key — still show the suggestion but with no school changes
          setImpactDiff({
            fieldKey: suggestion.fieldKey,
            currentValue: suggestion.currentValue,
            suggestedValue: suggestion.suggestedValue,
            confidence: suggestion.confidence,
            schoolChanges: [],
            summary: `Vid suggests updating ${suggestion.fieldKey} to ${String(suggestion.suggestedValue)}.`,
          });
          return;
        }

        // Build hypothetical profile with the suggested change
        const hypotheticalProfile: StudentFitProfile = {
          ...currentFitProfile,
          [mapping.fitProfileKey]: suggestion.suggestedValue,
        };

        // Compute old and new fit scores for each school
        const schoolChanges: SchoolClassificationChange[] = [];

        for (const school of schools) {
          try {
            const oldResult = calculateSchoolFit(currentFitProfile, school);
            const newResult = calculateSchoolFit(hypotheticalProfile, school);

            if (oldResult.classification !== newResult.classification) {
              schoolChanges.push({
                schoolName: school.name,
                schoolId: oldResult.schoolId,
                oldClassification: oldResult.classification,
                newClassification: newResult.classification,
                oldFitScore: oldResult.overallScore,
                newFitScore: newResult.overallScore,
              });
            }
          } catch {
            // Skip schools that fail scoring (incomplete data)
          }
        }

        setImpactDiff({
          fieldKey: suggestion.fieldKey,
          currentValue: suggestion.currentValue,
          suggestedValue: suggestion.suggestedValue,
          confidence: suggestion.confidence,
          schoolChanges,
          summary: buildSummary(schoolChanges, suggestion.fieldKey, suggestion.suggestedValue),
        });
      } catch {
        // On any error, still show the suggestion without school changes
        setImpactDiff({
          fieldKey: suggestion.fieldKey,
          currentValue: suggestion.currentValue,
          suggestedValue: suggestion.suggestedValue,
          confidence: suggestion.confidence,
          schoolChanges: [],
          summary: 'Unable to compute impact. You can still confirm or dismiss this update.',
        });
      } finally {
        setIsProcessing(false);
      }
    },
    [],
  );

  /**
   * Execute the profile update via profileService.
   * ONLY called on explicit user confirmation.
   */
  const confirmUpdate = useCallback(
    async (userId: string): Promise<{ success: boolean; error?: string }> => {
      if (!pendingSuggestion) {
        return { success: false, error: 'No pending suggestion' };
      }

      const mapping = FIELD_KEY_MAP[pendingSuggestion.fieldKey];
      if (!mapping) {
        // Fall back to raw field key for unknown mappings
        try {
          await updateUserProfile(userId, {
            [pendingSuggestion.fieldKey]: pendingSuggestion.suggestedValue,
          });
          setPendingSuggestion(null);
          setImpactDiff(null);
          return { success: true };
        } catch (err) {
          return { success: false, error: (err as Error).message };
        }
      }

      try {
        await updateUserProfile(userId, {
          [mapping.dbColumn]: pendingSuggestion.suggestedValue,
        });
        setPendingSuggestion(null);
        setImpactDiff(null);
        return { success: true };
      } catch (err) {
        return { success: false, error: (err as Error).message };
      }
    },
    [pendingSuggestion],
  );

  /**
   * Dismiss the current suggestion without applying it.
   */
  const dismissSuggestion = useCallback(() => {
    setPendingSuggestion(null);
    setImpactDiff(null);
  }, []);

  return {
    pendingSuggestion,
    impactDiff,
    isProcessing,
    processSuggestion,
    confirmUpdate,
    dismissSuggestion,
  };
}
