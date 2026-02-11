/**
 * Classification Explainability Service
 *
 * Fixes FEAT-004: "Users see percentages but not WHY."
 *
 * This is a pure presentation layer — all scoring is already done by
 * FitScoreService. This module reads the pre-computed SchoolFitScore
 * and its nested DimensionScore[] / FitFactor[] to compose human-readable
 * explanations a 17-year-old can understand.
 *
 * Tone rules:
 * - Always honest but encouraging. Never discouraging.
 * - Use "your" and "you" — speak directly to the student.
 * - Reach  = "challenging but possible with the right preparation"
 * - Match  = "you're competitive here"
 * - Safety = "you're a strong candidate"
 * - NEVER guarantee admission.
 */

import type {
  SchoolFitScore,
  StudentFitProfile,
  DimensionScore,
  FitFactor,
  ClassificationExplanation,
} from '../../types/FitScore.types';

// ============================================
// Main Export: explainClassification
// ============================================

/**
 * Generate a full human-readable explanation of why a school is
 * classified as reach / match / safety for this student.
 *
 * @param fitScore - Pre-computed fit score from FitScoreService
 * @param student  - Student profile (used for context in improvement tips)
 * @returns ClassificationExplanation with headline, reasons, tips, highlights, disclaimer
 */
export function explainClassification(
  fitScore: SchoolFitScore,
  student: StudentFitProfile,
): ClassificationExplanation {
  const academic = findDimension(fitScore, 'academic');
  const gpaFactor = findFactor(academic, 0.45);
  const testFactor = findFactor(academic, 0.22);
  const ecFactor = findFactor(academic, 0.10);

  // --- Headline ---
  const headline = buildHeadline(fitScore.classification, academic, gpaFactor);

  // --- Primary reason (always academic-first) ---
  const primaryReason = buildPrimaryReason(gpaFactor, testFactor, academic);

  // --- Supporting factors (from non-academic dimensions, skip neutral) ---
  const supportingFactors = buildSupportingFactors(fitScore);

  // --- Improvement tips (reach only, max 2) ---
  const improvementTips = buildImprovementTips(
    fitScore.classification,
    gpaFactor,
    testFactor,
    ecFactor,
    fitScore.topConcerns,
  );

  // --- Fit highlights (positive aspects regardless of classification) ---
  const fitHighlights = buildFitHighlights(fitScore);

  // --- Data disclaimer ---
  const dataDisclaimer = buildDisclaimer(fitScore.classificationConfidence);

  return {
    headline,
    primaryReason,
    supportingFactors,
    improvementTips,
    fitHighlights,
    dataDisclaimer,
  };
}

// ============================================
// Helper Export: getQuickExplainer
// ============================================

/**
 * Returns a single-line explanation for display in the school card on the results page.
 *
 * Examples:
 * - "Reach — GPA gap (3.2 vs 3.7 avg). Strong outcomes, affordable."
 * - "Match — academics align, in-state tuition, good graduation rate."
 * - "Safety — above academic profile. Consider: higher net price."
 *
 * Aims for ~120 characters max.
 */
export function getQuickExplainer(fitScore: SchoolFitScore): string {
  const classification = capitalize(fitScore.classification);
  const academic = findDimension(fitScore, 'academic');
  const gpaFactor = findFactor(academic, 0.45);

  // Academic summary snippet
  let academicSnippet: string;
  if (gpaFactor) {
    const sv = gpaFactor.studentValue;
    const schv = gpaFactor.schoolValue;
    if (gpaFactor.impact === 'negative' && sv != null && schv != null) {
      academicSnippet = `GPA gap (${fmtValue(sv)} vs ${fmtValue(schv)} avg)`;
    } else if (gpaFactor.impact === 'positive' && sv != null && schv != null) {
      academicSnippet = `GPA ${fmtValue(sv)} above ${fmtValue(schv)} avg`;
    } else {
      academicSnippet = 'academics align';
    }
  } else {
    academicSnippet = 'limited academic data';
  }

  // Positive notes from topStrengths (factor names, max 2)
  const positiveNotes = fitScore.topStrengths
    .slice(0, 2)
    .map(f => shortenFactorName(f.name))
    .join(', ');

  // Concern note from topConcerns (first one, if any)
  const concernNote = fitScore.topConcerns.length > 0
    ? `Consider: ${shortenFactorName(fitScore.topConcerns[0].name).toLowerCase()}`
    : '';

  // Assemble
  let result = `${classification} — ${academicSnippet}`;
  if (positiveNotes) {
    result += `. ${positiveNotes}`;
  }
  if (concernNote) {
    result += `. ${concernNote}`;
  }

  // Truncate gracefully at ~120 chars
  if (result.length > 125) {
    result = result.slice(0, 122) + '...';
  }

  return result;
}

