import React, { useCallback, useEffect, useState } from 'react';
import { syncService } from '../../services/sync/SyncService';
import type { ActionItem, ActionPlan } from '../../services/assessment/ActionPlanService';

interface GuidanceCardProps {
  userId: string;
}

interface StoredPlan extends ActionPlan {
  id?: string;
  user_id: string;
}

const URGENCY_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  this_week: { bg: 'bg-red-500/20', text: 'text-red-300', label: 'This Week' },
  this_month: { bg: 'bg-yellow-500/20', text: 'text-yellow-300', label: 'This Month' },
  this_semester: { bg: 'bg-green-500/20', text: 'text-green-300', label: 'This Semester' },
};

const CATEGORY_ICONS: Record<string, string> = {
  academic: '📚',
  test_prep: '📝',
  activities: '🏆',
  essays: '✍️',
  applications: '📋',
};

export function GuidanceCard({ userId }: GuidanceCardProps) {
  const [plan, setPlan] = useState<StoredPlan | null>(null);
  const [loading, setLoading] = useState(true);

  const cacheKey = `sync_action_plan_${userId}`;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await syncService.read<StoredPlan>(
          'user_action_plans',
          { column: 'user_id', value: userId },
          { cacheKey },
        );
        if (!cancelled) setPlan(data);
      } catch {
        // graceful degradation — card just stays in empty state
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [userId, cacheKey]);

  const toggleAction = useCallback(
    async (actionId: string) => {
      if (!plan) return;

      const updated = plan.priority_actions.map((a: ActionItem) =>
        a.id === actionId ? { ...a, completed: !a.completed } : a,
      );

      // Optimistic update
      setPlan({ ...plan, priority_actions: updated });

      try {
        await syncService.write(
          'user_action_plans',
          {
            user_id: userId,
            priority_actions: updated,
          },
          { onConflict: 'user_id', cacheKey },
        );
      } catch {
        // Revert on failure
        setPlan(plan);
      }
    },
    [plan, userId, cacheKey],
  );

  // ── Loading skeleton ────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="glass rounded-xl p-5 md:p-6 animate-pulse">
        <div className="h-5 w-48 bg-white/10 rounded mb-4" />
        <div className="h-3 w-72 bg-white/10 rounded mb-6" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-white/5 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  // ── Empty state ─────────────────────────────────────────────────────
  if (!plan || !plan.priority_actions?.length) {
    return (
      <div className="glass rounded-xl p-5 md:p-6 text-center">
        <div className="text-3xl mb-3">🗺️</div>
        <h3 className="text-lg font-semibold text-white mb-1">Your Action Plan</h3>
        <p className="text-white/60 text-sm">
          Complete your assessment to unlock your personalized action plan
        </p>
      </div>
    );
  }

  // ── Active plan ─────────────────────────────────────────────────────
  const completedCount = plan.priority_actions.filter((a) => a.completed).length;
  const totalCount = plan.priority_actions.length;

  return (
    <div className="glass rounded-xl p-5 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-lg font-semibold text-white">{plan.plan_title}</h3>
        <span className="text-xs text-white/50">
          {completedCount}/{totalCount} done
        </span>
      </div>
      <p className="text-sm text-white/60 mb-5">{plan.plan_summary}</p>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-white/10 rounded-full mb-5 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-500"
          style={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%` }}
        />
      </div>

      {/* Action items */}
      <div className="space-y-3">
        {plan.priority_actions.map((action) => {
          const urgency = URGENCY_STYLES[action.urgency] ?? URGENCY_STYLES.this_month;
          const icon = CATEGORY_ICONS[action.category] ?? '📌';

          return (
            <div
              key={action.id}
              onClick={() => toggleAction(action.id)}
              className={`bg-white/5 rounded-lg p-4 cursor-pointer hover:bg-white/10 transition-colors ${
                action.completed ? 'opacity-60' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Completion circle */}
                <div
                  className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                    action.completed
                      ? 'bg-green-500 border-green-500'
                      : 'border-white/30'
                  }`}
                >
                  {action.completed && (
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-base">{icon}</span>
                    <span
                      className={`text-sm font-medium text-white ${
                        action.completed ? 'line-through' : ''
                      }`}
                    >
                      {action.title}
                    </span>
                  </div>
                  {action.description && (
                    <p className="text-xs text-white/50 mb-2">{action.description}</p>
                  )}
                  <span
                    className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-medium ${urgency.bg} ${urgency.text}`}
                  >
                    {urgency.label}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
