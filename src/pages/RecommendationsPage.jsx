import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { RecommendationsService } from '../services/recommendations/RecommendationsService';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useConfirmDialog } from '../hooks/useConfirmDialog';
import toast from 'react-hot-toast';

/**
 * Recommendations Page - Track teacher and counselor recommendations
 */

const STATUS_OPTIONS = [
  { value: 'not_requested', label: 'Not Requested' },
  { value: 'requested', label: 'Requested' },
  { value: 'submitted', label: 'Submitted' },
];

const RELATIONSHIP_OPTIONS = [
  { value: 'teacher', label: 'Teacher' },
  { value: 'counselor', label: 'Guidance Counselor' },
  { value: 'coach', label: 'Coach' },
  { value: 'mentor', label: 'Mentor' },
  { value: 'employer', label: 'Employer' },
  { value: 'other', label: 'Other' },
];

const RecommendationsPage = () => {
  const { dialogProps, showConfirm } = useConfirmDialog();
  const { user } = useAuth();
  const [recommenders, setRecommenders] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [updating, setUpdating] = useState(null);

  // New recommender form
  const [newRecommender, setNewRecommender] = useState({
    name: '',
    email: '',
    title: '',
    relationship: 'teacher',
    subject: '',
    schools: [],
    deadline: '',
    notes: ''
  });

  // Load data on mount
  useEffect(() => {
    if (user?.id) {
      loadData();
    }
  }, [user?.id]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load both recommendations and applications in parallel
      const [recs, apps] = await Promise.all([
        RecommendationsService.getAll(user.id),
        ApplicationsService.getAll(user.id)
      ]);

      setRecommenders(recs);
      setApplications(apps);
    } catch (err) {
      console.error('Failed to load data:', err);
      setError(err.message || 'Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRecommender = async (e) => {
    e.preventDefault();

    if (!newRecommender.name.trim() || !newRecommender.email.trim()) {
      toast.error('Please enter recommender name and email');
      return;
    }

    try {
      setUpdating('creating');

      const recommenderData = {
        user_id: user.id,
        recommender_name: newRecommender.name.trim(),
        recommender_email: newRecommender.email.trim(),
        recommender_title: newRecommender.title || null,
        recommender_relationship: newRecommender.relationship,
        subject_taught: newRecommender.subject.trim() || null,
        schools: newRecommender.schools,
        status: 'not_requested',
        deadline: newRecommender.deadline || null,
        notes: newRecommender.notes.trim() || null,
      };

      await RecommendationsService.create(recommenderData);

      // Reset form and close modal
      setNewRecommender({
        name: '',
        email: '',
        title: '',
        relationship: 'teacher',
        subject: '',
        schools: [],
        deadline: '',
        notes: ''
      });
      setShowAddModal(false);

      // Reload recommendations
      await loadData();
      toast.success('Recommender added!');
    } catch (err) {
      console.error('Failed to create recommender:', err);
      toast.error('Failed to add recommender. Please try again.');
    } finally {
      setUpdating(null);
    }
  };

  const handleStatusChange = async (recommenderId, newStatus) => {
    try {
      setUpdating(recommenderId);

      const updates = { status: newStatus };

      // Set requested_date when moving to 'requested'
      if (newStatus === 'requested') {
        updates.requested_date = new Date().toISOString();
      }

      // Set submitted_date when moving to 'submitted'
      if (newStatus === 'submitted') {
        updates.submitted_date = new Date().toISOString();
      }

      await RecommendationsService.update(recommenderId, updates);

      // Update local state
      setRecommenders(prev =>
        prev.map(rec =>
          rec.id === recommenderId ? { ...rec, ...updates } : rec
        )
      );
    } catch (err) {
      console.error('Failed to update status:', err);
      toast.error('Failed to update status');
    } finally {
      setUpdating(null);
    }
  };

  const handleDeleteRecommender = (recommenderId) => {
    showConfirm({
      title: 'Delete Recommender',
      message: 'Are you sure you want to delete this recommender? This cannot be undone.',
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        try {
          setUpdating(recommenderId);
          await RecommendationsService.delete(recommenderId);
          await loadData();
        } catch (err) {
          console.error('Failed to delete recommender:', err);
          toast.error('Failed to delete recommender');
        } finally {
          setUpdating(null);
        }
      },
    });
  };

  const handleSchoolToggle = (schoolName) => {
    setNewRecommender(prev => ({
      ...prev,
      schools: prev.schools.includes(schoolName)
        ? prev.schools.filter(s => s !== schoolName)
        : [...prev.schools, schoolName]
    }));
  };

  const getStatusColor = (status) => {
    const statusLower = status?.toLowerCase() || 'not_requested';
    if (statusLower === 'submitted') return 'bg-green-500/20 text-green-200';
    if (statusLower === 'requested') return 'bg-yellow-500/20 text-yellow-200';
    return 'bg-gray-500/20 text-gray-200';
  };

  const formatStatus = (status) => {
    if (!status) return 'Not Requested';
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Calculate stats
  const totalNeeded = recommenders.reduce((sum, rec) => sum + (rec.schools?.length || 0), 0);
  const submittedCount = recommenders.filter(rec => rec.status === 'submitted').length;
  const pendingCount = recommenders.filter(rec => rec.status === 'requested').length;

  // Loading state
  if (loading) {
    return (
      <div className="fade-in">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Recommendations</h1>
          <p className="text-white/70">Manage your recommendation letters</p>
        </div>
        <div className="glass rounded-xl p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white/70 mx-auto mb-4"></div>
          <p className="text-white/70">Loading recommendations...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="fade-in">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Recommendations</h1>
          <p className="text-white/70">Manage your recommendation letters</p>
        </div>
        <div className="glass rounded-xl p-12 text-center">
          <div className="text-red-400 text-5xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-white mb-2">Failed to Load Recommendations</h3>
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
        <h1 className="text-3xl font-bold text-white mb-2">Recommendations</h1>
        <p className="text-white/70">Manage your recommendation letters</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">💌</div>
          <div className="text-3xl font-bold text-white mb-1">{totalNeeded}</div>
          <div className="text-white/70 text-sm">Total Needed</div>
        </div>
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">✅</div>
          <div className="text-3xl font-bold text-white mb-1">{submittedCount}</div>
          <div className="text-white/70 text-sm">Submitted</div>
        </div>
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">⏳</div>
          <div className="text-3xl font-bold text-white mb-1">{pendingCount}</div>
          <div className="text-white/70 text-sm">Pending</div>
        </div>
      </div>

      {/* Email Templates Section */}
      <div className="glass rounded-xl p-6 mb-6">
        <h2 className="text-xl font-bold text-white mb-4">Email Templates</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors text-left">
            <div className="text-2xl mb-2">📧</div>
            <p className="text-white font-medium">Initial Request</p>
            <p className="text-white/60 text-sm">Request a recommendation</p>
          </button>
          <button className="p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors text-left">
            <div className="text-2xl mb-2">🔔</div>
            <p className="text-white font-medium">Reminder</p>
            <p className="text-white/60 text-sm">Send a gentle reminder</p>
          </button>
          <button className="p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors text-left">
            <div className="text-2xl mb-2">🙏</div>
            <p className="text-white font-medium">Thank You</p>
            <p className="text-white/60 text-sm">Express your gratitude</p>
          </button>
        </div>
      </div>

      {/* Recommenders List */}
      <div className="glass rounded-xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">All Recommenders</h2>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
          >
            + Add Recommender
          </button>
        </div>

        {recommenders.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">💌</div>
            <h3 className="text-xl font-semibold text-white mb-2">No Recommenders Yet</h3>
            <p className="text-white/70 mb-6">Start tracking your recommendation letters</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white transition-colors"
            >
              Add First Recommender
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {recommenders.map((rec) => (
              <div key={rec.id} className="bg-white/5 rounded-lg p-4 hover:bg-white/10 transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1">
                    <h3 className="text-white font-semibold text-lg">
                      {rec.recommender_title && `${rec.recommender_title} `}
                      {rec.recommender_name}
                    </h3>
                    <p className="text-white/60 text-sm">
                      {rec.recommender_relationship && (
                        <span className="capitalize">{rec.recommender_relationship}</span>
                      )}
                      {rec.subject_taught && rec.recommender_relationship && ' • '}
                      {rec.subject_taught && <span>{rec.subject_taught}</span>}
                    </p>
                    <p className="text-white/50 text-xs mt-1">{rec.recommender_email}</p>
                  </div>

                  {/* Status Dropdown */}
                  <select
                    value={rec.status || 'not_requested'}
                    onChange={(e) => handleStatusChange(rec.id, e.target.value)}
                    disabled={updating === rec.id}
                    className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(rec.status)} disabled:opacity-50 cursor-pointer`}
                  >
                    {STATUS_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value} className="bg-gray-800">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Schools */}
                {rec.schools && rec.schools.length > 0 && (
                  <div className="mb-2">
                    <p className="text-white/60 text-xs mb-1">For schools:</p>
                    <div className="flex flex-wrap gap-2">
                      {rec.schools.map((school, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-blue-500/20 text-blue-200 rounded text-xs"
                        >
                          {school}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Dates */}
                <div className="flex items-center gap-4 text-white/60 text-xs mb-3">
                  {rec.deadline && (
                    <span>Deadline: {formatDate(rec.deadline)}</span>
                  )}
                  {rec.requested_date && (
                    <span>Requested: {formatDate(rec.requested_date)}</span>
                  )}
                  {rec.submitted_date && (
                    <span>Submitted: {formatDate(rec.submitted_date)}</span>
                  )}
                </div>

                {/* Notes */}
                {rec.notes && (
                  <p className="text-white/60 text-sm mb-3 italic">"{rec.notes}"</p>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleDeleteRecommender(rec.id)}
                    disabled={updating === rec.id}
                    className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded text-sm transition-colors disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Recommender Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-white mb-4">Add Recommender</h3>

            <form onSubmit={handleCreateRecommender} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Name *
                </label>
                <input
                  type="text"
                  value={newRecommender.name}
                  onChange={(e) => setNewRecommender({ ...newRecommender, name: e.target.value })}
                  placeholder="e.g., Jane Smith"
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  value={newRecommender.email}
                  onChange={(e) => setNewRecommender({ ...newRecommender, email: e.target.value })}
                  placeholder="e.g., jsmith@school.edu"
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Title & Relationship */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Title
                  </label>
                  <input
                    type="text"
                    value={newRecommender.title}
                    onChange={(e) => setNewRecommender({ ...newRecommender, title: e.target.value })}
                    placeholder="e.g., Ms., Dr."
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Relationship *
                  </label>
                  <select
                    value={newRecommender.relationship}
                    onChange={(e) => setNewRecommender({ ...newRecommender, relationship: e.target.value })}
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {RELATIONSHIP_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value} className="bg-gray-800">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Subject Taught (optional)
                </label>
                <input
                  type="text"
                  value={newRecommender.subject}
                  onChange={(e) => setNewRecommender({ ...newRecommender, subject: e.target.value })}
                  placeholder="e.g., AP English Literature"
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Schools */}
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Schools Requiring This Recommendation
                </label>
                {applications.length === 0 ? (
                  <p className="text-white/50 text-sm">No applications yet. Add schools from the Applications page first.</p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto p-2 bg-white/5 rounded-lg">
                    {applications.map((app) => (
                      <label key={app.id} className="flex items-center gap-2 text-white/80 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newRecommender.schools.includes(app.school_name)}
                          onChange={() => handleSchoolToggle(app.school_name)}
                          className="w-4 h-4 cursor-pointer"
                        />
                        {app.school_name}
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Deadline */}
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Deadline (optional)
                </label>
                <input
                  type="date"
                  value={newRecommender.deadline}
                  onChange={(e) => setNewRecommender({ ...newRecommender, deadline: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Notes (optional)
                </label>
                <textarea
                  value={newRecommender.notes}
                  onChange={(e) => setNewRecommender({ ...newRecommender, notes: e.target.value })}
                  placeholder="Any additional information..."
                  rows="3"
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={updating === 'creating'}
                  className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-50"
                >
                  {updating === 'creating' ? 'Adding...' : 'Add Recommender'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecommendationsPage;
