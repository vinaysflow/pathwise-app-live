import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { StorageHelper } from '../utils/storage';
import GuestModeBanner from '../components/ui/GuestModeBanner';
import { SkeletonList } from '../components/loading/SkeletonCard';
import toast from 'react-hot-toast';
import { useEmailGate } from '../hooks/useEmailGate';
import EmailGateModal from '../components/auth/EmailGateModal';
import { DeadlineAlertWidget } from '../components/applications/DeadlineAlertWidget';
import { DeadlineWarningLevel } from '../services/applications/types';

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
  const [gateChecked, setGateChecked] = useState(false);

  // ✨ Email gate for viewing applications
  const applicationsGate = useEmailGate();

  console.log('🔍 ApplicationsPage: USER CHECK:', {
    hasUser: !!user,
    userId: user?.id,
    userEmail: user?.email
  });

  useEffect(() => {
    console.log('🔄 ApplicationsPage: useEffect triggered, user:', user);

    const fetchApplications = async () => {
      // Check if guest mode OR if user has email captured but no valid session
      const isGuest = StorageHelper.isGuest(user);
      const hasValidSession = user?.id && user?.email && !user?.email.includes('guest');

      console.log('🔍 ApplicationsPage: Load mode check:', {
        isGuest,
        hasValidSession,
        userId: user?.id,
        userEmail: user?.email
      });

      try {
        setLoading(true);
        setError(null);

        if (isGuest || !hasValidSession) {
          // GUEST MODE or PENDING VERIFICATION: Load from localStorage
          console.log('💾 Guest/pending mode - loading from localStorage');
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

  // ✨ Email Gate Check: Show gate when guest user views their applications
  useEffect(() => {
    console.log('📍 ApplicationsPage: Email Gate useEffect triggered', {
      loading,
      gateChecked,
      applicationsCount: applications.length,
      user: user?.email
    });

    // Only run once, after applications are loaded
    if (loading) {
      console.log('⏳ ApplicationsPage: Still loading, skipping gate check');
      return;
    }

    if (gateChecked) {
      console.log('✅ ApplicationsPage: Gate already checked, skipping');
      return;
    }

    const isGuest = StorageHelper.isGuest(user);
    console.log('👤 ApplicationsPage: Guest check result:', isGuest);

    // Show gate if: guest user AND has applications
    if (isGuest && applications.length > 0) {
      console.log('🚪 ApplicationsPage: SHOWING EMAIL GATE', {
        isGuest,
        applicationCount: applications.length,
        schools: applications.map(a => a.school_name)
      });

      applicationsGate.gateAction(
        () => {
          console.log('✅ ApplicationsPage: Email gate success callback - user can now view applications');
        },
        {
          feature: 'View Applications',
          metadata: {
            application_count: applications.length,
            school_names: applications.map(a => a.school_name).join(', ')
          }
        }
      );
    } else {
      console.log('⏭️ ApplicationsPage: NOT showing gate', {
        isGuest,
        hasApplications: applications.length > 0,
        reason: !isGuest ? 'User is authenticated' : 'No applications yet'
      });
    }

    console.log('🏁 ApplicationsPage: Setting gateChecked = true');
    setGateChecked(true);
  }, [loading, applications, gateChecked, user, applicationsGate]);

  const handleStatusChange = async (appId, newStatus) => {
    try {
      setUpdating(appId);

      // Check if guest mode OR if user has email captured but no valid session
      const isGuest = StorageHelper.isGuest(user);
      const hasValidSession = user?.id && user?.email && !user?.email.includes('guest');

      if (isGuest || !hasValidSession) {
        // GUEST MODE or PENDING VERIFICATION: Update localStorage
        console.log('💾 Guest/pending mode - updating status in localStorage');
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

      // Check if guest mode OR if user has email captured but no valid session
      const isGuest = StorageHelper.isGuest(user);
      const hasValidSession = user?.id && user?.email && !user?.email.includes('guest');

      if (isGuest || !hasValidSession) {
        // GUEST MODE or PENDING VERIFICATION: Update localStorage
        console.log('💾 Guest/pending mode - updating deadline in localStorage');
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

      // Check if guest mode OR if user has email captured but no valid session
      const isGuest = StorageHelper.isGuest(user);
      const hasValidSession = user?.id && user?.email && !user?.email.includes('guest');

      console.log('🔍 Delete mode check:', {
        isGuest,
        hasValidSession,
        userId: user?.id,
        userEmail: user?.email
      });

      if (isGuest || !hasValidSession) {
        // GUEST MODE or PENDING VERIFICATION: Remove from localStorage
        console.log('💾 Guest/pending mode - removing from localStorage');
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

      // Check if guest mode OR if user has email captured but no valid session
      const isGuest = StorageHelper.isGuest(user);
      const hasValidSession = user?.id && user?.email && !user?.email.includes('guest');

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

      if (isGuest || !hasValidSession) {
        // GUEST MODE or PENDING VERIFICATION: Update localStorage
        console.log('💾 Guest/pending mode - updating requirement in localStorage');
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

  // Calculate deadline alerts for widget
  const deadlineAlerts = useMemo(() => {
    const calculateDaysUntil = (deadlineString) => {
      if (!deadlineString) return 999;
      const deadline = new Date(deadlineString);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      deadline.setHours(0, 0, 0, 0);
      const diffTime = deadline - now;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    };

    const getWarningLevel = (daysUntil) => {
      if (daysUntil < 0) return DeadlineWarningLevel.OVERDUE;
      if (daysUntil === 0) return DeadlineWarningLevel.DUE_TODAY;
      if (daysUntil <= 3) return DeadlineWarningLevel.URGENT;
      if (daysUntil <= 7) return DeadlineWarningLevel.WARNING;
      if (daysUntil <= 14) return DeadlineWarningLevel.UPCOMING;
      return DeadlineWarningLevel.OK;
    };

    return applications
      .filter(app => app.deadline) // Only apps with deadlines
      .map(app => {
        const daysUntil = calculateDaysUntil(app.deadline);
        const warningLevel = getWarningLevel(daysUntil);

        return {
          id: app.id,
          schoolName: app.school_name || 'Unknown School',
          deadline: app.deadline,
          daysUntil,
          warningLevel,
        };
      })
      .filter(alert => alert.daysUntil <= 14 || alert.daysUntil < 0) // Show alerts for urgent deadlines (within 2 weeks or overdue)
      .sort((a, b) => {
        // Sort by urgency: overdue first, then by days until
        return a.daysUntil - b.daysUntil;
      });
  }, [applications]);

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

      {/* Deadline Alert Widget */}
      {deadlineAlerts.length > 0 && (
        <div className="mb-6">
          <DeadlineAlertWidget
            deadlines={deadlineAlerts}
            onClick={(appId) => {
              // Scroll to the application in the list
              const element = document.getElementById(`app-${appId}`);
              if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                // Highlight the application briefly
                element.style.transition = 'box-shadow 0.3s';
                element.style.boxShadow = '0 0 20px rgba(59, 130, 246, 0.5)';
                setTimeout(() => {
                  element.style.boxShadow = '';
                }, 2000);
              }
            }}
            maxDisplay={5}
          />
        </div>
      )}

      <div className="glass rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-6">All Applications</h2>
        {(() => {
          // Check if user has captured email or is authenticated
          const hasEmailCaptured = localStorage.getItem('pathwise_captured_email');
          const isGuest = StorageHelper.isGuest(user);
          const shouldBlockAccess = isGuest && !hasEmailCaptured && applications.length > 0;

          console.log('🔒 ApplicationsPage: Access check', {
            isGuest,
            hasEmailCaptured,
            applicationsCount: applications.length,
            shouldBlockAccess
          });

          // BLOCKED: Guest without email trying to view applications
          if (shouldBlockAccess) {
            return (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🔒</div>
                <h3 className="text-xl font-semibold text-white mb-2">Save Your College List</h3>
                <p className="text-white/70 mb-6">
                  Enter your email to access your saved applications
                </p>
                <p className="text-white/40 text-sm mb-6">
                  We'll send you a magic link - no password needed
                </p>
                <button
                  onClick={() => {
                    console.log('🔓 ApplicationsPage: Locked state button clicked - triggering gate');
                    applicationsGate.gateAction(
                      () => {
                        console.log('✅ ApplicationsPage: Email gate completed from locked state');
                      },
                      {
                        feature: 'View Applications',
                        metadata: {
                          application_count: applications.length,
                          school_names: applications.map(a => a.school_name).join(', ')
                        }
                      }
                    );
                  }}
                  className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg font-semibold transition-all"
                >
                  Enter Email to Continue
                </button>
              </div>
            );
          }

          // EMPTY STATE: No applications yet
          if (applications.length === 0) {
            return (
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
            );
          }

          // SHOW APPLICATIONS: Authenticated or has captured email
          return (
            <div className="space-y-4">
              {applications.map((app) => (
                <div key={app.id} id={`app-${app.id}`} className="bg-white/5 rounded-lg p-4 transition-colors">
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
          );
        })()}
      </div>

      {/* Email Gate Modal - View Applications */}
      {applicationsGate.showEmailGate && (
        <EmailGateModal {...applicationsGate.emailGateProps} />
      )}
    </div>
  );
};

export default ApplicationsPage;
