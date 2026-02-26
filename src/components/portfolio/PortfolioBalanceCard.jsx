import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import PortfolioStatBox from './PortfolioStatBox';
import BalanceScoreDisplay from './BalanceScoreDisplay';
import SmartRecommendations from './SmartRecommendations';
import { Analytics } from '../../services/analytics';

/**
 * PortfolioBalanceCard - Container Lego Brick Component
 *
 * Assembles all portfolio balance atomic components into a complete widget
 *
 * Design Philosophy: LEGO CONTAINER
 * - Composition: Assembles smaller bricks (StatBox, ScoreDisplay, SmartRecommendations)
 * - Single responsibility: Display complete portfolio balance
 * - Reusable: Works on Dashboard, Results page, any page
 * - Props down: Accepts portfolioBalance object, passes data to children
 *
 * TDD: Built test-first with integration testing
 *
 * @param {Object} portfolioBalance - Portfolio balance data from calculatePortfolioBalance()
 * @param {Object} student - Student profile with GPA, SAT, etc.
 * @param {Array} applications - Current applications
 * @param {Array} allSchools - All available schools from database
 * @param {Function} onAddSchool - Callback when user adds a school from recommendations
 */
const PortfolioBalanceCard = ({ portfolioBalance, student, applications, allSchools, onAddSchool }) => {
  // Don't render if no data or no schools
  if (!portfolioBalance || portfolioBalance.total === 0) {
    return null;
  }

  const { safety, match, reach, possible, total, score, riskLevel, riskColor, recommendations } = portfolioBalance;

  const hasTrackedRef = useRef(false);
  useEffect(() => {
    if (portfolioBalance && !hasTrackedRef.current) {
      hasTrackedRef.current = true;
      Analytics.track('Portfolio Balance Score Viewed', {
        reach_count: reach,
        match_count: match,
        safety_count: safety,
        possible_count: possible,
        total_schools: total,
        balance_score: score,
        risk_level: riskLevel,
        is_balanced: riskLevel === 'LOW RISK',
      });
    }
  }, [portfolioBalance]);

  return (
    <div className="glass rounded-xl p-5 md:p-6">
      {/* Title */}
      <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
        <span>📊</span>
        Portfolio Balance
      </h2>

      {/* 4-column grid of stat boxes */}
      <div className="grid grid-cols-4 gap-3 md:gap-4 mb-4" data-testid="stat-grid">
        <PortfolioStatBox
          count={reach}
          label="Reach"
          ideal="2-3 ideal"
          color="red"
        />
        <PortfolioStatBox
          count={match}
          label="Match"
          ideal="4-6 ideal"
          color="yellow"
        />
        <PortfolioStatBox
          count={safety}
          label="Safety"
          ideal="2-3 ideal"
          color="green"
        />
        <PortfolioStatBox
          count={possible}
          label="Possible"
          ideal="Info"
          color="amber"
        />
      </div>

      {/* Balance Score Display */}
      <BalanceScoreDisplay
        score={score}
        riskLevel={riskLevel}
        riskColor={riskColor}
        total={total}
      />

      {/* Smart Recommendations */}
      <SmartRecommendations
        portfolioBalance={portfolioBalance}
        student={student}
        applications={applications}
        allSchools={allSchools}
        onAddSchool={onAddSchool}
      />
    </div>
  );
};

PortfolioBalanceCard.propTypes = {
  portfolioBalance: PropTypes.shape({
    safety: PropTypes.number.isRequired,
    match: PropTypes.number.isRequired,
    reach: PropTypes.number.isRequired,
    possible: PropTypes.number.isRequired,
    total: PropTypes.number.isRequired,
    score: PropTypes.number.isRequired,
    riskLevel: PropTypes.oneOf(['LOW RISK', 'MODERATE RISK', 'HIGH RISK']).isRequired,
    riskColor: PropTypes.oneOf(['green', 'yellow', 'red']).isRequired,
    recommendations: PropTypes.arrayOf(PropTypes.string)
  }),
  student: PropTypes.shape({
    gpa: PropTypes.number,
    satScore: PropTypes.number,
    actScore: PropTypes.number,
  }),
  applications: PropTypes.arrayOf(PropTypes.object),
  allSchools: PropTypes.arrayOf(PropTypes.object),
  onAddSchool: PropTypes.func,
};

export default PortfolioBalanceCard;
