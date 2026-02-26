import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { syncService } from '../services/sync/SyncService';
import { useProfile } from '../hooks/useProfile';
import { MarketConfig } from '../config/market';
import { TimelineManager } from '../services/timeline/core/TimelineManager';

/**
 * ParentDashboardPage (read-only v1)
 *
 * Demo intent:
 * - Reuses the student's data (same session) but renders a parent-friendly view
 * - No write actions, no editing
 */
const ParentDashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [testEvents, setTestEvents] = useState([]);
  const [applications, setApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(true);

  const { profile } = useProfile();

  useEffect(() => {
    if (!user?.id) { setAppsLoading(false); return; }

    syncService
      .readMany('user_applications', { column: 'user_id', value: user.id }, {
        cacheKey: `sync_applications_${user.id}`,
        select: '*',
        orderBy: { column: 'created_at', ascending: false },
      })
      .then((data) => {
        setApplications(data ?? []);
        setAppsLoading(false);
      })
      .catch(() => {
        setAppsLoading(false);
      });
  }, [user?.id]);

  // Guard: only meaningful for India demo market
  if (!MarketConfig.isIndia) {
    return <Navigate to="/dashboard" replace />;
  }

  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const upcomingDeadlines = applications
    .filter(a => a?.deadline_date || a?.deadline)
    .map(a => ({
      ...a,
      _deadline: new Date(a.deadline_date || a.deadline),
    }))
    .filter(a => !Number.isNaN(a._deadline.getTime()))
    .filter(a => a._deadline >= now && a._deadline <= sevenDaysFromNow)
    .sort((a, b) => a._deadline - b._deadline)
    .slice(0, 6);

  const reachCount = applications.filter(a => a.category === 'reach').length;
  const matchCount = applications.filter(a => a.category === 'match' || a.category === 'target').length;
  const safetyCount = applications.filter(a => a.category === 'safety').length;

  useEffect(() => {
    try {
      const manager = new TimelineManager();
      const upcoming = manager
        .getUpcomingMilestones(120)
        .filter(e => e.milestone.type === 'test')
        .slice(0, 6);
      setTestEvents(upcoming);
    } catch (e) {
      console.warn('Failed to load test timeline for parent view', e);
      setTestEvents([]);
    }
  }, []);

  return (
    <div className="fade-in space-y-4 md:space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-1">
            Parent Dashboard
          </h1>
          <p className="text-sm md:text-base text-white/70">
            Viewing {profile.fullName || profile._raw?.full_name || 'student'} • Grade {profile.grade || '—'} • India
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
        >
          Back to Student View
        </button>
      </div>

      {/* Progress summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        {appsLoading ? (
          <div className="glass rounded-xl p-5 md:p-6 animate-pulse">
            <div className="h-8 w-8 bg-white/10 rounded mb-2" />
            <div className="h-4 bg-white/10 rounded w-3/4 mb-2" />
            <div className="h-3 bg-white/10 rounded w-1/2" />
          </div>
        ) : (
          <div className="glass rounded-xl p-5 md:p-6">
            <div className="text-3xl mb-2">✅</div>
            <div className="text-white font-semibold text-base md:text-lg">Progress</div>
            <div className="text-white/70 text-sm mt-1">
              Applications: {applications.length} • Reach/Match/Safety: {reachCount}/{matchCount}/{safetyCount}
            </div>
          </div>
        )}

        <div className="glass rounded-xl p-5 md:p-6">
          <div className="text-3xl mb-2">💰</div>
          <div className="text-white font-semibold text-base md:text-lg">Budget</div>
          <div className="text-white/70 text-sm mt-1">
            {profile.budget ? `Target: ${profile.budget}` : 'Set a budget to get cost guidance'}
          </div>
        </div>

        <div className="glass rounded-xl p-5 md:p-6">
          <div className="text-3xl mb-2">🧪</div>
          <div className="text-white font-semibold text-base md:text-lg">Tests</div>
          <div className="text-white/70 text-sm mt-1">
            SAT: {profile.satScore ?? profile._raw?.sat_score ?? '—'} • TOEFL: {profile._raw?.toefl_score ?? '—'}
          </div>
        </div>
      </div>

      {/* Upcoming deadlines */}
      <div className="glass rounded-xl p-5 md:p-6">
        <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
          <span>⏰</span>
          <span>Upcoming Deadlines (Next 7 Days)</span>
        </h2>
        {upcomingDeadlines.length === 0 ? (
          <div className="text-white/60 text-sm">
            No deadlines in the next week. (For the demo, deadlines are driven by the student’s applications.)
          </div>
        ) : (
          <div className="space-y-3">
            {upcomingDeadlines.map((app, idx) => (
              <div key={app.id || idx} className="bg-white/5 rounded-lg p-3 md:p-4">
                <div className="text-white font-medium text-sm md:text-base">
                  {app.school_name || app.schoolName || 'School'}
                </div>
                <div className="text-white/60 text-xs md:text-sm mt-1">
                  Due: {app._deadline.toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SAT/TOEFL timeline */}
      <div className="glass rounded-xl p-5 md:p-6">
        <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
          <span>📅</span>
          <span>SAT + TOEFL Timeline</span>
        </h2>
        {testEvents.length === 0 ? (
          <div className="text-white/60 text-sm">
            Add SAT/TOEFL test dates in the student profile to populate this timeline.
          </div>
        ) : (
          <div className="space-y-3">
            {testEvents.map(e => (
              <div key={e.id} className="bg-white/5 rounded-lg p-3 md:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-white font-medium text-sm md:text-base truncate">
                      {e.milestone.title}
                    </div>
                    <div className="text-white/60 text-xs md:text-sm mt-1">
                      {e.milestone.date.toLocaleDateString()} • {e.urgencyMessage}
                    </div>
                  </div>
                  <span className="px-2 md:px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-white/70 whitespace-nowrap">
                    {e.urgencyLevel}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ParentDashboardPage;

