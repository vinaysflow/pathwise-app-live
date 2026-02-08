/**
 * Outcome Prompt Hook
 *
 * Manages seasonal prompt display logic for outcome reporting.
 * Prompts users during admission season (April-June).
 */

import { useState, useEffect } from 'react';
import { OutcomeService } from '../services/outcomes/OutcomeService';
import { storageAdapter } from '../lib/storage';

const PROMPT_DISMISSAL_KEY = 'mypathwiz_outcome_prompt_dismissed';
const ADMISSION_SEASON_START_MONTH = 4; // April
const ADMISSION_SEASON_END_MONTH = 6; // June

/**
 * Check if current date is within admission season
 */
function isAdmissionSeason(): boolean {
  const now = new Date();
  const month = now.getMonth() + 1; // getMonth() returns 0-11
  return month >= ADMISSION_SEASON_START_MONTH && month <= ADMISSION_SEASON_END_MONTH;
}

/**
 * Check if prompt has been dismissed
 */
function isPromptDismissed(): boolean {
  try {
    const dismissed = storageAdapter.getItem(PROMPT_DISMISSAL_KEY);
    if (!dismissed) return false;

    const dismissedDate = new Date(dismissed);
    const now = new Date();
    // Reset dismissal after admission season ends
    if (now.getMonth() + 1 > ADMISSION_SEASON_END_MONTH) {
      storageAdapter.removeItem(PROMPT_DISMISSAL_KEY);
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Hook for managing outcome prompt display
 */
export function useOutcomePrompt(userId: string) {
  const [shouldShowPrompt, setShouldShowPrompt] = useState(false);

  useEffect(() => {
    // Check if we should show the prompt
    const inSeason = isAdmissionSeason();
    const dismissed = isPromptDismissed();
    const hasOutcomes = OutcomeService.getUserOutcomes(userId).length > 0;

    // Show prompt if:
    // - In admission season
    // - Not dismissed
    // - User has applications but no outcomes yet (or has some outcomes)
    setShouldShowPrompt(inSeason && !dismissed);
  }, [userId]);

  const dismissPrompt = () => {
    try {
      storageAdapter.setItem(PROMPT_DISMISSAL_KEY, new Date().toISOString());
      setShouldShowPrompt(false);
    } catch (error) {
      console.error('Error dismissing prompt:', error);
    }
  };

  return {
    shouldShowPrompt,
    dismissPrompt,
  };
}
