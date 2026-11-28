import type {
  AcademicTask,
  CalendarAgendaItem,
  Course,
  CourseColor,
  GoogleCalendarEvent,
  NotificationPrefs,
  PushAlert,
  TaskType,
  Weekday,
} from '../types/academic';

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const COURSE_SWATCH: Record<CourseColor, string> = {
  blue: 'bg-blue-600',
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
  rose: 'bg-rose-600',
  violet: 'bg-violet-600',
  cyan: 'bg-cyan-600',
};

export const COURSE_SOFT_BG: Record<CourseColor, string> = {
  blue: 'bg-blue-50 text-blue-900 border-blue-200',
  emerald: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  amber: 'bg-amber-50 text-amber-900 border-amber-200',
  rose: 'bg-rose-50 text-rose-900 border-rose-200',
  violet: 'bg-violet-50 text-violet-900 border-violet-200',
  cyan: 'bg-cyan-50 text-cyan-900 border-cyan-200',
};

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateTime(isoLocal: string): Date {
  // Supports "YYYY-MM-DDTHH:mm" or full ISO strings
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoLocal)) {
    const [y, m, d] = isoLocal.split('-').map(Number);
    return new Date(y, m - 1, d, 9, 0, 0, 0);
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(isoLocal)) {
    const [datePart, timePart] = isoLocal.split('T');
    const [y, m, d] = datePart.split('-').map(Number);
    const [hh, mm] = timePart.split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm, 0, 0);
  }
  return new Date(isoLocal);
}

export function addDays(base: Date, days: number): Date {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr ?? 0);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatDueShort(isoLocal: string, now: Date = new Date()): string {
  const due = parseLocalDateTime(isoLocal);
  const todayKey = toDateKey(now);
  const tomorrowKey = toDateKey(addDays(now, 1));
  const dueKey = toDateKey(due);
  const time = formatTime12h(
    `${String(due.getHours()).padStart(2, '0')}:${String(due.getMinutes()).padStart(2, '0')}`
  );
  if (dueKey === todayKey) return `Today, ${time}`;
  if (dueKey === tomorrowKey) return `Tomorrow, ${time}`;
  const month = due.toLocaleString('en-US', { month: 'short' });
  return `${month} ${due.getDate()}, ${time}`;
}

export type UrgencyState = 'completed' | 'overdue' | 'urgent' | 'upcoming';

export function getTaskUrgency(task: AcademicTask, now: Date = new Date()): UrgencyState {
  if (task.completed) return 'completed';
  const diffMs = parseLocalDateTime(task.dueDate).getTime() - now.getTime();
  if (diffMs < 0) return 'overdue';
  if (diffMs <= 48 * 60 * 60 * 1000) return 'urgent';
  return 'upcoming';
}

export function formatCountdown(isoLocal: string, now: Date = new Date()): {
  label: string;
  isOverdue: boolean;
  hoursRemaining: number;
} {
  const diffMs = parseLocalDateTime(isoLocal).getTime() - now.getTime();
  const hoursRemaining = diffMs / (1000 * 60 * 60);
  if (diffMs < 0) {
    const absHours = Math.abs(hoursRemaining);
    if (absHours < 24) return { label: `${Math.max(1, Math.round(absHours))}h overdue`, isOverdue: true, hoursRemaining };
    return { label: `${Math.floor(absHours / 24)}d overdue`, isOverdue: true, hoursRemaining };
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days >= 1) return { label: `${days}d ${hours}h`, isOverdue: false, hoursRemaining };
  if (hours >= 1) return { label: `${hours}h ${mins}m`, isOverdue: false, hoursRemaining };
  return { label: `${Math.max(1, mins)}m`, isOverdue: false, hoursRemaining };
}

export function getNextMajorMilestone(tasks: AcademicTask[], now: Date = new Date()): AcademicTask | null {
  const pending = tasks.filter((t) => !t.completed);
  const major = pending.filter((t) => t.type === 'exam' || t.type === 'project');
  const pool = major.length > 0 ? major : pending;
  if (pool.length === 0) return null;
  return [...pool].sort(
    (a, b) => parseLocalDateTime(a.dueDate).getTime() - parseLocalDateTime(b.dueDate).getTime()
  )[0];
}

export interface DashboardMetrics {
  dueThisWeek: number;
  upcomingExams: number;
  overdueCount: number;
  completionRate: number;
  completedCount: number;
  totalCount: number;
  activeCourses: number;
}

