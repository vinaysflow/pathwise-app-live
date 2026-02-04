/**
 * Update Progress Modal Component
 * 
 * Form to update current progress toward a goal
 */

import React, { useState } from 'react';
import { GoalService } from '../../services/goals/GoalService';
import { GoalReengineeringService } from '../../services/goals/GoalReengineeringService';
import { StorageHelper } from '../../utils/storage';
import { logError } from '../../utils/monitoring';
import type { StudentGoal } from '../../types/GoalTypes';
import type { StudentProfile } from '../../types/StudentProfile.types';

interface UpdateProgressModalProps {
  goal: StudentGoal;
  currentProfile: StudentProfile;
  onClose: () => void;
  onSave: () => void;
}

export default function UpdateProgressModal({
  goal,
  currentProfile,
  onClose,
  onSave
}: UpdateProgressModalProps) {
  const [formData, setFormData] = useState({
    gpa: currentProfile.gpa ?? goal.progress?.currentGPA ?? '',
    satScore: currentProfile.satScore ?? goal.progress?.currentSAT ?? '',
    actScore: currentProfile.actScore ?? '',
    apCourses: currentProfile.currentCourses?.filter(c => c.includes('AP')) || [],
    completedItems: goal.actionPlan?.items
      .filter(item => item.completed)
      .map(item => item.id) || []
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const actionPlanItems = goal.actionPlan?.items || [];

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleToggleActionItem = (itemId: string) => {
    setFormData(prev => ({
      ...prev,
      completedItems: prev.completedItems.includes(itemId)
        ? prev.completedItems.filter(id => id !== itemId)
        : [...prev.completedItems, itemId]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      // Update profile
      const updatedProfile = {
        ...currentProfile,
        gpa: formData.gpa ? parseFloat(formData.gpa.toString()) : currentProfile.gpa,
        satScore: formData.satScore ? parseInt(formData.satScore.toString()) : currentProfile.satScore,
        actScore: formData.actScore ? parseInt(formData.actScore.toString()) : currentProfile.actScore,
        currentCourses: formData.apCourses
      };
      StorageHelper.save('profile', updatedProfile);

      // Update action plan items
      const updatedActionPlan = goal.actionPlan ? {
        ...goal.actionPlan,
        items: goal.actionPlan.items.map(item => ({
          ...item,
          completed: formData.completedItems.includes(item.id),
          completedDate: formData.completedItems.includes(item.id) && !item.completed
            ? new Date().toISOString()
            : item.completedDate
        }))
      } : undefined;

      // Update goal with new action plan
      if (updatedActionPlan) {
        await GoalService.updateGoal(goal.id, { actionPlan: updatedActionPlan });
      }

      // Recalculate progress
      const updatedGoal = {
        ...goal,
        actionPlan: updatedActionPlan
      };
      const newProgress = GoalReengineeringService.trackProgress(
        updatedGoal,
        updatedProfile
      );

      // Save updated progress
      await GoalService.updateGoal(goal.id, { progress: newProgress });

      onSave();
    } catch (err) {
      logError(err instanceof Error ? err : new Error(String(err)), {
        component: 'UpdateProgressModal',
        action: 'handleSubmit'
      });
      setError('Failed to update progress. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-xl border border-white/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-white">
              Update Progress: {goal.targetSchoolName}
            </h2>
            <button
              onClick={onClose}
              className="text-white/70 hover:text-white transition-colors text-2xl"
            >
              ×
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Academic Metrics */}
            <div>
              <h3 className="text-lg font-medium text-white mb-4">Academic Metrics</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/90 mb-2 text-sm">Current GPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="4.0"
                    value={formData.gpa}
                    onChange={(e) => handleChange('gpa', e.target.value)}
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="3.5"
                  />
                </div>
                <div>
                  <label className="block text-white/90 mb-2 text-sm">Current SAT</label>
                  <input
                    type="number"
                    min="400"
                    max="1600"
                    value={formData.satScore}
                    onChange={(e) => handleChange('satScore', e.target.value)}
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="1200"
                  />
                </div>
              </div>
            </div>

            {/* Action Plan Items */}
            {actionPlanItems.length > 0 && (
              <div>
                <h3 className="text-lg font-medium text-white mb-4">Action Plan Items</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {actionPlanItems.map(item => (
                    <label
                      key={item.id}
                      className="flex items-start gap-3 p-3 bg-white/5 rounded-lg border border-white/10 cursor-pointer hover:bg-white/10 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={formData.completedItems.includes(item.id)}
                        onChange={() => handleToggleActionItem(item.id)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            item.priority === 'high' ? 'bg-red-500/20 text-red-200' :
                            item.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-200' :
                            'bg-blue-500/20 text-blue-200'
                          }`}>
                            {item.priority.toUpperCase()}
                          </span>
                          <span className="text-xs text-white/60">{item.category}</span>
                        </div>
                        <div className="text-white font-medium">{item.task}</div>
                        <div className="text-sm text-white/70">{item.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t border-white/20">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-white/20 disabled:cursor-not-allowed rounded-lg text-white font-medium transition-colors"
              >
                {saving ? 'Saving...' : 'Save Progress'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
