import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { EssayService } from '../services/essays/EssayService';
import { SchoolService } from '../services/schools/SchoolService';
import { StorageHelper } from '../utils/storage';
import GuestModeBanner from '../components/ui/GuestModeBanner';

/**
 * Dashboard Page - Real Supabase Data
 *
 * Main dashboard showing overview of user's college planning progress
 * Wired to real data from Supabase (no mock data)
 */

const DashboardPage = () => {
  const { user, userRole } = useAuth();
  const navigate = useNavigate();

  // State for real data
  const [applications, setApplications] = useState([]);
  const [essays, setEssays] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load real data on mount
  useEffect(() => {
    async function loadDashboardData() {
      setLoading(true);
      setError(null);

      try {
        // Check if guest mode
        const isGuest = StorageHelper.isGuest(user);
        console.log(`🔍 DashboardPage: Guest mode: ${isGuest}`);

        if (isGuest) {
          // GUEST MODE: Load from localStorage
          console.log('💾 Guest mode - loading from localStorage');

          const appsData = StorageHelper.load('applications') || [];
          const essaysData = StorageHelper.load('essays') || [];
          const schoolsData = await SchoolService.getAll(); // Schools still from API

          console.log('✅ DashboardPage: Loaded from localStorage:', {
            applications: appsData.length,
            essays: essaysData.length,
            schools: schoolsData.length
          });

          setApplications(appsData);
          setEssays(essaysData);
          setSchools(schoolsData);
        } else {
          // AUTHENTICATED MODE: Load from database
          if (!user?.id) {
            console.log('⚠️ DashboardPage: No user.id, setting empty data');
            setApplications([]);
            setEssays([]);
            setSchools([]);
            setLoading(false);
            return;
          }

          console.log('🔐 Authenticated mode - loading from database');

          const [appsData, essaysData, schoolsData] = await Promise.all([
            ApplicationsService.getAll(user.id),
            EssayService.getAll(user.id),
            SchoolService.getAll()
          ]);

          console.log('✅ DashboardPage: Loaded from database:', {
            applications: appsData?.length || 0,
            essays: essaysData?.length || 0,
            schools: schoolsData?.length || 0
          });

          setApplications(appsData || []);
          setEssays(essaysData || []);
          setSchools(schoolsData || []);
        }
      } catch (err) {
        console.error('Dashboard load error:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [user]);

  // Calculate real stats from loaded data
  const totalApplications = applications.length;
  const inProgress = applications.filter(a => a.status === 'in_progress').length;
  const submitted = applications.filter(a => a.status === 'submitted').length;
  const notStarted = applications.filter(a => a.status === 'not_started').length;

  const totalEssays = essays.length;
  const draftEssays = essays.filter(e => e.status === 'drafting').length;
  const completeEssays = essays.filter(e => e.status === 'complete').length;

  // Deadline Stats (next 7 days)
  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const upcomingDeadlines = applications.filter(a => {
    if (!a.deadline_date) return false;
    const deadline = new Date(a.deadline_date);
    return deadline >= now && deadline <= sevenDaysFromNow;
  });

  // Portfolio Balance
  const reachApps = applications.filter(a => a.category === 'reach').length;
  const matchApps = applications.filter(a => a.category === 'match' || a.category === 'target').length;
  const safetyApps = applications.filter(a => a.category === 'safety').length;

  // Build stats array with real data
  const stats = [
    {
      label: 'Applications',
      value: totalApplications,
      icon: '📝',
      color: 'bg-green-500',
      detail: `${submitted} submitted, ${inProgress} in progress`,
      link: '/applications'
    },
    {
      label: 'Essays',
      value: totalEssays,
      icon: '✍️',
      color: 'bg-purple-500',
      detail: `${completeEssays} complete, ${draftEssays} drafts`,
      link: '/essays'
    },
    {
      label: 'Deadlines',
      value: upcomingDeadlines.length,
      icon: '⏰',
      color: 'bg-red-500',
      detail: 'Next 7 days',
      link: '/applications'
    },
    {
      label: 'Schools',
      value: schools.length,
      icon: '🏫',
      color: 'bg-blue-500',
      detail: `${reachApps} reach, ${matchApps} match, ${safetyApps} safety`,
      link: '/schools'
    },
  ];

  // Loading state
  if (loading) {
    return (
      <div className="fade-in flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-white/70">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="fade-in flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Calculate summary stats for banner (from alpha)
  const avgAdmissionProbability = applications.length > 0
    ? Math.round(
        applications.reduce((sum, app) => sum + (app.admission_probability || 0), 0) / applications.length
      )
    : 0;

  const totalFinancialAid = applications.reduce((sum, app) => {
    return sum + (app.estimated_financial_aid || 0);
  }, 0);

  const formatCurrency = (amount) => {
    if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
    if (amount >= 1000) return `$${(amount / 1000).toFixed(0)}K`;
    return `$${amount}`;
  };

  return (
    <div className="fade-in space-y-4 md:space-y-6">
      <GuestModeBanner />

      {/* Summary Banner (from alpha) */}
      {totalApplications > 0 && (
        <div className="glass rounded-xl p-4 md:p-5 border-2 border-purple-500/30">
          <div className="flex flex-wrap items-center justify-center gap-3 md:gap-6 text-center">
            <div className="flex items-center gap-2">
              <span className="text-2xl md:text-3xl">🎯</span>
              <div>
                <div className="text-xl md:text-2xl font-bold text-white">
                  {totalApplications}/{schools.length} School{totalApplications !== 1 ? 's' : ''}
                </div>
                <div className="text-xs md:text-sm text-white/60">Applications</div>
              </div>
            </div>

            {avgAdmissionProbability > 0 && (
              <>
                <div className="hidden md:block text-white/30">•</div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl md:text-3xl">📊</span>
                  <div>
                    <div className="text-xl md:text-2xl font-bold text-green-400">
                      {avgAdmissionProbability}% Avg
                    </div>
                    <div className="text-xs md:text-sm text-white/60">Admission Chance</div>
                  </div>
                </div>
              </>
            )}

            {totalFinancialAid > 0 && (
              <>
                <div className="hidden md:block text-white/30">•</div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl md:text-3xl">💰</span>
                  <div>
                    <div className="text-xl md:text-2xl font-bold text-purple-400">
                      {formatCurrency(totalFinancialAid)}
                    </div>
                    <div className="text-xs md:text-sm text-white/60">Est. Financial Aid</div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Page Title */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-sm md:text-base text-white/70">
          Your college planning overview as {userRole}
        </p>
      </div>

      {/* Stats Grid with Real Data */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {stats.map((stat, idx) => (
          <Link
            key={idx}
            to={stat.link}
            className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform cursor-pointer active:scale-95"
          >
            <div className="flex items-center justify-between mb-3 md:mb-4">
              <div className={`${stat.color} w-10 h-10 md:w-12 md:h-12 rounded-lg flex items-center justify-center text-xl md:text-2xl`}>
                {stat.icon}
              </div>
              <span className="text-2xl md:text-3xl font-bold text-white">{stat.value}</span>
            </div>
            <p className="text-white/90 text-sm md:text-base font-medium mb-1">{stat.label}</p>
            <p className="text-white/50 text-xs md:text-sm">{stat.detail}</p>

            {/* Empty state CTAs */}
            {stat.value === 0 && (
              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-purple-400 text-xs md:text-sm hover:underline">
                  Get started →
                </p>
              </div>
            )}
          </Link>
        ))}
      </div>

      {/* Portfolio Balance Widget - Only show if user has applications */}
      {totalApplications > 0 && (
        <div className="glass rounded-xl p-5 md:p-6">
          <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>📊</span>
            Portfolio Balance
          </h2>

          <div className="grid grid-cols-3 gap-3 md:gap-4 mb-4">
            <div className="bg-red-500/10 rounded-lg p-3 md:p-4 border border-red-500/20">
              <div className="text-2xl md:text-3xl font-bold text-red-300">{reachApps}</div>
              <div className="text-white/70 text-xs md:text-sm mt-1">Reach Schools</div>
              <div className="text-red-400 text-xs mt-1">
                {totalApplications > 0 ? Math.round((reachApps / totalApplications) * 100) : 0}%
              </div>
            </div>

            <div className="bg-yellow-500/10 rounded-lg p-3 md:p-4 border border-yellow-500/20">
              <div className="text-2xl md:text-3xl font-bold text-yellow-300">{matchApps}</div>
              <div className="text-white/70 text-xs md:text-sm mt-1">Match Schools</div>
              <div className="text-yellow-400 text-xs mt-1">
                {totalApplications > 0 ? Math.round((matchApps / totalApplications) * 100) : 0}%
              </div>
            </div>

            <div className="bg-green-500/10 rounded-lg p-3 md:p-4 border border-green-500/20">
              <div className="text-2xl md:text-3xl font-bold text-green-300">{safetyApps}</div>
              <div className="text-white/70 text-xs md:text-sm mt-1">Safety Schools</div>
              <div className="text-green-400 text-xs mt-1">
                {totalApplications > 0 ? Math.round((safetyApps / totalApplications) * 100) : 0}%
              </div>
            </div>
          </div>

          {/* Portfolio recommendations */}
          {totalApplications < 8 && (
            <div className="bg-blue-500/10 rounded-lg p-3 md:p-4 border border-blue-500/20">
              <p className="text-white/90 text-xs md:text-sm">
                💡 <strong>Recommendation:</strong> Consider adding {8 - totalApplications} more school{8 - totalApplications !== 1 ? 's' : ''} for a balanced portfolio.
              </p>
            </div>
          )}

          {safetyApps < 2 && totalApplications > 0 && (
            <div className="bg-yellow-500/10 rounded-lg p-3 md:p-4 border border-yellow-500/20 mt-2">
              <p className="text-white/90 text-xs md:text-sm">
                ⚠️ <strong>Tip:</strong> Add {2 - safetyApps} more safety school{2 - safetyApps !== 1 ? 's' : ''} to ensure you have backup options.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Upcoming Deadlines */}
      {upcomingDeadlines.length > 0 && (
        <div className="glass rounded-xl p-5 md:p-6">
          <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span>📋</span>
            <span className="hidden sm:inline">Upcoming Deadlines (Next 7 Days)</span>
            <span className="sm:hidden">Deadlines (7 Days)</span>
          </h2>
          <div className="space-y-3">
            {upcomingDeadlines.slice(0, 5).map((app, idx) => (
              <div
                key={app.id || idx}
                className="bg-white/5 rounded-lg p-3 md:p-4 hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-sm md:text-base truncate">{app.school_name}</p>
                    <p className="text-white/60 text-xs md:text-sm mt-1">
                      Due: {new Date(app.deadline_date).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-2 md:px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                      app.status === 'submitted'
                        ? 'bg-green-500/20 text-green-200'
                        : app.status === 'in_progress'
                        ? 'bg-yellow-500/20 text-yellow-200'
                        : 'bg-red-500/20 text-red-200'
                    }`}
                  >
                    {app.status?.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state when no applications */}
      {totalApplications === 0 && (
        <div className="glass rounded-xl p-8 md:p-12 text-center">
          <div className="text-5xl md:text-6xl mb-4">🎯</div>
          <h3 className="text-xl md:text-2xl font-bold text-white mb-2">Ready to Get Started?</h3>
          <p className="text-sm md:text-base text-white/70 mb-6">
            Find your perfect college matches and start building your application list
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center">
            <button
              onClick={() => navigate('/results')}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium active:scale-95"
            >
              Find My Matches
            </button>
            <button
              onClick={() => navigate('/schools')}
              className="px-6 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium active:scale-95"
            >
              Browse Schools
            </button>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <button
          onClick={() => navigate('/schools')}
          className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform text-left active:scale-95"
        >
          <div className="text-2xl md:text-3xl mb-2 md:mb-3">🏫</div>
          <h3 className="text-white font-semibold mb-1 md:mb-2 text-base md:text-lg">Search Schools</h3>
          <p className="text-white/60 text-xs md:text-sm">Find your perfect match</p>
        </button>

        <button
          onClick={() => navigate('/applications')}
          className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform text-left active:scale-95"
        >
          <div className="text-2xl md:text-3xl mb-2 md:mb-3">📝</div>
          <h3 className="text-white font-semibold mb-1 md:mb-2 text-base md:text-lg">Manage Applications</h3>
          <p className="text-white/60 text-xs md:text-sm">Track your progress</p>
        </button>

        <button
          onClick={() => navigate('/financial-aid')}
          className="glass rounded-xl p-5 md:p-6 hover:scale-105 transition-transform text-left active:scale-95"
        >
          <div className="text-2xl md:text-3xl mb-2 md:mb-3">💰</div>
          <h3 className="text-white font-semibold mb-1 md:mb-2 text-base md:text-lg">Financial Aid</h3>
          <p className="text-white/60 text-xs md:text-sm">Calculate your costs</p>
        </button>
      </div>
    </div>
  );
};

export default DashboardPage;