export function computeDashboardMetrics(
  tasks: AcademicTask[],
  courses: Course[],
  now: Date = new Date()
): DashboardMetrics {
  const weekAhead = now.getTime() + 7 * 24 * 60 * 60 * 1000;
  let dueThisWeek = 0;
  let upcomingExams = 0;
  let overdueCount = 0;
  let completedCount = 0;

  for (const t of tasks) {
    if (t.completed) {
      completedCount++;
      continue;
    }
    const dueMs = parseLocalDateTime(t.dueDate).getTime();
    if (dueMs < now.getTime()) {
      overdueCount++;
    } else if (dueMs <= weekAhead) {
      dueThisWeek++;
    }
    if (t.type === 'exam' && dueMs >= now.getTime()) {
      upcomingExams++;
    }
  }

  const totalCount = tasks.length;
  const completionRate = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  return {
    dueThisWeek,
    upcomingExams,
    overdueCount,
    completionRate,
    completedCount,
    totalCount,
    activeCourses: courses.length,
  };
}

export interface TaskFilterOptions {
  search: string;
  courseId: string;
  type: 'all' | TaskType;
  status: 'all' | 'pending' | 'completed' | 'overdue';
  sortBy: 'dueDate' | 'priority' | 'weight';
}

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 } as const;

export function filterAndSortTasks(
  tasks: AcademicTask[],
  courses: Course[],
  opts: TaskFilterOptions,
  now: Date = new Date()
): AcademicTask[] {
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const q = opts.search.trim().toLowerCase();

  return tasks
    .filter((t) => {
      if (opts.courseId !== 'all' && t.courseId !== opts.courseId) return false;
      if (opts.type !== 'all' && t.type !== opts.type) return false;
      if (opts.status === 'pending' && t.completed) return false;
      if (opts.status === 'completed' && !t.completed) return false;
      if (opts.status === 'overdue' && getTaskUrgency(t, now) !== 'overdue') return false;
      if (q) {
        const course = courseMap.get(t.courseId);
        const hay = `${t.title} ${t.notes ?? ''} ${course?.code ?? ''} ${course?.title ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (opts.sortBy === 'priority') {
        const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (pDiff !== 0) return pDiff;
      } else if (opts.sortBy === 'weight') {
        const wDiff = (b.weight ?? 0) - (a.weight ?? 0);
        if (wDiff !== 0) return wDiff;
      }
      return parseLocalDateTime(a.dueDate).getTime() - parseLocalDateTime(b.dueDate).getTime();
    });
}

export function getCoursesForWeekday(courses: Course[], weekday: Weekday): Course[] {
  return courses
    .filter((c) => c.meeting.days.includes(weekday))
    .sort((a, b) => a.meeting.startTime.localeCompare(b.meeting.startTime));
}

export function getNextClassDaySchedule(
  courses: Course[],
  now: Date = new Date()
): { label: string; courses: Course[] } | null {
  for (let offset = 1; offset <= 7; offset++) {
    const candidate = addDays(now, offset);
    const weekday = candidate.getDay() as Weekday;
    const list = getCoursesForWeekday(courses, weekday);
    if (list.length > 0) {
      const prefix = offset === 1 ? 'Tomorrow' : 'Next Class Day';
      return {
        label: `${prefix} · ${WEEKDAY_SHORT[weekday]}`,
        courses: list,
      };
    }
  }
  return null;
}

export function buildMonthGrid(year: number, monthIndex: number): Date[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = firstOfMonth.getDay(); // Sunday = 0
  const startDate = new Date(year, monthIndex, 1 - startOffset);
  const cells: Date[] = [];
  for (let i = 0; i < 42; i++) {
    cells.push(addDays(startDate, i));
  }
  return cells;
}

export function buildWeekDates(anchor: Date): Date[] {
  const start = addDays(anchor, -anchor.getDay());
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getAgendaForDate(
  date: Date,
  courses: Course[],
  tasks: AcademicTask[],
  googleEvents: GoogleCalendarEvent[]
): CalendarAgendaItem[] {
  const key = toDateKey(date);
  const weekday = date.getDay() as Weekday;
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const items: CalendarAgendaItem[] = [];

  for (const c of getCoursesForWeekday(courses, weekday)) {
    items.push({
      id: `class-${c.id}-${key}`,
      kind: 'class',
      title: `${c.code} · ${c.title}`,
      subtitle: c.meeting.location,
      dateKey: key,
      timeLabel: `${formatTime12h(c.meeting.startTime)} – ${formatTime12h(c.meeting.endTime)}`,
      sortTime: c.meeting.startTime,
      color: c.color,
      course: c,
    });
  }

  for (const t of tasks) {
    const due = parseLocalDateTime(t.dueDate);
    if (toDateKey(due) === key) {
      const course = courseMap.get(t.courseId);
      const hh = String(due.getHours()).padStart(2, '0');
      const mm = String(due.getMinutes()).padStart(2, '0');
      items.push({
        id: `task-${t.id}`,
        kind: 'task',
        title: t.title,
        subtitle: `${course?.code ?? 'Course'} · ${capitalize(t.type)}${t.weight ? ` · ${t.weight}%` : ''}`,
        dateKey: key,
        timeLabel: `Due ${formatTime12h(`${hh}:${mm}`)}`,
        sortTime: `${hh}:${mm}`,
        color: course?.color ?? 'blue',
        task: t,
        course,
      });
    }
  }

  for (const ev of googleEvents) {
    const evDate = ev.allDay ? ev.start.slice(0, 10) : toDateKey(new Date(ev.start));
    if (evDate === key) {
      const startDt = new Date(ev.start);
      const hh = ev.allDay ? '00' : String(startDt.getHours()).padStart(2, '0');
      const mm = ev.allDay ? '00' : String(startDt.getMinutes()).padStart(2, '0');
      items.push({
        id: `gcal-${ev.id}`,
        kind: 'google',
        title: ev.summary || 'Untitled Event',
        subtitle: ev.location ? `Google Calendar · ${ev.location}` : 'Google Calendar',
        dateKey: key,
        timeLabel: ev.allDay ? 'All day' : formatTime12h(`${hh}:${mm}`),
        sortTime: `${hh}:${mm}`,
        color: 'slate',
        googleEvent: ev,
      });
    }
  }

  return items.sort((a, b) => a.sortTime.localeCompare(b.sortTime));
}

export function evaluateDueAlerts(
  tasks: AcademicTask[],
  courses: Course[],
  prefs: NotificationPrefs,
  now: Date = new Date()
): PushAlert[] {
  if (!prefs.enabled) return [];
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const dismissed = new Set(prefs.dismissedAlertIds);
  const alerts: PushAlert[] = [];

  for (const task of tasks) {
    if (task.completed || !task.reminderEnabled) continue;
    if (prefs.examsAndProjectsOnly && task.type !== 'exam' && task.type !== 'project') continue;

    const diffHours = (parseLocalDateTime(task.dueDate).getTime() - now.getTime()) / (1000 * 60 * 60);
    if (diffHours > 0 && diffHours <= prefs.leadHours) {
      const alertId = `${task.id}::${prefs.leadHours}h`;
      if (dismissed.has(alertId)) continue;
      const course = courseMap.get(task.courseId);
      const cd = formatCountdown(task.dueDate, now);
      alerts.push({
        id: alertId,
        taskId: task.id,
        title: `${capitalize(task.type)} Reminder: ${task.title}`,
        subtitle: `${course?.code ?? 'Academic'} · Due in ${cd.label}`,
        type: task.type,
        dueLabel: formatDueShort(task.dueDate, now),
      });
    }
  }

  return alerts;
}

export function buildGoogleCalendarPayload(task: AcademicTask, course?: Course) {
  const start = parseLocalDateTime(task.dueDate);
  const durationMinutes = task.type === 'exam' ? 90 : 60;
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  return {
    summary: `[${course?.code ?? 'Flow'}] ${task.title}`,
    description: [
      `Type: ${capitalize(task.type)}`,
      course ? `Course: ${course.code} — ${course.title}` : '',
      task.weight ? `Grade Weight: ${task.weight}%` : '',
      task.notes ? `Notes: ${task.notes}` : '',
      'Synced from Flow Academic',
    ]
      .filter(Boolean)
      .join('\n'),
    location: course?.meeting.location || undefined,
    start: {
      dateTime: start.toISOString(),
      timeZone,
    },
    end: {
      dateTime: end.toISOString(),
      timeZone,
    },
    reminders: {
      useDefault: false,
      overrides:
        task.type === 'exam' || task.type === 'project'
          ? [
              { method: 'popup', minutes: 24 * 60 },
              { method: 'popup', minutes: 60 },
            ]
          : [{ method: 'popup', minutes: 120 }],
    },
  };
}

export function generateICSExport(tasks: AcademicTask[], courses: Course[]): string {
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const padIcs = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Flow Academic//Semester Schedule//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const t of tasks) {
    const start = parseLocalDateTime(t.dueDate);
    const end = new Date(start.getTime() + (t.type === 'exam' ? 90 : 60) * 60 * 1000);
    const course = courseMap.get(t.courseId);
    const summary = `[${course?.code ?? 'Academic'}] ${t.title}`.replace(/[,;]/g, ' ');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${t.id}@flow-academic`,
      `DTSTAMP:${padIcs(new Date())}`,
      `DTSTART:${padIcs(start)}`,
      `DTEND:${padIcs(end)}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${capitalize(t.type)}${t.notes ? ' - ' + t.notes.replace(/\n/g, ' ') : ''}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
