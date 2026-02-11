import React, { useState } from 'react';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';

/**
 * AwardsInput Component
 *
 * Holistic admissions feature: Awards & Honors tracking
 * - Academic awards (National Merit, AP Scholar, etc.)
 * - Competition awards (Science Olympiad, Math competitions, etc.)
 * - Service awards (Presidential Service Award, etc.)
 * - Leadership recognition
 *
 * Levels: International, National, State, Regional, School
 * Prestige scoring helps with match algorithm
 */

export default function AwardsInput({ awards = [], onChange }) {
  const { dialogProps, showConfirm } = useConfirmDialog();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    organization: '',
    category: '',
    level: '',
    year: new Date().getFullYear().toString(),
    description: ''
  });

  // Award categories
  const categories = [
    { value: 'academic', label: 'Academic', emoji: '📚', color: 'blue' },
    { value: 'competition', label: 'Competition', emoji: '🏆', color: 'yellow' },
    { value: 'service', label: 'Service', emoji: '🤝', color: 'green' },
    { value: 'leadership', label: 'Leadership', emoji: '👑', color: 'purple' }
  ];

  // Award levels (prestige hierarchy)
  const levels = [
    { value: 'international', label: 'International', emoji: '🌍', prestige: 100 },
    { value: 'national', label: 'National', emoji: '🇺🇸', prestige: 80 },
    { value: 'state', label: 'State', emoji: '📍', prestige: 60 },
    { value: 'regional', label: 'Regional', emoji: '🗺️', prestige: 40 },
    { value: 'school', label: 'School', emoji: '🏫', prestige: 20 }
  ];

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handleSave = () => {
    // Validate required fields
    if (!formData.name || !formData.organization || !formData.category || !formData.level) {
      setError('Please fill in all required fields');
      return;
    }

    const newAward = {
      id: editingId || `award-${Date.now()}`,
      ...formData,
      prestige: levels.find(l => l.value === formData.level)?.prestige || 20
    };

    if (editingId) {
      // Update existing
      onChange(awards.map(a => a.id === editingId ? newAward : a));
    } else {
      // Add new
      onChange([...awards, newAward]);
    }

    // Reset form
    setFormData({
      name: '',
      organization: '',
      category: '',
      level: '',
      year: new Date().getFullYear().toString(),
      description: ''
    });
    setIsAdding(false);
    setEditingId(null);
    setError(null);
  };

  const handleEdit = (award) => {
    setFormData({
      name: award.name,
      organization: award.organization,
      category: award.category,
      level: award.level,
      year: award.year,
      description: award.description || ''
    });
    setEditingId(award.id);
    setIsAdding(true);
  };

  const handleDelete = (id) => {
    showConfirm({
      title: 'Delete Award',
      message: 'Are you sure you want to delete this award?',
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: () => {
        onChange(awards.filter(a => a.id !== id));
      },
    });
  };

  const handleCancel = () => {
    setFormData({
      name: '',
      organization: '',
      category: '',
      level: '',
      year: new Date().getFullYear().toString(),
      description: ''
    });
    setIsAdding(false);
    setEditingId(null);
    setError(null);
  };

  const getPrestigeBadge = (level) => {
    const levelData = levels.find(l => l.value === level);
    if (level === 'international' || level === 'national') {
      return '🏆'; // Gold for top tier
    } else if (level === 'state') {
      return '⭐'; // Star for state
    }
    return '✨'; // Sparkle for regional/school
  };

  return (
    <div className="space-y-4">
      <ConfirmDialog {...dialogProps} />
      {/* Header with count */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🏆</span>
          <span className="text-white font-medium">
            {awards.length} {awards.length === 1 ? 'Award' : 'Awards'}
          </span>
        </div>

        {!isAdding && (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg text-white font-medium hover:from-purple-600 hover:to-pink-600 transition-all text-sm"
          >
            + Add Award
          </button>
        )}
      </div>

      {/* Empty state */}
      {awards.length === 0 && !isAdding && (
        <div className="glass rounded-xl p-8 text-center">
          <div className="text-5xl mb-3">🏆</div>
          <h3 className="text-white font-semibold text-lg mb-2">Add Your Awards & Honors</h3>
          <p className="text-white/60 text-sm mb-4">
            Academic achievements, competition wins, and recognition help showcase your excellence
          </p>
        </div>
      )}

      {/* Add/Edit form */}
      {isAdding && (
        <div className="glass rounded-xl p-6 space-y-4">
          <h3 className="text-white font-semibold text-lg mb-4">
            {editingId ? 'Edit Award' : 'Add New Award'}
          </h3>

          {error && (
            <div className="bg-red-500/20 border border-red-500 rounded-lg p-3 text-white text-sm">
              {error}
            </div>
          )}

          {/* Award Name */}
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Award Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., National Merit Finalist, Science Olympiad Gold"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Organization */}
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Organization/Issuer <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., National Merit Scholarship Corporation, Science Olympiad"
              value={formData.organization}
              onChange={(e) => handleChange('organization', e.target.value)}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Category <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {categories.map(cat => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => handleChange('category', cat.value)}
                  className={`
                    p-3 rounded-lg transition-all text-center
                    ${formData.category === cat.value
                      ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400'
                      : 'bg-white/10 border border-white/20 hover:bg-white/15'
                    }
                  `}
                >
                  <div className="text-2xl mb-1">{cat.emoji}</div>
                  <div className="text-white text-sm font-medium">{cat.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Level */}
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Level <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {levels.map(level => (
                <button
                  key={level.value}
                  type="button"
                  onClick={() => handleChange('level', level.value)}
                  className={`
                    p-3 rounded-lg transition-all text-center
                    ${formData.level === level.value
                      ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400'
                      : 'bg-white/10 border border-white/20 hover:bg-white/15'
                    }
                  `}
                >
                  <div className="text-2xl mb-1">{level.emoji}</div>
                  <div className="text-white text-xs font-medium">{level.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Year */}
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Year Received
            </label>
            <input
              type="text"
              placeholder="e.g., 2024"
              value={formData.year}
              onChange={(e) => handleChange('year', e.target.value)}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Description (optional) */}
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Description (Optional)
            </label>
            <textarea
              placeholder="Brief description of the award or achievement..."
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 py-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg text-white font-semibold hover:from-purple-600 hover:to-pink-600 transition-all"
            >
              {editingId ? 'Save Changes' : 'Save Award'}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-3 bg-white/10 border border-white/20 rounded-lg text-white font-semibold hover:bg-white/15 transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Awards list */}
      {awards.length > 0 && (
        <div className="space-y-3">
          {awards.map(award => {
            const category = categories.find(c => c.value === award.category);
            const level = levels.find(l => l.value === award.level);

            return (
              <div
                key={award.id}
                className="glass rounded-xl p-4 hover:bg-white/10 transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">{getPrestigeBadge(award.level)}</span>
                      <h4 className="text-white font-semibold text-lg">{award.name}</h4>
                    </div>

                    <div className="space-y-1 text-sm">
                      <p className="text-white/70">{award.organization}</p>

                      <div className="flex flex-wrap items-center gap-2">
                        {category && (
                          <span className="px-2 py-1 bg-white/10 rounded text-white/80 text-xs">
                            {category.emoji} {category.label}
                          </span>
                        )}
                        {level && (
                          <span className="px-2 py-1 bg-purple-500/20 rounded text-purple-300 text-xs">
                            {level.emoji} {level.label}
                          </span>
                        )}
                        <span className="text-white/60 text-xs">{award.year}</span>
                      </div>

                      {award.description && (
                        <p className="text-white/60 text-xs mt-2">{award.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(award)}
                      aria-label="Edit award"
                      className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all"
                    >
                      <span className="text-white">✏️</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(award.id)}
                      aria-label="Delete award"
                      className="p-2 bg-white/10 hover:bg-red-500/20 rounded-lg transition-all"
                    >
                      <span className="text-white">🗑️</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
