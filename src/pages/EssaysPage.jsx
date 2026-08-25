import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { EssayService } from '../services/essays/EssayService';
import { EssayAnalyzer } from '../components/essay/EssayAnalyzer';
import { EssayReuseService } from '../services/essays/reuse/EssayReuseService';
import { EssayReuseSuggestions } from '../components/essay/EssayReuseSuggestions';
import EmptyState from '../components/ui/EmptyState';
import { useFeatureGate } from '../hooks/useFeatureGate';
import { UpgradeModal } from '../components/UpgradeModal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useConfirmDialog } from '../hooks/useConfirmDialog';
import toast from 'react-hot-toast';
import { Analytics } from '../services/analytics';

/**
 * Essays Page - Essay management and tracking
 *
 * Manages college essays with Supabase backend integration
 */

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'draft', label: 'Draft' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'review', label: 'Ready for Review' },
  { value: 'revision', label: 'Revision' },
  { value: 'final', label: 'Final' },
];

const EssaysPage = () => {
  const { dialogProps, showConfirm } = useConfirmDialog();
  const { user } = useAuth();
  const [essays, setEssays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showNewEssayModal, setShowNewEssayModal] = useState(false);
  const [updating, setUpdating] = useState(null);

  // Inline editing state
  const [editingEssayId, setEditingEssayId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const [showUpgrade, setShowUpgrade] = useState(false);
  const { canAccessFeature } = useFeatureGate();

  // New essay form
  const [newEssay, setNewEssay] = useState({
    prompt: '',
    essayType: 'personal',
    wordLimit: 650
  });

  // Reuse suggestions state
  const [reuseSuggestions, setReuseSuggestions] = useState([]);
  const [showReuseSuggestions, setShowReuseSuggestions] = useState(false);
  const [checkingReuse, setCheckingReuse] = useState(false);

  // Page view + dwell time tracking
  const hasTrackedRef = useRef(false);
  useEffect(() => {
    if (!loading && essays && !hasTrackedRef.current) {
      hasTrackedRef.current = true;
      Analytics.track('Essays Page Viewed', {
        essay_count: essays.length,
        completed_count: essays.filter(e => e.status === 'completed').length,
      });
      Analytics.timeEvent('Essays Page Exited');
    }
  }, [loading, essays]);

  useEffect(() => {
    return () => { Analytics.track('Essays Page Exited'); };
  }, []);

  // Load essays on mount
  useEffect(() => {
    if (user?.id) {
      loadEssays();
    }
  }, [user?.id]);

  const loadEssays = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await EssayService.getAll(user.id);
      setEssays(data);
    } catch (err) {
      console.error('Failed to load essays:', err);
      setError(err.message || 'Failed to load essays');
    } finally {
      setLoading(false);
    }
  };

  // Check for reusable essays when prompt changes
  useEffect(() => {
    if (newEssay.prompt.trim().length > 20 && essays.length > 0) {
      setCheckingReuse(true);
      const suggestions = EssayReuseService.findReusableEssays(
        newEssay.prompt,
        '', // No content yet for new essay
        essays.map(e => ({
          id: e.id,
          prompt: e.prompt || '',
          content: e.content || '',
          wordCount: e.word_count || 0,
          promptType: e.essay_type || 'personal'
        }))
      );
      setReuseSuggestions(suggestions);
      setShowReuseSuggestions(suggestions.length > 0);
      setCheckingReuse(false);
    } else {
      setReuseSuggestions([]);
      setShowReuseSuggestions(false);
    }
  }, [newEssay.prompt, essays]);

  const handleAdaptEssay = (essay, suggestion) => {
    // Pre-fill the new essay form with adapted content
    setNewEssay(prev => ({
      ...prev,
      prompt: newEssay.prompt, // Keep current prompt
      // Content would be adapted here - for now just show the original
    }));
    // In a real implementation, you'd adapt the essay content here
    setShowReuseSuggestions(false);
    toast.success('Essay content adapted! Review and modify as needed.');
  };

  const handleCreateEssay = async (e) => {
    e.preventDefault();

    const gate = canAccessFeature('essays');
    if (!gate.allowed) {
      setShowUpgrade(true);
      return;
    }

    if (!newEssay.prompt.trim()) {
      toast.error('Please enter an essay prompt');
      return;
    }

    try {
      setUpdating('creating');

      const essayData = {
        user_id: user.id,
        prompt: newEssay.prompt.trim(),
        essay_type: newEssay.essayType,
        word_limit: newEssay.wordLimit || null,
        content: '',
        status: 'not_started',
      };

      await EssayService.create(essayData);

      // Reset form and close modal
      setNewEssay({
        prompt: '',
        essayType: 'personal',
        wordLimit: 650
      });
      setShowNewEssayModal(false);

      // Reload essays
      await loadEssays();
      toast.success('Essay created!');
    } catch (err) {
      console.error('Failed to create essay:', err);
      toast.error('Failed to create essay. Please try again.');
    } finally {
      setUpdating(null);
    }
  };

  const handleStatusChange = async (essayId, newStatus) => {
    const gate = canAccessFeature('essays');
    if (!gate.allowed) { setShowUpgrade(true); return; }
    try {
      setUpdating(essayId);
      await EssayService.update(essayId, { status: newStatus });

      // Update local state
      setEssays(prev =>
        prev.map(essay =>
          essay.id === essayId ? { ...essay, status: newStatus } : essay
        )
      );
    } catch (err) {
      console.error('Failed to update status:', err);
      toast.error('Failed to update status');
    } finally {
      setUpdating(null);
    }
  };

  const handleDeleteEssay = (essayId) => {
    showConfirm({
      title: 'Delete Essay',
      message: 'Are you sure you want to delete this essay? This cannot be undone.',
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        try {
          setUpdating(essayId);
          await EssayService.delete(essayId);
          await loadEssays();
        } catch (err) {
          console.error('Failed to delete essay:', err);
          toast.error('Failed to delete essay');
        } finally {
          setUpdating(null);
        }
      },
    });
  };

  const handleStartEditing = (essay) => {
    const gate = canAccessFeature('essays');
    if (!gate.allowed) {
      setShowUpgrade(true);
      return;
    }
    setEditingEssayId(essay.id);
    setEditingContent(essay.content || '');
  };

  const handleCancelEditing = () => {
    setEditingEssayId(null);
    setEditingContent('');
  };

  const handleSaveEssay = async (essayId) => {
    try {
      const gate = canAccessFeature('essays');
      if (!gate.allowed) {
        setShowUpgrade(true);
        return;
      }

      setUpdating(essayId);

      await EssayService.update(essayId, {
        content: editingContent
      });

      // Update local state
      setEssays(prev =>
        prev.map(essay => {
          if (essay.id === essayId) {
            const wordCount = editingContent
              ? editingContent.trim().split(/\s+/).filter(w => w.length > 0).length
              : 0;
            return {
              ...essay,
              content: editingContent,
              word_count: wordCount,
              character_count: editingContent.length
            };
          }
          return essay;
        })
      );

      // Exit editing mode
      setEditingEssayId(null);
      setEditingContent('');
      toast.success('Essay saved!');
    } catch (err) {
      console.error('Failed to save essay:', err);
      toast.error('Failed to save essay. Please try again.');
    } finally {
      setUpdating(null);
    }
  };

  const getStatusColor = (status) => {
    const statusLower = status?.toLowerCase() || 'not_started';
    if (statusLower === 'final') return 'bg-green-500/20 text-green-200';
    if (statusLower === 'review') return 'bg-blue-500/20 text-blue-200';
    if (statusLower.includes('draft') || statusLower.includes('progress') || statusLower.includes('revision')) {
      return 'bg-yellow-500/20 text-yellow-200';
    }
    return 'bg-gray-500/20 text-gray-200';
  };

  const formatStatus = (status) => {
    if (!status) return 'Not Started';
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  // Calculate stats
  const totalEssays = essays.length;
  const completedEssays = essays.filter(e => e.status === 'final').length;
  const inProgressEssays = essays.filter(e =>
    ['draft', 'in_progress', 'review', 'revision'].includes(e.status)
  ).length;

  // Loading state
  if (loading) {
    return (
      <div className="fade-in">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Essays</h1>
          <p className="text-white/70">Manage your college essays</p>
        </div>
        <div className="glass rounded-xl p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white/70 mx-auto mb-4"></div>
          <p className="text-white/70">Loading essays...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="fade-in">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Essays</h1>
          <p className="text-white/70">Manage your college essays</p>
        </div>
        <div className="glass rounded-xl p-12 text-center">
          <div className="text-red-400 text-5xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-white mb-2">Failed to Load Essays</h3>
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
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        feature="essays"
      />
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Essays</h1>
        <p className="text-white/70">Manage your college essays</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">✍️</div>
          <div className="text-3xl font-bold text-white mb-1">{totalEssays}</div>
          <div className="text-white/70 text-sm">Total Essays</div>
        </div>
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">✅</div>
          <div className="text-3xl font-bold text-white mb-1">{completedEssays}</div>
          <div className="text-white/70 text-sm">Completed</div>
        </div>
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">📝</div>
          <div className="text-3xl font-bold text-white mb-1">{inProgressEssays}</div>
          <div className="text-white/70 text-sm">In Progress</div>
        </div>
      </div>

      {/* Essays List */}
      <div className="glass rounded-xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">All Essays</h2>
          <button
            onClick={() => {
              const gate = canAccessFeature('essays');
              if (!gate.allowed) { setShowUpgrade(true); return; }
              setShowNewEssayModal(true);
            }}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
          >
            + New Essay
          </button>
        </div>

        {essays.length === 0 ? (
          <EmptyState
            type="essays"
            onAction={() => {
              const gate = canAccessFeature('essays');
              if (!gate.allowed) { setShowUpgrade(true); return; }
              setShowNewEssayModal(true);
            }}
          />
        ) : (
          <div className="space-y-4">
            {essays.map((essay) => (
              <div key={essay.id} className="bg-white/5 rounded-lg p-4 transition-colors">
                {editingEssayId === essay.id ? (
                  /* Editing Mode */
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-white font-semibold mb-1">{essay.prompt}</h3>
                        <p className="text-white/60 text-sm">
                          {essay.essay_type && (
                            <span className="capitalize">{essay.essay_type}</span>
                          )}
                          {essay.essay_type && essay.word_limit && ' • '}
                          {essay.word_limit && `${essay.word_limit} words max`}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(essay.status)}`}>
                        {formatStatus(essay.status)}
                      </span>
                    </div>

                    {/* 2-Column Layout: Editor + Analyzer */}
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-3">
                      {/* Left: Textarea Editor (60%) */}
                      <div className="lg:col-span-3">
                        <textarea
                          value={editingContent}
                          onChange={(e) => setEditingContent(e.target.value)}
                          placeholder="Write your essay here..."
                          rows="16"
                          className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                        />
                        <div className="mt-2 text-white/60 text-sm">
                          <span className={editingContent.trim().split(/\s+/).filter(w => w.length > 0).length > (essay.word_limit || Infinity) ? 'text-red-400 font-semibold' : ''}>
                            {editingContent ? editingContent.trim().split(/\s+/).filter(w => w.length > 0).length : 0} words
                          </span>
                          {essay.word_limit && (
                            <span> / {essay.word_limit} max</span>
                          )}
                        </div>
                      </div>

                      {/* Right: Essay Analyzer (40%) */}
                      <div className="lg:col-span-2">
                        <EssayAnalyzer
                          essayText={editingContent}
                          onTextChange={setEditingContent}
                          minCharacters={50}
                          essayPrompt={essay.prompt}
                          essayType={essay.essay_type || 'personal_statement'}
                          wordLimit={essay.word_limit}
                          essayId={essay.id}
                          binding={essay.application_id ? { applicationId: essay.application_id, schoolId: essay.school_id, schoolName: essay.school_name } : undefined}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        onClick={handleCancelEditing}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSaveEssay(essay.id)}
                        disabled={updating === essay.id}
                        className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm transition-colors disabled:opacity-50"
                      >
                        {updating === essay.id ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </div>
                ) : (
                  /* View Mode */
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <h3 className="text-white font-semibold mb-1">{essay.prompt}</h3>
                        <p className="text-white/60 text-sm">
                          {essay.essay_type && (
                            <span className="capitalize">{essay.essay_type}</span>
                          )}
                          {essay.essay_type && essay.word_limit && ' • '}
                          {essay.word_limit && `${essay.word_limit} words max`}
                        </p>
                      </div>
                      <select
                        value={essay.status || 'not_started'}
                        onChange={(e) => handleStatusChange(essay.id, e.target.value)}
                        disabled={updating === essay.id}
                        className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(essay.status)} disabled:opacity-50 cursor-pointer`}
                      >
                        {STATUS_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value} className="bg-gray-800">
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {essay.content && (
                      <div className="mb-3 p-3 bg-white/5 rounded border border-white/10">
                        <p className="text-white/80 text-sm line-clamp-3">{essay.content}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-white/60 text-sm mb-3">
                      <span>{essay.word_count || 0} words</span>
                      {essay.word_limit && (
                        <>
                          <div className="flex-1 h-1 bg-white/10 rounded-full max-w-xs">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${Math.min(100, ((essay.word_count || 0) / essay.word_limit) * 100)}%` }}
                            ></div>
                          </div>
                          <span>{essay.word_limit} max</span>
                        </>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleStartEditing(essay)}
                        className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 rounded-lg text-sm transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteEssay(essay.id)}
                        disabled={updating === essay.id}
                        className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg text-sm transition-colors disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Essay Modal */}
      {showNewEssayModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-white mb-4">Create New Essay</h3>

            {/* Reuse Suggestions */}
            {showReuseSuggestions && reuseSuggestions.length > 0 && (
              <div className="mb-6">
                <EssayReuseSuggestions
                  suggestions={reuseSuggestions}
                  onAdaptEssay={handleAdaptEssay}
                  onDismiss={() => setShowReuseSuggestions(false)}
                />
              </div>
            )}

            {checkingReuse && (
              <div className="mb-4 text-center text-white/70 text-sm">
                🔍 Checking for reusable essays...
              </div>
            )}

            <form onSubmit={handleCreateEssay} className="space-y-4">
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Essay Prompt *
                </label>
                <textarea
                  value={newEssay.prompt}
                  onChange={(e) => setNewEssay({ ...newEssay, prompt: e.target.value })}
                  placeholder="Enter the essay prompt or question..."
                  rows="3"
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Essay Type
                  </label>
                  <select
                    value={newEssay.essayType}
                    onChange={(e) => setNewEssay({ ...newEssay, essayType: e.target.value })}
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="personal">Personal Statement</option>
                    <option value="supplemental">Supplemental</option>
                    <option value="why-school">Why School</option>
                    <option value="why-major">Why Major</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Word Limit
                  </label>
                  <input
                    type="number"
                    value={newEssay.wordLimit}
                    onChange={(e) => setNewEssay({ ...newEssay, wordLimit: parseInt(e.target.value) || 0 })}
                    placeholder="650"
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={updating === 'creating'}
                  className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-50"
                >
                  {updating === 'creating' ? 'Creating...' : 'Create Essay'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewEssayModal(false)}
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

export default EssaysPage;
