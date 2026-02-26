import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { SchoolService } from '../services/schools';
import { SkeletonList } from '../components/loading/SkeletonCard';
import ApplicationProgressCard from '../components/applications/ApplicationProgressCard';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useConfirmDialog } from '../hooks/useConfirmDialog';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useVidFeatureFlag } from '../hooks/useVidFeatureFlag';
import ErrorBoundary from '../components/error/ErrorBoundary';
import VidExecutionCoach from '../components/vid/companions/VidExecutionCoach';
import { Analytics } from '../services/analytics';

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
  const navigate = useNavigate();
  const { dialogProps, showConfirm } = useConfirmDialog();
  const { vidEnabled } = useVidFeatureFlag();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedApps, setExpandedApps] = useState(new Set());
  const [updating, setUpdating] = useState(null);

  if (import.meta.env.DEV) console.log('🔍 ApplicationsPage: USER CHECK:', {
    hasUser: !!user,
    userId: user?.id,
    userEmail: user?.email
  });

  useEffect(() => {
    if (import.meta.env.DEV) console.log('🔄 ApplicationsPage: useEffect triggered, user:', user);

    const fetchApplications = async () => {
      try {
        setLoading(true);
        setError(null);

        if (!user?.id) {
          setApplications([]);
          setLoading(false);
          return;
        }

        const applicationData = await ApplicationsService.getAll(user.id);

        // Fetch school data for cost calculations
        if (applicationData.length > 0) {
          const schoolIds = [...new Set(applicationData.map(app => app.school_id).filter(Boolean))];

          if (schoolIds.length > 0) {
            try {
              if (import.meta.env.DEV) console.log('🏫 Fetching school data for cost calculations:', schoolIds.length, 'schools');

              // For now, we'll fetch schools individually (can be optimized later)
              const schoolPromises = schoolIds.map(async (schoolId) => {
                try {
                  // We need to get school by ID, but SchoolService.search might work for names
                  // This is a temporary implementation
                  const schools = await SchoolService.getAll();
                  return schools.find(school => school.id === schoolId) || null;
                } catch (error) {
                  console.warn(`Failed to fetch school ${schoolId}:`, error);
                  return null;
                }
              });

              const schoolData = await Promise.all(schoolPromises);
              const schoolMap = {};
              schoolData.forEach(school => {
                if (school) schoolMap[school.id] = school;
              });

              // Enrich applications with school data
              const enrichedApplications = applicationData.map(app => ({
                ...app,
                schoolData: schoolMap[app.school_id] || null
              }));

              setApplications(enrichedApplications);
            } catch (error) {
              console.warn('Failed to fetch school data:', error);
              // Still set applications without school data
              setApplications(applicationData);
            }
          } else {
            setApplications(applicationData);
          }
        } else {
          setApplications([]);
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

  const hasTrackedAppsRef = useRef(false);
  useEffect(() => {
    if (!loading && applications && !hasTrackedAppsRef.current) {
      hasTrackedAppsRef.current = true;
      Analytics.track('Applications Page Viewed', {
        application_count: applications.length,
        submitted_count: applications.filter(a => a.status === 'submitted').length,
      });
    }
  }, [loading, applications]);

  const handleStatusChange = async (appId, newStatus) => {
    try {
      setUpdating(appId);
      await ApplicationsService.update(appId, { status: newStatus });

      // Update local state
      setApplications(prev =>
        prev.map(app =>
          app.id === appId ? { ...app, status: newStatus } : app
        )
      );
    } catch (err) {
      console.error('Failed to update status:', err);
      toast.error('Failed to update status');
    } finally {
      setUpdating(null);
    }
  };

  const handleDeadlineChange = async (appId, newDeadline) => {
    try {
      setUpdating(appId);
      await ApplicationsService.update(appId, { deadline: newDeadline });

      // Update local state
      setApplications(prev =>
        prev.map(app =>
          app.id === appId ? { ...app, deadline: newDeadline } : app
        )
      );
    } catch (err) {
      console.error('Failed to update deadline:', err);
      toast.error('Failed to update deadline');
    } finally {
      setUpdating(null);
    }
  };

  const handleRemoveApplication = (appId, schoolName, category) => {
    showConfirm({
      title: 'Remove Application?',
      message: `Remove "${schoolName}" from your applications? This will delete the application and update your portfolio balance. This cannot be undone.`,
      confirmLabel: 'Remove',
      variant: 'danger',
      onConfirm: async () => {
        doRemoveApplication(appId, schoolName, category);
      },
    });
  };

  const doRemoveApplication = async (appId, schoolName, category) => {
    try {
      setUpdating(appId);
      if (import.meta.env.DEV) console.log(`🗑️ Removing application: ${schoolName} (ID: ${appId}, Category: ${category})`);

      await ApplicationsService.delete(appId);

      Analytics.track('School Removed from List', {
        school_name: schoolName,
        classification: category,
        trigger: 'manual_remove',
      });

      // Update local state
      setApplications(prev => prev.filter(app => app.id !== appId));

      // Portfolio balance will auto-update on next render

      // Success toast
      toast.success(`${schoolName} removed from applications`, {
        duration: 2500,
        icon: '🗑️',
      });

      if (import.meta.env.DEV) console.log(`✅ ${schoolName} successfully removed. Portfolio balance will update automatically.`);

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

      const calculateUpdatedApp = (app) => {
        const updatedApp = { ...app, [field]: newValue };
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

      await ApplicationsService.update(appId, { [field]: newValue });

      // Update local state
      setApplications(prev =>
        prev.map(app =>
          app.id === appId ? calculateUpdatedApp(app) : app
        )
      );
    } catch (err) {
      console.error('Failed to toggle requirement:', err);
      toast.error('Failed to update requirement');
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

  // Vid: derive application state for VidExecutionCoach
  const vidApplicationState = useMemo(() => ({
    totalApplications: totalApps,
    submittedCount,
    upcomingDeadlines: applications
      .filter(app => app.deadline)
      .map(app => ({
        school: app.schoolData?.name || app.school_name || 'Unknown',
        date: app.deadline,
        type: app.status || 'not_started',
      })),
  }), [applications, totalApps, submittedCount]);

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
      <ConfirmDialog {...dialogProps} />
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
          <div className="text-center py-12" data-testid="empty-applications">
            <div className="text-6xl mb-4">📚</div>
            <h3 className="text-xl font-semibold text-white mb-2">No Applications Yet</h3>
            <p className="text-white/70 mb-6">Start adding schools to track your college applications</p>
            <button
              onClick={() => navigate('/schools')}
              className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white transition-colors"
            >
              Browse Schools
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {applications.map((app) => (
              <ApplicationProgressCard
                key={app.id}
                application={app}
                onToggleRequirement={handleRequirementToggle}
                onUpdateStatus={handleStatusChange}
                onUpdateDeadline={handleDeadlineChange}
                onRemove={handleRemoveApplication}
                updating={updating}
              />
            ))}
          </div>
        )}
      </div>

      {/* Vid AI Counselor — Execution Coach for application tracking */}
      {vidEnabled && (
        <ErrorBoundary fallback={null}>
          <VidExecutionCoach
            applicationState={vidApplicationState}
            onAskVid={() => {}}
          />
        </ErrorBoundary>
      )}
    </div>
  );
};

export default ApplicationsPage;