// ============================================
// Helper Export: getDimensionSummary
// ============================================

/**
 * Returns a short summary string for a single dimension.
 *
 * Examples:
 * - Academic:   "Your stats are above this school's typical range"
 * - Financial:  "Estimated cost: $18,200/yr for your income bracket"
 * - Culture:    "Medium school in a suburban setting"
 * - Outcomes:   "87% graduation rate, $62,000/yr median earnings"
 * - Geographic: "In-state, Northeast"
 */
export function getDimensionSummary(dimension: DimensionScore): string {
  switch (dimension.dimension) {
    case 'academic':
      return summarizeAcademic(dimension);
    case 'financial':
      return summarizeFinancial(dimension);
    case 'culture':
      return summarizeCulture(dimension);
    case 'outcomes':
      return summarizeOutcomes(dimension);
    case 'geographic':
      return summarizeGeographic(dimension);
    default:
      return dimension.label;
  }
}

// ============================================
// Internal: Headline Builder
// ============================================

function buildHeadline(
  classification: SchoolFitScore['classification'],
  academic: DimensionScore | null,
  gpaFactor: FitFactor | null,
): string {
  switch (classification) {
    case 'reach': {
      // Find the strongest negative academic factor for the headline
      const negFactor = academic?.factors.find(f => f.impact === 'negative');
      const reasonSnippet = negFactor
        ? lowercaseFirst(negFactor.explanation)
        : 'your academic profile is below the typical admitted student';
      return `This is a reach because ${reasonSnippet}`;
    }

    case 'match': {
      const posFactor = academic?.factors.find(f => f.impact === 'positive' || f.impact === 'neutral');
      const reasonSnippet = posFactor
        ? lowercaseFirst(posFactor.explanation)
        : 'your academics align with what this school looks for';
      return `This is a good match — ${reasonSnippet}`;
    }

    case 'safety': {
      const posFactor = academic?.factors.find(f => f.impact === 'positive');
      const reasonSnippet = posFactor
        ? lowercaseFirst(posFactor.explanation)
        : 'you\'re a strong candidate for admission';
      let headline = `This is a safety — ${reasonSnippet}`;

      // Overqualified nudge
      const isOverqualified = academic != null
        && academic.score > 85
        && gpaFactor?.explanation?.includes('well above');
      if (isOverqualified) {
        headline += '. Make sure this school offers what you\'re looking for academically';
      }

      return headline;
    }

    default:
      return 'Classification unavailable';
  }
}

// ============================================
// Internal: Primary Reason Builder
// ============================================

function buildPrimaryReason(
  gpaFactor: FitFactor | null,
  testFactor: FitFactor | null,
  academic: DimensionScore | null,
): string {
  // GPA factor is most important (weight 0.45)
  if (gpaFactor) return gpaFactor.explanation;
  // Fall back to test score factor (weight 0.22)
  if (testFactor) return testFactor.explanation;
  // Fall back to dimension-level reason
  if (academic?.reason) return academic.reason;
  return 'Academic data is limited — we couldn\'t determine a primary reason';
}

// ============================================
// Internal: Supporting Factors Builder
// ============================================

function buildSupportingFactors(fitScore: SchoolFitScore): string[] {
  const nonAcademic = fitScore.dimensions.filter(d => d.dimension !== 'academic');

  // Collect all non-neutral factors from non-academic dimensions, sorted by weight
  const significantFactors = nonAcademic
    .flatMap(d => d.factors)
    .filter(f => f.impact !== 'neutral')
    .sort((a, b) => b.weight - a.weight);

  // Take up to 3, using the explanation strings directly
  return significantFactors
    .slice(0, 3)
    .map(f => f.explanation);
}

