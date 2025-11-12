/**
 * ActivitiesInput Component
 *
 * Gamified extracurricular activities input for profile enhancement
 * Alpha design: Glass morphism, purple/pink gradient, emoji-driven, mobile-first
 *
 * Gamification features:
 * - Profile strength indicator (0-100%)
 * - Achievement badges (🏆 Strong Profile, ⭐ Competitive, 💪 Well-Rounded)
 * - Visual feedback on activity quality
 * - Progress tracking
 */

import React, { useState } from 'react';

const ActivitiesInput = ({ activities = [], onChange }) => {
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    role: '',
    hours_per_week: '',
    weeks_per_year: '',
    years: '',
    description: ''
  });

  // Gamification: Calculate profile strength
  const calculateProfileStrength = () => {
    if (activities.length === 0) return 0;

    let score = 0;

    // Base points for having activities
    score += Math.min(activities.length * 15, 45); // Max 45 points for 3+ activities

    // Quality points for leadership
    const leadershipCount = activities.filter(a =>
      a.role?.toLowerCase().includes('president') ||
      a.role?.toLowerCase().includes('captain') ||
      a.role?.toLowerCase().includes('lead') ||
      a.role?.toLowerCase().includes('founder')
    ).length;
    score += Math.min(leadershipCount * 20, 40); // Max 40 points for 2+ leadership roles

    // Commitment points (hours * years)
    const totalCommitment = activities.reduce((sum, a) => {
      const hours = (a.hours_per_week || 0) * (a.weeks_per_year || 0) * (a.years || 0);
      return sum + hours;
    }, 0);
    score += Math.min(totalCommitment / 100, 15); // Max 15 points

    return Math.min(Math.round(score), 100);
  };

  const profileStrength = calculateProfileStrength();

  // Gamification: Get badge based on strength
  const getBadge = () => {
    if (profileStrength >= 80) return { emoji: '🏆', label: 'Exceptional Profile', color: 'text-yellow-300' };
    if (profileStrength >= 60) return { emoji: '⭐', label: 'Strong Profile', color: 'text-purple-300' };
    if (profileStrength >= 40) return { emoji: '💪', label: 'Good Profile', color: 'text-blue-300' };
    if (profileStrength >= 20) return { emoji: '🎯', label: 'Building Profile', color: 'text-green-300' };
    return { emoji: '🌱', label: 'Getting Started', color: 'text-gray-300' };
  };

  const badge = getBadge();

  const handleAdd = () => {
    setEditingIndex(null);
    setFormData({
      name: '',
      role: '',
      hours_per_week: '',
      weeks_per_year: '',
      years: '',
      description: ''
    });
    setShowForm(true);
  };

  const handleEdit = (index) => {
    setEditingIndex(index);
    setFormData(activities[index]);
    setShowForm(true);
  };

  const handleDelete = (index) => {
    const updated = activities.filter((_, i) => i !== index);
    onChange(updated);
  };

  const handleSave = () => {
    if (!formData.name.trim()) return;

    let updated;
    if (editingIndex !== null) {
      updated = [...activities];
      updated[editingIndex] = formData;
    } else {
      updated = [...activities, formData];
    }

    onChange(updated);
    setShowForm(false);
    setFormData({
      name: '',
      role: '',
      hours_per_week: '',
      weeks_per_year: '',
      years: '',
      description: ''
    });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingIndex(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="space-y-6">
      {/* Gamification: Profile Strength Indicator */}
      <div className="glass rounded-xl p-6 animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <span className="text-3xl">{badge.emoji}</span>
              Profile Strength
            </h3>
            <p className={`text-sm ${badge.color} font-medium`}>{badge.label}</p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-bold text-white">{profileStrength}%</div>
            <p className="text-xs text-white/70">Match Accuracy</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="relative h-3 bg-white/10 rounded-full overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${profileStrength}%`,
              background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)'
            }}
          />
        </div>

        {/* Motivational message */}
        {profileStrength < 60 && (
          <p className="text-sm text-white/70 mt-3">
            💡 Add {activities.length === 0 ? '2-3' : 'more'} activities with leadership roles to unlock better matches!
          </p>
        )}
      </div>

      {/* Activities List */}
      {activities.length > 0 && (
        <div className="space-y-3 animate-slide-up">
          {activities.map((activity, index) => (
            <div
              key={index}
              className="glass rounded-lg p-4 hover:scale-[1.02] transition-transform duration-200"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="text-lg font-bold text-white">{activity.name}</h4>
                  {activity.role && (
                    <p className="text-purple-300 text-sm font-medium mt-1">
                      {activity.role}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-white/70">
                    {activity.hours_per_week && (
                      <span>⏱️ {activity.hours_per_week}h/week</span>
                    )}
                    {activity.years && (
                      <span>📅 {activity.years} year{activity.years > 1 ? 's' : ''}</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(index)}
                    className="text-white/70 hover:text-white transition-colors p-2"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(index)}
                    className="text-red-300 hover:text-red-200 transition-colors p-2"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Activity Button */}
      {!showForm && (
        <button
          onClick={handleAdd}
          className="w-full py-4 px-6 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] active:scale-95"
        >
          <span className="text-2xl mr-2">✨</span>
          Add Activity
        </button>
      )}

      {/* Activity Form */}
      {showForm && (
        <div className="glass rounded-xl p-6 space-y-4 animate-fade-in">
          <h3 className="text-xl font-bold text-white mb-4">
            {editingIndex !== null ? '✏️ Edit Activity' : '✨ Add Activity'}
          </h3>

          {/* Activity Name */}
          <div>
            <label className="block text-white font-medium mb-2">Activity Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g., Robotics Club, Student Government"
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Role */}
          <div>
            <label className="block text-white font-medium mb-2">Your Role</label>
            <input
              type="text"
              name="role"
              value={formData.role}
              onChange={handleChange}
              placeholder="e.g., President, Captain, Member"
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Time Commitment */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-white font-medium mb-2">Hours/Week</label>
              <input
                type="number"
                name="hours_per_week"
                value={formData.hours_per_week}
                onChange={handleChange}
                placeholder="10"
                min="0"
                max="40"
                className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-white font-medium mb-2">Weeks/Year</label>
              <input
                type="number"
                name="weeks_per_year"
                value={formData.weeks_per_year}
                onChange={handleChange}
                placeholder="40"
                min="0"
                max="52"
                className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-white font-medium mb-2">Years</label>
              <input
                type="number"
                name="years"
                value={formData.years}
                onChange={handleChange}
                placeholder="2"
                min="0"
                max="4"
                className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              onClick={handleSave}
              disabled={!formData.name.trim()}
              className="flex-1 py-3 px-6 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:from-gray-500 disabled:to-gray-600 text-white font-bold rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] active:scale-95 disabled:cursor-not-allowed"
            >
              💾 Save
            </button>
            <button
              onClick={handleCancel}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-medium rounded-lg transition-all duration-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {activities.length === 0 && !showForm && (
        <div className="text-center py-8 px-4 glass rounded-xl">
          <div className="text-6xl mb-4">🎯</div>
          <h3 className="text-xl font-bold text-white mb-2">No Activities Yet</h3>
          <p className="text-white/70 text-sm">
            Add your extracurriculars to boost your profile strength and get better matches!
          </p>
        </div>
      )}
    </div>
  );
};

export default ActivitiesInput;
