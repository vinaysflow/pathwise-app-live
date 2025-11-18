import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { StorageHelper } from '../utils/storage';
import GuestModeBanner from '../components/ui/GuestModeBanner';
import { SkeletonList } from '../components/loading/SkeletonCard';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'ready_to_submit', label: 'Ready to Submit' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'decision_received', label: 'Decision Received' },
];

/**
 * Applications Page
 *
 * Track and manage college applications
 */

const ApplicationsPage = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedApps, setExpandedApps] = useState(new Set());
  const [updating, setUpdating] = useState(null);

  console.log('🔍 ApplicationsPage: USER CHECK:', {
    hasUser: !!user,
    userId: user?.id,
    userEmail: user?.email
  });

  useEffect(() => {
    console.log('🔄 ApplicationsPage: useEffect triggered, user:', user);

    const fetchApplications = async () => {
      // Check if guest mode
      const isGuest = StorageHelper.isGuest(user);
      console.log(`🔍 Guest mode: ${isGuest}`);

      try {
        setLoading(true);
        setError(null);

        if (isGuest) {
          // GUEST MODE: Load from localStorage
          console.log('💾 Guest mode - loading from localStorage');
          const data = StorageHelper.load('applications') || [];
          console.log('✅ ApplicationsPage: Got data from localStorage:', data);
          setApplications(data);
        } else {
          // AUTHENTICATED MODE: Load from database
          if (!user?.id) {
            console.log('⚠️ ApplicationsPage: No user.id, returning early');
            setApplications([]);
            setLoading(false);
            return;
          }

          console.log('🔐 Authenticated mode - loading from database');
          const data = await ApplicationsService.getAll(user.id);
          console.log('✅ ApplicationsPage: Got data from database:', data);
          setApplications(data);
        }
      } catch (err) {
        console.error('❌ ApplicationsPage: Failed:', err);
        setError(err.message || 'Failed to load applications');
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, [user]);

  const handleStatusChange = async (appId, newStatus) => {
    try {
      setUpdating(appId);

      // Check if guest mode
      const isGuest = StorageHelper.isGuest(user);

      if (isGuest) {
        // GUEST MODE: Update localStorage
        console.log('💾 Guest mode - updating status in localStorage');
        const apps = StorageHelper.load('applications') || [];
        const updated = apps.map(app =>
          app.id === appId ? { ...app, status: newStatus } : app
        );
        StorageHelper.save('applications', updated);
        console.log('✅ Status updated in localStorage');
      } else {
        // AUTHENTICATED MODE: Update database
        console.log('🔐 Authenticated mode - updating status in database');
        await ApplicationsService.update(appId, { status: newStatus });
        console.log('✅ Status updated in database');
      }

      // Update local state (both modes)
      setApplications(prev =>
        prev.map(app =>
          app.id === appId ? { ...app, status: newStatus } : app
        )
      );
    } catch (err) {
      console.error('Failed to update status:', err);
      alert('Failed to update status');
    } finally {
      setUpdating(null);
    }
  };

  const handleDeadlineChange = async (appId, newDeadline) => {
    try {
      setUpdating(appId);

      // Check if guest mode
      const isGuest = StorageHelper.isGuest(user);

      if (isGuest) {
        // GUEST MODE: Update localStorage
        console.log('💾 Guest mode - updating deadline in localStorage');
        const apps = StorageHelper.load('applications') || [];
        const updated = apps.map(app =>
          app.id === appId ? { ...app, deadline: newDeadline } : app
        );
        StorageHelper.save('applications', updated);
        console.log('✅ Deadline updated in localStorage');
      } else {
        // AUTHENTICATED MODE: Update database
        console.log('🔐 Authenticated mode - updating deadline in database');
        await ApplicationsService.update(appId, { deadline: newDeadline });
        console.log('✅ Deadline updated in database');
      }

      // Update local state (both modes)
      setApplications(prev =>
        prev.map(app =>
          app.id === appId ? { ...app, deadline: newDeadline } : app
        )
      );
    } catch (err) {
      console.error('Failed to update deadline:', err);
      alert('Failed to update deadline');
    } finally {
      setUpdating(null);
    }
  };

  const handleRemoveApplication = async (appId, schoolName, category) => {
    // Confirmation dialog
    const confirmed = window.confirm(
      `Remove "${schoolName}" from your applications?\n\nThis will:\n• Delete the application\n• Update your portfolio balance\n\nThis cannot be undone.`
    );

    if (!confirmed) {
      console.log('❌ User cancelled removal');
      return;
    }

    try {
      setUpdating(appId);
      console.log(`🗑️ Removing application: ${schoolName} (ID: ${appId}, Category: ${category})`);

      // Check if guest mode
      const isGuest = StorageHelper.isGuest(user);

      if (isGuest) {
        // GUEST MODE: Remove from localStorage
        console.log('💾 Guest mode - removing from localStorage');
        const apps = StorageHelper.load('applications') || [];
        const updated = apps.filter(app => app.id !== appId);
        StorageHelper.save('applications', updated);
        console.log('✅ Removed from localStorage');
      } else {
        // AUTHENTICATED MODE: Delete from database
        console.log('🔐 Authenticated mode - deleting from database');
        await ApplicationsService.delete(appId);
        console.log('✅ Deleted from database');
      }

      // Update local state (both modes)
      setApplications(prev => prev.filter(app => app.id !== appId));

      // Portfolio balance will auto-update on next render

      // Success toast
      toast.success(`${schoolName} removed from applications`, {
        duration: 2500,
        icon: '🗑️',
      });

      console.log(`✅ ${schoolName} successfully removed. Portfolio balance will update automatically.`);

    } catch (err) {
      console.error('Failed to remove application:', err);
      toast.error('Failed to remove application. Please try again.', {
        duration: 3000,
      });
    } finally {
      setUpdating(null);
    }
  };

  const handleRequirementToggle = async (appId, field, currentValue) => {
    try {
      setUpdating(appId);
      const newValue = !currentValue;

      // Check if guest mode
      const isGuest = StorageHelper.isGuest(user);

      // Calculate the updated app with new value and progress
      const calculateUpdatedApp = (app) => {
        const updatedApp = { ...app, [field]: newValue };

        // Recalculate progress
        const requirements = [
          updatedApp.common_app_complete,
          updatedApp.supplemental_essays_complete,
          updatedApp.recommendations_complete,
          updatedApp.test_scores_sent,
          updatedApp.transcripts_sent,
          updatedApp.fafsa_complete,
        ];
        const completedCount = requirements.filter(Boolean).length;
        updatedApp.progress_percentage = Math.round((completedCount / requirements.length) * 100);

        return updatedApp;
      };

      if (isGuest) {
        // GUEST MODE: Update localStorage
        console.log('💾 Guest mode - updating requirement in localStorage');
        const apps = StorageHelper.load('applications') || [];
        const updated = apps.map(app =>
          app.id === appId ? calculateUpdatedApp(app) : app
        );
        StorageHelper.save('applications', updated);
        console.log('✅ Requirement updated in localStorage');
      } else {
        // AUTHENTICATED MODE: Update database
        console.log('🔐 Authenticated mode - updating requirement in database');
        await ApplicationsService.update(appId, { [field]: newValue });
        console.log('✅ Requirement updated in database');
      }

      // Update local state (both modes)
      setApplications(prev =>
        prev.map(app =>
          app.id === appId ? calculateUpdatedApp(app) : app
        )
      );
    } catch (err) {
      console.error('Failed to toggle requirement:', err);
      alert('Failed to update requirement');
    } finally {
      setUpdating(null);
    }
  };

  const toggleExpanded = (appId) => {
    setExpandedApps(prev => {
      const newSet = new Set(prev);
      if (newSet.has(appId)) {
        newSet.delete(appId);
      } else {
        newSet.add(appId);
      }
      return newSet;
    });
  };

  const getStatusColor = (status) => {
    const statusLower = status?.toLowerCase() || '';
    if (statusLower.includes('submitted')) {
      return 'bg-green-500/20 text-green-200';
    }
    if (statusLower.includes('progress')) {
      return 'bg-yellow-500/20 text-yellow-200';
    }
    return 'bg-gray-500/20 text-gray-200';
  };

  const formatStatus = (status) => {
    if (!status) return 'Not Started';
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'TBD';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Calculate stats
  const totalApps = applications.length;
  const submittedCount = applications.filter(app =>
    app.status?.toLowerCase().includes('submitted')
  ).length;
  const upcomingDeadlines = applications.filter(app => {
    if (!app.deadline) return false;
    const deadline = new Date(app.deadline);
    const now = new Date();
    const weekFromNow = new Date();
    weekFromNow.setDate(weekFromNow.getDate() + 7);
    return deadline >= now && deadline <= weekFromNow;
  }).length;

  // Loading state
  if (loading) {
    return (
      <div className="fade-in">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Applications</h1>
          <p className="text-white/70">Track your college applications</p>
        </div>
        <div className="glass rounded-xl p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white/70 mx-auto mb-4"></div>
          <p className="text-white/70">Loading applications...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="fade-in">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Applications</h1>
          <p className="text-white/70">Track your college applications</p>
        </div>
        <div className="glass rounded-xl p-12 text-center">
          <div className="text-red-400 text-5xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-white mb-2">Failed to Load Applications</h3>
          <p className="text-white/70 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <GuestModeBanner />

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Applications</h1>
        <p className="text-white/70">Track your college applications</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">📝</div>
          <div className="text-3xl font-bold text-white mb-1">{totalApps}</div>
          <div className="text-white/70 text-sm">Total Applications</div>
        </div>
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">✅</div>
          <div className="text-3xl font-bold text-white mb-1">{submittedCount}</div>
          <div className="text-white/70 text-sm">Submitted</div>
        </div>
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">⏰</div>
          <div className="text-3xl font-bold text-white mb-1">{upcomingDeadlines}</div>
          <div className="text-white/70 text-sm">Deadlines This Week</div>
        </div>
      </div>

      <div className="glass rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-6">All Applications</h2>
        {applications.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📚</div>
            <h3 className="text-xl font-semibold text-white mb-2">No Applications Yet</h3>
            <p className="text-white/70 mb-6">Start adding schools to track your college applications</p>
            <button
              onClick={() => window.location.href = '/schools'}
              className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white transition-colors"
            >
              Browse Schools
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div key={app.id} className="bg-white/5 rounded-lg p-4 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {app.school_name || 'Unknown School'}
                    </h3>

                    {/* Deadline Date Picker */}
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-white/60 text-sm">Deadline:</span>
                      <input
                        type="date"
                        value={app.deadline || ''}
                        onChange={(e) => handleDeadlineChange(app.id, e.target.value)}
                        disabled={updating === app.id}
                        className="px-2 py-1 bg-white/10 border border-white/20 text-white text-sm rounded disabled:opacity-50"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Status Dropdown */}
                    <select
                      value={app.status || 'not_started'}
                      onChange={(e) => handleStatusChange(app.id, e.target.value)}
                      disabled={updating === app.id}
                      className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(app.status)} disabled:opacity-50 cursor-pointer`}
                    >
                      {STATUS_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value} className="bg-gray-800">
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    {/* Remove Button - MORE VISIBLE */}
                    <button
                      onClick={() => handleRemoveApplication(app.id, app.school_name, app.category)}
                      disabled={updating === app.id}
                      className="flex items-center gap-2 px-3 py-2 text-red-400 hover:text-white bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 rounded-lg transition-all disabled:opacity-50 font-medium text-sm"
                      title="Remove from applications"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      <span className="hidden sm:inline">Remove</span>
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="relative h-2 bg-white/10 rounded-full overflow-hidden mb-2">
                  <div
                    className="absolute inset-y-0 left-0 bg-blue-500 transition-all"
                    style={{ width: `${app.progress_percentage || 0}%` }}
                  ></div>
                </div>
                <p className="text-white/60 text-xs mb-3">{app.progress_percentage || 0}% Complete</p>

                {/* Requirements Checklist Toggle */}
                <button
                  onClick={() => toggleExpanded(app.id)}
                  className="text-white/70 hover:text-white text-sm flex items-center gap-2"
                >
                  <span>{expandedApps.has(app.id) ? '▼' : '▶'}</span>
                  Requirements Checklist
                </button>

                {/* Expandable Requirements */}
                {expandedApps.has(app.id) && (
                  <div className="mt-3 space-y-2 pl-6">
                    <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={app.common_app_complete || false}
                        onChange={() => handleRequirementToggle(app.id, 'common_app_complete', app.common_app_complete)}
                        disabled={updating === app.id}
                        className="w-4 h-4 cursor-pointer disabled:opacity-50"
                      />
                      Common App Complete
                    </label>
                    <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={app.supplemental_essays_complete || false}
                        onChange={() => handleRequirementToggle(app.id, 'supplemental_essays_complete', app.supplemental_essays_complete)}
                        disabled={updating === app.id}
                        className="w-4 h-4 cursor-pointer disabled:opacity-50"
                      />
                      Supplemental Essays Complete
                    </label>
                    <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={app.recommendations_complete || false}
                        onChange={() => handleRequirementToggle(app.id, 'recommendations_complete', app.recommendations_complete)}
                        disabled={updating === app.id}
                        className="w-4 h-4 cursor-pointer disabled:opacity-50"
                      />
                      Recommendations Complete
                    </label>
                    <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={app.test_scores_sent || false}
                        onChange={() => handleRequirementToggle(app.id, 'test_scores_sent', app.test_scores_sent)}
                        disabled={updating === app.id}
                        className="w-4 h-4 cursor-pointer disabled:opacity-50"
                      />
                      Test Scores Sent
                    </label>
                    <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={app.transcripts_sent || false}
                        onChange={() => handleRequirementToggle(app.id, 'transcripts_sent', app.transcripts_sent)}
                        disabled={updating === app.id}
                        className="w-4 h-4 cursor-pointer disabled:opacity-50"
                      />
                      Transcripts Sent
                    </label>
                    <label className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={app.fafsa_complete || false}
                        onChange={() => handleRequirementToggle(app.id, 'fafsa_complete', app.fafsa_complete)}
                        disabled={updating === app.id}
                        className="w-4 h-4 cursor-pointer disabled:opacity-50"
                      />
                      FAFSA Complete
                    </label>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ApplicationsPage;