// ============================================
// Internal: Improvement Tips Builder
// ============================================

function buildImprovementTips(
  classification: SchoolFitScore['classification'],
  gpaFactor: FitFactor | null,
  testFactor: FitFactor | null,
  ecFactor: FitFactor | null,
  topConcerns: FitFactor[],
): string[] {
  // Only generate tips for reach schools
  if (classification !== 'reach') return [];

  // If no concerns exist at all, skip
  if (topConcerns.length === 0) return [];

  const tips: string[] = [];

  if (gpaFactor?.impact === 'negative') {
    tips.push('Focus on keeping your grades as strong as possible this semester');
  }

  if (testFactor?.impact === 'negative') {
    tips.push('Preparing for and retaking the SAT/ACT could strengthen your application');
  }

  // Extracurricular factor — check if it exists and looks weak.
  // The ecFactor from FitScoreService has weight 0.10 in academic dimension.
  // We check the factor name to be sure we have the right one.
  if (ecFactor && ecFactor.name === 'Extracurricular Activities' && ecFactor.impact === 'negative') {
    tips.push('Strong extracurriculars and essays can help offset the academic gap');
  }

  // If we have no specific tips yet but there are concerns, add a general one
  if (tips.length === 0) {
    tips.push('A strong application essay and letters of recommendation can make a real difference');
  }

  return tips.slice(0, 2);
}

// ============================================
// Internal: Fit Highlights Builder
// ============================================

function buildFitHighlights(fitScore: SchoolFitScore): string[] {
  // Use pre-computed topStrengths
  if (fitScore.topStrengths.length > 0) {
    return fitScore.topStrengths
      .slice(0, 2)
      .map(f => f.explanation);
  }

  // Fallback: pick the best-scoring dimension
  const best = fitScore.dimensions.reduce(
    (a, b) => (a.score >= b.score ? a : b),
    fitScore.dimensions[0],
  );

  if (best && best.score >= 50) {
    return [`The ${best.dimension} fit is a strong point (${best.label})`];
  }

  return ['Every school on your list is worth exploring — fit is about more than numbers'];
}

// ============================================
// Internal: Disclaimer Builder
// ============================================

function buildDisclaimer(confidence: SchoolFitScore['classificationConfidence']): string {
  switch (confidence) {
    case 'high':
      return 'This assessment is based on comprehensive admissions and cost data.';
    case 'medium':
      return 'Some data points were unavailable. Actual fit may differ.';
    case 'low':
      return 'Limited data available for this school. Consider researching further.';
    default:
      return 'Data availability varies. Consider researching further.';
  }
}

// ============================================
// Internal: Dimension Summary Helpers
// ============================================

function summarizeAcademic(dim: DimensionScore): string {
  const gpaFactor = dim.factors.find(f => f.weight === 0.45 || f.name === 'GPA vs. School Average');
  if (gpaFactor) {
    const position = gpaFactor.impact === 'positive'
      ? 'above'
      : gpaFactor.impact === 'negative'
        ? 'below'
        : 'within';
    return `Your stats are ${position} this school's typical range`;
  }
  return dim.label;
}

function summarizeFinancial(dim: DimensionScore): string {
  const netPriceFactor = dim.factors.find(
    f => f.name === 'Net Price vs. Your Budget' || f.weight === 0.60,
  );
  if (netPriceFactor?.schoolValue) {
    return `Estimated cost: ${netPriceFactor.schoolValue} for your income bracket`;
  }
  return 'Cost data unavailable';
}

function summarizeCulture(dim: DimensionScore): string {
  const sizeFactor = dim.factors.find(f => f.name === 'Campus Size');
  const localeFactor = dim.factors.find(f => f.name === 'Campus Location Type');

  const sizeStr = sizeFactor?.schoolValue ? String(sizeFactor.schoolValue).split(' ')[0] : null;
  const localeStr = localeFactor?.schoolValue ? String(localeFactor.schoolValue) : null;

  if (sizeStr && localeStr) {
    return `${capitalize(sizeStr)} school in a ${localeStr} setting`;
  }
  if (sizeStr) return `${capitalize(sizeStr)}-sized school`;
  if (localeStr) return `School in a ${localeStr} setting`;
  return 'Campus details not available';
}

