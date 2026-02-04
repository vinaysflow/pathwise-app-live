import { TimelineManager } from '../timeline/core/TimelineManager';
import { NotificationsService } from '../notifications/NotificationsService';

export type IndiaAlertPriority = 'low' | 'normal' | 'high' | 'urgent';

export type IndiaAlert = {
  key: string;
  title: string;
  message: string;
  priority: IndiaAlertPriority;
  link?: string;
};

type AppLike = {
  id?: string;
  school_id?: string;
  schoolId?: string;
  school_name?: string;
  schoolName?: string;
  deadline?: string | Date | null;
  deadline_date?: string | Date | null;
};

const EMITTED_KEY = 'india-emitted-notifications-v1';

function loadEmitted(): Record<string, number> {
  try {
    const raw = localStorage.getItem(EMITTED_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function saveEmitted(map: Record<string, number>) {
  try {
    localStorage.setItem(EMITTED_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function daysUntil(date: Date): number {
  const ms = date.getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

function isThreshold(d: number): boolean {
  return d <= 0 || d === 1 || d === 3 || d === 7 || d === 14;
}

function toDate(value: any): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function normalizeSchoolName(app: AppLike): string {
  return app.school_name || app.schoolName || 'School';
}

function normalizeSchoolId(app: AppLike): string | undefined {
  return app.school_id || app.schoolId || (app.id ? String(app.id) : undefined);
}

export class IndiaAlertsService {
  static async buildAlerts(params: {
    userId?: string | null;
    isGuest?: boolean;
    applications: AppLike[];
  }): Promise<IndiaAlert[]> {
    const alerts: IndiaAlert[] = [];
    const isGuest = params.isGuest ?? false;

    // 1) Test milestones (from TimelineManager)
    const manager = new TimelineManager();
    const upcoming = manager.getUpcomingMilestones(14).filter(e => e.milestone.type === 'test');
    for (const e of upcoming) {
      const d = e.isOverdue ? -e.daysUntil : e.daysUntil;
      if (!isThreshold(d)) continue;

      const key = `test:${e.id}:${d}`;
      const priority: IndiaAlertPriority =
        d <= 0 || d <= 3 ? 'urgent' : d <= 7 ? 'high' : 'normal';

      alerts.push({
        key,
        title: e.isOverdue ? `Overdue: ${e.milestone.title}` : `Upcoming: ${e.milestone.title}`,
        message: `${e.urgencyMessage} (${e.milestone.date.toLocaleDateString()})`,
        priority,
        link: '/dashboard',
      });
    }

    // 2) Application deadlines (from dashboard data)
    for (const app of params.applications || []) {
      const deadline = toDate(app.deadline_date ?? app.deadline);
      if (!deadline) continue;
      const d = daysUntil(deadline);
      if (!isThreshold(d)) continue;

      const schoolName = normalizeSchoolName(app);
      const schoolId = normalizeSchoolId(app);
      const key = `app:${schoolId || schoolName}:${d}`;

      alerts.push({
        key,
        title: d <= 0 ? `Overdue: ${schoolName} deadline` : `Deadline: ${schoolName}`,
        message: `Due in ${d <= 0 ? 0 : d} day${Math.abs(d) === 1 ? '' : 's'} (${deadline.toLocaleDateString()})`,
        priority: d <= 0 || d <= 3 ? 'urgent' : d <= 7 ? 'high' : 'normal',
        link: '/applications',
      });
    }

    // 3) Emit to DB notifications for authenticated users (deduped client-side)
    if (!isGuest && params.userId) {
      const emitted = loadEmitted();
      const now = Date.now();

      // expire old entries (7 days)
      for (const [k, ts] of Object.entries(emitted)) {
        if (now - ts > 7 * 24 * 60 * 60 * 1000) delete emitted[k];
      }

      for (const alert of alerts) {
        if (emitted[alert.key]) continue;

        try {
          await NotificationsService.createNotification({
            userId: params.userId,
            type: alert.link === '/applications' ? 'deadline' : 'reminder',
            title: alert.title,
            message: alert.message,
            link: alert.link,
            priority: alert.priority,
            sentVia: ['in_app'],
            metadata: { source: 'india', key: alert.key },
          });
          emitted[alert.key] = now;
        } catch (e) {
          // Non-fatal; UI alerts still render
          console.warn('Failed to create notification', e);
        }
      }

      saveEmitted(emitted);
    }

    // Order: urgent/high first, then recent
    const priorityRank: Record<IndiaAlertPriority, number> = {
      urgent: 0,
      high: 1,
      normal: 2,
      low: 3,
    };

    return alerts.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
  }
}

