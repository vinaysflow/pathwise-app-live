/**
 * Display Helper Functions
 *
 * Utilities for getting display properties (colors, icons, labels)
 * for classification categories and risk levels.
 */

import type { ClassificationCategory } from '../types/Classification.types';
import { DISPLAY_CONFIG, RISK_LEVELS } from '../constants/classificationConstants';

/**
 * Gets the Tailwind CSS gradient color class for a classification category
 *
 * @param category - Classification category
 * @returns Tailwind gradient string (e.g., "from-green-500 to-emerald-500")
 *
 * @example
 * getClassificationColor('safety') // "from-green-500 to-emerald-500"
 * getClassificationColor('reach')  // "from-orange-500 to-red-500"
 */
export function getClassificationColor(category: ClassificationCategory): string {
  return DISPLAY_CONFIG[category]?.color || DISPLAY_CONFIG.match.color;
}

/**
 * Gets the emoji icon for a classification category
 *
 * @param category - Classification category
 * @returns Emoji icon string
 *
 * @example
 * getClassificationIcon('safety') // "✅"
 * getClassificationIcon('reach')  // "🚀"
 */
export function getClassificationIcon(category: ClassificationCategory): string {
  return DISPLAY_CONFIG[category]?.icon || DISPLAY_CONFIG.match.icon;
}

/**
 * Gets the human-readable label for a classification category
 *
 * @param category - Classification category
 * @returns Label string (e.g., "Safety", "Possible Match")
 *
 * @example
 * getClassificationLabel('safety')   // "Safety"
 * getClassificationLabel('possible') // "Possible Match"
 */
export function getClassificationLabel(category: ClassificationCategory): string {
  return DISPLAY_CONFIG[category]?.label || 'Match';
}

/**
 * Gets the complete display configuration for a category
 *
 * @param category - Classification category
 * @returns Display config object with label, color, and icon
 *
 * @example
 * getClassificationDisplay('match')
 * // Returns: {
 * //   label: 'Match',
 * //   color: 'from-blue-500 to-cyan-500',
 * //   icon: '🎯',
 * //   category: 'match'
 * // }
 */
export function getClassificationDisplay(category: ClassificationCategory) {
  return DISPLAY_CONFIG[category] || DISPLAY_CONFIG.match;
}

/**
 * Determines risk level and color based on portfolio balance score
 *
 * @param score - Portfolio balance score (0-100)
 * @returns Risk level information
 *
 * @example
 * getRiskLevel(85)  // { level: 'LOW RISK', color: 'green' }
 * getRiskLevel(60)  // { level: 'MODERATE RISK', color: 'yellow' }
 * getRiskLevel(30)  // { level: 'HIGH RISK', color: 'red' }
 */
export function getRiskLevel(score: number): {
  level: 'LOW RISK' | 'MODERATE RISK' | 'HIGH RISK';
  color: 'green' | 'yellow' | 'red';
} {
  if (score >= RISK_LEVELS.low.threshold) {
    return {
      level: RISK_LEVELS.low.label,
      color: RISK_LEVELS.low.color,
    };
  }

  if (score >= RISK_LEVELS.moderate.threshold) {
    return {
      level: RISK_LEVELS.moderate.label,
      color: RISK_LEVELS.moderate.color,
    };
  }

  return {
    level: RISK_LEVELS.high.label,
    color: RISK_LEVELS.high.color,
  };
}

/**
 * Formats admission probability as a percentage string
 *
 * @param probability - Probability value (0-100 or 0-1)
 * @returns Formatted percentage string
 *
 * @example
 * formatProbability(75)   // "75%"
 * formatProbability(0.75) // "75%"
 */
export function formatProbability(probability: number): string {
  const percent = probability <= 1 ? probability * 100 : probability;
  return `${Math.round(percent)}%`;
}

/**
 * Gets a CSS class name for a risk level color
 *
 * @param riskColor - Risk color ('green', 'yellow', or 'red')
 * @param type - Type of CSS class ('text', 'bg', or 'border')
 * @returns Tailwind CSS class name
 *
 * @example
 * getRiskColorClass('green', 'text')   // "text-green-600"
 * getRiskColorClass('yellow', 'bg')    // "bg-yellow-500"
 * getRiskColorClass('red', 'border')   // "border-red-500"
 */
export function getRiskColorClass(
  riskColor: 'green' | 'yellow' | 'red',
  type: 'text' | 'bg' | 'border' = 'text'
): string {
  const colorMap = {
    green: {
      text: 'text-green-600',
      bg: 'bg-green-500',
      border: 'border-green-500',
    },
    yellow: {
      text: 'text-yellow-600',
      bg: 'bg-yellow-500',
      border: 'border-yellow-500',
    },
    red: {
      text: 'text-red-600',
      bg: 'bg-red-500',
      border: 'border-red-500',
    },
  };

  return colorMap[riskColor][type];
}

/**
 * Gets a descriptive message for a classification category
 *
 * @param category - Classification category
 * @param chance - Optional admission probability percentage
 * @returns Descriptive message
 *
 * @example
 * getClassificationDescription('safety', 90)
 * // "High probability of admission (90%)"
 *
 * getClassificationDescription('reach', 8)
 * // "Very competitive - requires exceptional application"
 */
export function getClassificationDescription(
  category: ClassificationCategory,
  chance?: number
): string {
  const descriptions = {
    safety: chance
      ? `High probability of admission (${chance}%)`
      : 'High probability of admission',
    match: chance
      ? `Good fit with solid chances (${chance}%)`
      : 'Good fit with solid chances',
    possible: chance
      ? `Competitive but attainable (${chance}%)`
      : 'Competitive but attainable',
    reach: chance
      ? `Very competitive - requires exceptional application (${chance}%)`
      : 'Very competitive - requires exceptional application',
  };

  return descriptions[category];
}