function summarizeOutcomes(dim: DimensionScore): string {
  const gradFactor = dim.factors.find(f => f.name === 'Graduation Rate');
  const earningsFactor = dim.factors.find(f => f.name === 'Graduate Earnings');

  const gradStr = gradFactor?.schoolValue ? String(gradFactor.schoolValue) : null;
  const earningsStr = earningsFactor?.schoolValue ? String(earningsFactor.schoolValue) : null;

  if (gradStr && earningsStr) {
    return `${gradStr} graduation rate, ${earningsStr} median earnings`;
  }
  if (gradStr) return `${gradStr} graduation rate`;
  if (earningsStr) return `${earningsStr} median earnings`;
  return 'Outcomes data not available';
}

function summarizeGeographic(dim: DimensionScore): string {
  const distanceFactor = dim.factors.find(f => f.name === 'Distance from Home');
  if (distanceFactor) {
    const studentState = distanceFactor.studentValue ? String(distanceFactor.studentValue) : null;
    const schoolState = distanceFactor.schoolValue ? String(distanceFactor.schoolValue) : null;
    const isInState = studentState && schoolState && studentState === schoolState;
    const label = isInState ? 'In-state' : 'Out-of-state';

    const regionFactor = dim.factors.find(f => f.name === 'Region Match');
    const region = regionFactor?.schoolValue ? String(regionFactor.schoolValue) : null;

    return region ? `${label}, ${region}` : label;
  }
  return 'Location details not available';
}

// ============================================
// Internal: Tiny Utilities
// ============================================

/** Find a dimension by name from a SchoolFitScore. */
function findDimension(
  fitScore: SchoolFitScore,
  name: string,
): DimensionScore | null {
  return fitScore.dimensions.find(d => d.dimension === name) ?? null;
}

/** Find a factor by approximate weight within a dimension. */
function findFactor(
  dim: DimensionScore | null,
  targetWeight: number,
): FitFactor | null {
  if (!dim) return null;
  // Find the factor closest to the target weight (within 0.05 tolerance)
  return dim.factors.find(f => Math.abs(f.weight - targetWeight) < 0.05) ?? null;
}

/** Capitalize first letter. */
function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Lowercase first letter (for embedding into a sentence). */
function lowercaseFirst(s: string): string {
  if (!s) return s;
  // Don't lowercase "Your" — it reads better in headlines
  if (s.startsWith('Your ') || s.startsWith('You ')) return s.charAt(0).toLowerCase() + s.slice(1);
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** Format a student/school value for compact display. */
function fmtValue(v: string | number | null): string {
  if (v == null) return '?';
  if (typeof v === 'number') {
    // GPA-like (small number)
    if (v < 5) return v.toFixed(1);
    // SAT-like or dollar-like
    return String(Math.round(v));
  }
  return String(v);
}

/** Shorten a factor name for compact one-liner display. */
function shortenFactorName(name: string): string {
  const shortMap: Record<string, string> = {
    'GPA vs. School Average': 'GPA match',
    'Test Scores vs. School Range': 'test scores',
    'AP/IB Course Rigor': 'AP rigor',
    'Extracurricular Activities': 'extracurriculars',
    'School Selectivity': 'selectivity',
    'Net Price vs. Your Budget': 'affordable',
    'Financial Aid Generosity': 'financial aid',
    'In-State Tuition Advantage': 'in-state tuition',
    'Graduation Rate': 'strong grad rate',
    'Graduate Earnings': 'good earnings',
    'Student Debt at Graduation': 'debt level',
    'Campus Size': 'campus size',
    'Campus Location Type': 'location type',
    'Distance from Home': 'distance',
    'Region Match': 'region',
    'Urban/Rural Setting': 'setting',
    'Campus Preferences': 'campus fit',
    'Location Preferences': 'location',
  };
  return shortMap[name] ?? name;
}
