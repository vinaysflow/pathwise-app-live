/**
 * Round Advisor Service
 *
 * Recommends ED/EA/REA/RD application round for each school on a
 * student's list. This is one of the most valuable things private
 * counselors provide.
 *
 * Pure function service: static methods, no side effects, no DB writes.
 * Called only by Vid — does NOT modify GoalValidationOrchestrator.
 */

// ============================================
// TYPES
// ============================================

export type ApplicationRound = 'ED' | 'EA' | 'REA' | 'RD';

export interface RoundRecommendation {
  round: ApplicationRound;
  confidence: number; // 0-100
  reasoning: string;
  considerations: string[];
}

export interface RoundInput {
  grade: number;
  schoolName: string;
  classification: 'reach' | 'match' | 'safety';
  fitScore: number; // 0-100
  academicDimensionScore?: number; // 0-100
  demonstratedInterestImportance:
    | 'very_important'
    | 'important'
    | 'considered'
    | 'not_considered'
    | 'unknown';
  yieldRate?: number; // 0-1
  canAffordBinding: boolean;
  edSlotUsed: boolean;
  hasNarrativeAlignment: boolean;
  acceptanceRate?: number; // 0-1
}

// ============================================
// SERVICE
// ============================================

export class RoundAdvisorService {
  /**
   * Main entry: recommend an application round for a school.
   */
  static computeRoundRecommendation(input: RoundInput): RoundRecommendation {
    try {
      // ── Hard rules (override everything) ───────────────────

      // Grade <= 10: too early for round strategy
      if (input.grade <= 10) {
        return {
          round: 'RD',
          confidence: 95,
          reasoning: `It's too early to plan application rounds. Focus on building your profile and exploring schools.`,
          considerations: [
            'Round strategy becomes relevant in junior and senior year',
            'Use this time to identify your top-choice schools',
          ],
        };
      }

      // Safety school: never waste ED
      if (input.classification === 'safety') {
        return {
          round: 'RD',
          confidence: 92,
          reasoning: `${input.schoolName} is a safety school — applying ED here wastes your most strategic tool. Save ED for a reach school where the acceptance rate boost matters.`,
          considerations: [
            'ED is most valuable when applied to reach schools',
            'Safety schools have high enough acceptance rates that round choice matters less',
            'Apply EA if available for an early acceptance to reduce stress',
          ],
        };
      }

      // Can't afford binding ED
      if (!input.canAffordBinding) {
        return RoundAdvisorService.recommendNonBinding(input);
      }

      // ED slot already used
      if (input.edSlotUsed) {
        return RoundAdvisorService.recommendNonBinding(input);
      }

      // ── ED candidacy scoring ───────────────────────────────

      return RoundAdvisorService.evaluateEDCandidacy(input);
    } catch {
      return {
        round: 'RD',
        confidence: 50,
        reasoning: `Regular Decision is the safest default for ${input.schoolName}.`,
        considerations: ['Unable to compute a specific recommendation — consider discussing with your counselor'],
      };
    }
  }

  // ── Private helpers ────────────────────────────────────────

  /**
   * Recommend EA or RD (when ED is not an option).
   */
  private static recommendNonBinding(input: RoundInput): RoundRecommendation {
    const considerations: string[] = [];

    if (!input.canAffordBinding) {
      considerations.push(
        'ED is binding — you cannot negotiate financial aid. Since affordability is a concern, avoid ED.',
      );
    }

    if (input.edSlotUsed) {
      considerations.push(
        'You already have an ED school selected. You can only apply ED to one school.',
      );
    }

    // Reach schools benefit more from EA
    if (input.classification === 'reach') {
      considerations.push(
        `EA still signals interest and may offer a slight advantage at ${input.schoolName}`,
        'If the school offers Restrictive Early Action (REA), it can be a strong alternative to ED',
      );

      return {
        round: 'EA',
        confidence: 75,
        reasoning: `Early Action is recommended for ${input.schoolName}. It shows interest without a binding commitment, and you'll receive your decision earlier.`,
        considerations,
      };
    }

    // Match schools: EA is nice but RD is fine too
    considerations.push(
      'For match schools, the round matters less than the quality of your application',
    );

    return {
      round: 'EA',
      confidence: 65,
      reasoning: `Early Action is a solid choice for ${input.schoolName}. Apply early to get your decision sooner and reduce senior-year stress.`,
      considerations,
    };
  }

