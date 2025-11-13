import React from 'react';
import PropTypes from 'prop-types';

/**
 * Letter Grade Display Component
 *
 * Displays portfolio balance score as a letter grade (A+ to F) with emoji
 * Inspired by Scoir's Balanced List Score for instant clarity
 *
 * Grade Scale:
 * - A+ (95-100): 🏆 Trophy - Excellent balance
 * - A (90-94): 💎 Gem - Great balance
 * - A- (85-89): 🌟 Star - Very good balance
 * - B+ (80-84): 👍 Thumbs up - Good balance
 * - B (75-79): ✅ Check - Solid balance
 * - B- (70-74): 👌 OK - Acceptable balance
 * - C+ (65-69): 🤔 Thinking - Needs improvement
 * - C (60-64): 😐 Neutral - Requires attention
 * - D (50-59): ⚠️ Warning - High risk
 * - F (<50): 🚨 Alert - Very high risk
 */
const LetterGradeDisplay = ({ score = 0 }) => {
  /**
   * Map score to letter grade
   * @param {number} score - Portfolio balance score (0-100)
   * @returns {string} Letter grade
   */
  const getLetterGrade = (score) => {
    if (score >= 95) return 'A+';
    if (score >= 90) return 'A';
    if (score >= 85) return 'A-';
    if (score >= 80) return 'B+';
    if (score >= 75) return 'B';
    if (score >= 70) return 'B-';
    if (score >= 65) return 'C+';
    if (score >= 60) return 'C';
    if (score >= 50) return 'D';
    return 'F';
  };

  /**
   * Map letter grade to emoji
   * @param {string} grade - Letter grade
   * @returns {string} Emoji
   */
  const getEmoji = (grade) => {
    const emojiMap = {
      'A+': '🏆',
      'A': '💎',
      'A-': '🌟',
      'B+': '👍',
      'B': '✅',
      'B-': '👌',
      'C+': '🤔',
      'C': '😐',
      'D': '⚠️',
      'F': '🚨'
    };
    return emojiMap[grade] || '❓';
  };

  /**
   * Map letter grade to color class
   * @param {string} grade - Letter grade
   * @returns {string} Tailwind color class
   */
  const getColorClass = (grade) => {
    if (grade.startsWith('A')) return 'text-green-400';
    if (grade.startsWith('B')) return 'text-yellow-400';
    if (grade.startsWith('C')) return 'text-orange-400';
    return 'text-red-400'; // D or F
  };

  const letterGrade = getLetterGrade(score);
  const emoji = getEmoji(letterGrade);
  const colorClass = getColorClass(letterGrade);

  return (
    <div className="flex items-center justify-center gap-2">
      <span
        className="text-2xl md:text-3xl"
        data-testid="grade-emoji"
        role="img"
        aria-label={`Grade: ${letterGrade}`}
      >
        {emoji}
      </span>
      <span
        className={`text-3xl md:text-4xl font-bold ${colorClass}`}
        data-testid="letter-grade"
      >
        {letterGrade}
      </span>
    </div>
  );
};

LetterGradeDisplay.propTypes = {
  score: PropTypes.number
};

export default LetterGradeDisplay;
