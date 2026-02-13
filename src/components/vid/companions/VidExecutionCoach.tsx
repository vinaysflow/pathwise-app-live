/**
 * VidExecutionCoach — Grade 12 (pre-submit) inline card component.
 *
 * Deadline prioritizer, application completeness tracker, stalled essay
 * alert, goal progress check, and score update impact.
 *
 * Pure presentational: props in, JSX out, no data = no render.
 */

import React from 'react';
import { Clock, CheckCircle, FileText, Target, TrendingUp } from 'lucide-react';
import { useVidFeatureFlag } from '../../../hooks/useVidFeatureFlag';
import type { GoalProgress } from '../../../services/counselor/contracts/CounselorContract';

interface VidExecutionCoachProps {
  applicationState?: {
    totalApplications?: number;
    submittedCount?: number;
    upcomingDeadlines?: Array<{ school: string; date: string; type: string }>;
    essaysInProgress?: Array<{ school: string; prompt: string; wordCount: number }>;
  };
  goalProgress?: GoalProgress;
  onAskVid: (prompt: string) => void;
}

function daysUntil(dateStr: string): number {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function urgencyColor(days: number): string {
  if (days <= 7) return 'bg-red-500/20 text-red-300 border-red-500/30';
  if (days <= 14) return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
  return 'bg-green-500/20 text-green-300 border-green-500/30';
}

const VidExecutionCoach: React.FC<VidExecutionCoachProps> = ({
  applicationState,
  goalProgress,
  onAskVid,
}) => {
  const { vidEnabled } = useVidFeatureFlag();

  if (!vidEnabled) return null;
  if (!applicationState) return null;

  const deadlines = [...(applicationState.upcomingDeadlines ?? [])]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const stalledEssays = (applicationState.essaysInProgress ?? []).filter((e) => e.wordCount < 100);
  const totalApps = applicationState.totalApplications ?? 0;
  const submitted = applicationState.submittedCount ?? 0;
  const stalledGoals = goalProgress?.stalledGoals ?? [];
  const completionPct = totalApps > 0 ? Math.round((submitted / totalApps) * 100) : 0;

  return (
    <div data-testid="vid-execution-coach" className="space-y-4">
      {/* Deadline Prioritizer */}
      {deadlines.length > 0 && (
        <div className="bg-white/5 rounded-xl p-5 border border-white/10">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} className="text-purple-400" />
            <h4 className="text-sm font-semibold text-white">Upcoming Deadlines</h4>
          </div>
          <div className="space-y-2">
            {deadlines.map((d) => {
              const days = daysUntil(d.date);
              return (
                <div
                  key={`${d.school}-${d.date}`}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 border ${urgencyColor(days)}`}
                >
                  <div>
                    <span className="text-sm text-white/90">{d.school}</span>
                    <span className="ml-2 text-xs text-white/50">{d.type}</span>
                  </div>
                  <span className="text-xs font-medium">
                    {days <= 0 ? 'Past due' : `${days}d left`}
                  </span>
                </div>
              );
            })}
          </div>
          <button
            onClick={() => onAskVid('Help me prioritize')}
            data-testid="ask-vid-chip"
            className="mt-3 px-3 py-1.5 text-xs rounded-full bg-purple-600/20 text-purple-200 border border-purple-500/30 hover:bg-purple-500/30 transition-colors"
          >
            Ask Vid: Help me prioritize
          </button>
        </div>
      )}

      {/* Application Completeness */}
      {totalApps > 0 && (
        <div className="bg-white/5 rounded-xl p-5 border border-white/10">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle size={16} className="text-purple-400" />
            <h4 className="text-sm font-semibold text-white">Application Progress</h4>
          </div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-white/60">{submitted} of {totalApps} submitted</span>
            <span className="text-xs font-medium text-white/80">{completionPct}%</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2">
            <div
              className="bg-purple-500 h-2 rounded-full transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Stalled Essay Alert */}
      {stalledEssays.length > 0 && (
        <div className="bg-red-500/10 rounded-xl p-5 border border-red-500/20">
          <div className="flex items-center gap-2 mb-2">
            <FileText size={16} className="text-red-400" />
            <h4 className="text-sm font-semibold text-red-200">Essays Need Attention</h4>
          </div>
          <ul className="space-y-1 mb-3">
            {stalledEssays.map((essay) => (
              <li key={`${essay.school}-${essay.prompt}`} className="text-xs text-white/60">
                • {essay.school}: {essay.prompt} ({essay.wordCount} words)
              </li>
            ))}
          </ul>
          <button
            onClick={() => onAskVid('Help me brainstorm this essay')}
            data-testid="ask-vid-chip"
            className="px-3 py-1.5 text-xs rounded-full bg-red-500/20 text-red-200 border border-red-500/30 hover:bg-red-500/30 transition-colors"
          >
            Ask Vid: Help me brainstorm this essay
          </button>
        </div>
      )}

      {/* Goal Progress Check */}
      {stalledGoals.length > 0 && (
        <div className="bg-amber-500/10 rounded-xl p-5 border border-amber-500/20">
          <div className="flex items-center gap-2 mb-2">
            <Target size={16} className="text-amber-400" />
            <h4 className="text-sm font-semibold text-amber-200">Stalled Goals</h4>
          </div>
          <ul className="space-y-1 mb-3">
            {stalledGoals.map((goal) => (
              <li key={goal} className="text-xs text-white/60">• {goal}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Score Update Impact */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onAskVid('What if my test scores change?')}
          data-testid="ask-vid-chip"
          className="px-3 py-1.5 text-xs rounded-full bg-purple-600/20 text-purple-200 border border-purple-500/30 hover:bg-purple-500/30 transition-colors"
        >
          <TrendingUp size={12} className="inline mr-1" />
          Ask Vid: What if my test scores change?
        </button>
      </div>
    </div>
  );
};

export default VidExecutionCoach;