  /**
   * Evaluate whether ED is the right call for this school.
   * Only called when: canAfford=true, edSlotUsed=false, not safety, grade >= 11.
   */
  private static evaluateEDCandidacy(input: RoundInput): RoundRecommendation {
    let edScore = 0;
    const considerations: string[] = [];

    // ── Classification factor ────────────────────────────────

    if (input.classification === 'reach') {
      edScore += 30;
      considerations.push('ED provides the biggest acceptance rate boost for reach schools');
    } else if (input.classification === 'match') {
      edScore += 10;
      considerations.push('For match schools, consider saving ED for a reach school where the boost matters more');
    }

    // ── Academic position factor ─────────────────────────────

    const academic = input.academicDimensionScore;
    if (academic != null) {
      if (academic >= 35 && academic <= 65) {
        // Borderline: ED boost is most impactful here
        edScore += 25;
        considerations.push(
          `Your academic profile is borderline for ${input.schoolName} — ED can provide the decisive edge`,
        );
      } else if (academic < 35) {
        // Large gap: ED helps less
        edScore += 5;
        considerations.push(
          `There is a significant academic gap — ED helps, but may not be enough to close it`,
        );
      } else {
        // Strong academic position: ED is less necessary
        edScore += 10;
        considerations.push(
          'Your academics are strong for this school — ED is less critical but still strategic',
        );
      }
    }

    // ── Acceptance rate factor ───────────────────────────────

    if (input.acceptanceRate != null) {
      if (input.acceptanceRate < 0.15) {
        edScore += 15;
        considerations.push(
          `${input.schoolName}'s acceptance rate is very low (${(input.acceptanceRate * 100).toFixed(0)}%) — ED typically doubles or triples your odds at highly selective schools`,
        );
      } else if (input.acceptanceRate < 0.30) {
        edScore += 10;
        considerations.push(
          `${input.schoolName}'s acceptance rate is ${(input.acceptanceRate * 100).toFixed(0)}% — ED provides a meaningful boost`,
        );
      }
    }

    // ── Demonstrated interest factor ─────────────────────────

    if (
      input.demonstratedInterestImportance === 'very_important' ||
      input.demonstratedInterestImportance === 'important'
    ) {
      edScore += 10;
      considerations.push(
        `${input.schoolName} values demonstrated interest — ED is the strongest possible signal`,
      );
    }

    // ── Narrative alignment factor ───────────────────────────

    if (input.hasNarrativeAlignment) {
      edScore += 5;
      considerations.push(
        'Your positioning statement aligns well with this school — a strong narrative makes ED more strategic',
      );
    }

    // ── Yield rate factor (negative) ─────────────────────────

    if (input.yieldRate != null && input.yieldRate > 0.50) {
      edScore -= 10;
      considerations.push(
        `${input.schoolName} already has a high yield rate (${(input.yieldRate * 100).toFixed(0)}%) — the ED acceptance rate boost may be smaller than at lower-yield schools`,
      );
    }

    // ── Grade factor ─────────────────────────────────────────

    if (input.grade === 11) {
      considerations.push(
        'As a junior, this recommendation is for planning purposes. Finalize your ED choice in the fall of senior year.',
      );
    }

    // ── Decision ─────────────────────────────────────────────

    if (edScore >= 50) {
      return {
        round: 'ED',
        confidence: Math.min(edScore + 20, 95),
        reasoning: `Early Decision is strongly recommended for ${input.schoolName}. The binding commitment signals ${input.schoolName} is your top choice, and the acceptance rate boost is most impactful given your profile.`,
        considerations,
      };
    }

    if (edScore >= 30) {
      return {
        round: 'ED',
        confidence: Math.min(edScore + 15, 80),
        reasoning: `Early Decision is a good strategic option for ${input.schoolName}. Consider whether this is truly your top choice before committing.`,
        considerations,
      };
    }

    // Not enough signal for ED — recommend EA
    return {
      round: 'EA',
      confidence: 70,
      reasoning: `Early Action is the better fit for ${input.schoolName}. It gives you an early decision without a binding commitment, which is ideal since ED may be better used elsewhere.`,
      considerations,
    };
  }
}
