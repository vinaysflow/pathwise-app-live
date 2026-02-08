import React, { useMemo } from 'react';
import { useBatchSchoolEarnings } from '../../hooks/useSchoolEarnings';
import SchoolCard from './SchoolCard';

/**
 * School Section Component - P1.11 Mobile Responsive
 * Displays a category of schools (reach/match/safety)
 */
const SchoolSection = ({
  title,
  description,
  schools,
  showMore,
  setShowMore,
  onAddToApplications,
  onViewDetails,
  onCompare,
  userProfile,
  normalizedProfile,
  color
}) => {
  // Use normalized profile for consistent major access
  const studentMajor = normalizedProfile?.major;

  const displayCount = showMore ? schools.length : Math.min(3, schools.length);
  const displayedSchools = schools.slice(0, displayCount);
  const earningsRequests = useMemo(() => {
    if (!studentMajor) return [];
    return displayedSchools
      .map((school) => {
        const rawScorecardId =
          school.college_scorecard_id ||
          school.scorecard_id ||
          (typeof school.id === 'string' && school.id.startsWith('school-')
            ? school.id.replace('school-', '')
            : '');
        return {
          schoolId: String(school.id || school.name),
          scorecardId: rawScorecardId || '',
          majorName: studentMajor,
        };
      })
      .filter((request) => request.scorecardId);
  }, [displayedSchools, studentMajor]);

  const { earningsMap, isLoading: earningsLoading } = useBatchSchoolEarnings(earningsRequests);

  const colorClasses = {
    red: 'border-red-500/30 bg-red-500/5',
    yellow: 'border-yellow-500/30 bg-yellow-500/5',
    green: 'border-green-500/30 bg-green-500/5'
  };

  return (
    <div className={`glass rounded-xl p-4 md:p-6 mb-6 border ${colorClasses[color]}`}>
      <div className="mb-4 md:mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-white mb-2">{title}</h2>
        <p className="text-white/70 text-sm md:text-base">{description}</p>
        <p className="text-white/50 text-xs md:text-sm mt-1">{schools.length} schools</p>
      </div>

      {/* Mobile: 1 column, Tablet: 2 columns, Desktop: 3 columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {displayedSchools.map((school) => {
          const schoolId = String(school.id || school.name);
          const cached = earningsMap.get(schoolId);
          return (
            <SchoolCard
              key={schoolId}
              school={school}
              userProfile={userProfile}
              onAddToApplications={onAddToApplications}
              onViewDetails={onViewDetails}
              onCompare={onCompare}
              studentMajor={studentMajor}
              prefetchedEarnings={
                cached
                  ? {
                      medianEarnings5yr: cached.earnings?.medianEarnings5yr,
                      medianEarnings4yr: cached.earnings?.medianEarnings4yr,
                      medianEarnings1yr: cached.earnings?.medianEarnings1yr,
                      isLoading: earningsLoading,
                    }
                  : undefined
              }
            />
          );
        })}
      </div>

      {schools.length > 3 && (
        <div className="mt-4 md:mt-6 text-center">
          <button
            onClick={() => setShowMore(!showMore)}
            className="w-full md:w-auto px-6 py-2.5 md:py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors text-sm md:text-base font-medium"
          >
            {showMore ? '👆 Show Less' : `👇 Show ${schools.length - 3} More`}
          </button>
        </div>
      )}
    </div>
  );
};

export default SchoolSection;
