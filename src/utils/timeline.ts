import type { AcademicTask } from '../types/academic';
import { addDays, parseLocalDateTime, toDateKey } from './academic';

export interface TimelineDateGroup {
  dateKey: string;
  title: string;
  subtitle: string;
  tasks: AcademicTask[];
}

export interface TimelineSections {
  overdue: AcademicTask[];
  today: AcademicTask[];
  tomorrow: AcademicTask[];
  upcoming: TimelineDateGroup[];
  completed: AcademicTask[];
}

export const SCHEDULE_CATEGORY_STYLES: Record<string, string> = {
  Philosophy: 'bg-[#5B5D66]/85 text-white keep-white',
  Reading: 'bg-[#B93855] text-white keep-white',
  Focus: 'bg-[#C4821D] text-white keep-white',
  Routine: 'bg-[#5E5CE6] text-white keep-white',
  'Mind/Body': 'bg-[#1D9A8A] text-white keep-white',
  Work: 'bg-[#5FA8FF] text-slate-950',
  General: 'bg-[#34A853] text-white keep-white',
  Exam: 'bg-[#B93855] text-white keep-white',
  Project: 'bg-[#5FA8FF] text-slate-950',
  Lab: 'bg-[#1D9A8A] text-white keep-white',
};

export const SCHEDULE_CATEGORIES = [
  'Philosophy',
  'Reading',
  'Focus',
  'Routine',
  'Mind/Body',
  'Work',
  'General',
] as const;

export function createSuggestedScheduleTasks(now: Date = new Date()): AcademicTask[] {
  const todayKey = toDateKey(now);
  const tomorrowKey = toDateKey(addDays(now, 1));

  return [
    {
      id: 'sched-today-1',
      courseId: '',
      title: 'Morning journaling & reflection',
      type: 'assignment',
      categoryLabel: 'Philosophy',
      dueDate: `${todayKey}T09:00`,
      priority: 'medium',
      completed: false,
      reminderEnabled: false,
    },
    {
      id: 'sched-today-2',
      courseId: '',
      title: 'Read & study philosophy',
      type: 'assignment',
      categoryLabel: 'Reading',
      dueDate: `${todayKey}T11:30`,
      priority: 'medium',
      completed: false,
      reminderEnabled: false,
    },
    {
      id: 'sched-today-3',
      courseId: '',
      title: 'Review tasks & schedules',
      type: 'assignment',
      categoryLabel: 'Focus',
      dueDate: `${todayKey}T14:30`,
      priority: 'high',
      completed: false,
      reminderEnabled: false,
    },
    {
      id: 'sched-today-4',
      courseId: '',
      title: 'Day-end check-in',
      type: 'assignment',
      categoryLabel: 'Routine',
      dueDate: `${todayKey}T18:00`,
      priority: 'low',
      completed: false,
      reminderEnabled: false,
    },
    {
      id: 'sched-tomorrow-1',
      courseId: '',
      title: 'Guided mindfulness & meditation',
      type: 'assignment',
      categoryLabel: 'Mind/Body',
      dueDate: `${tomorrowKey}T08:30`,
      priority: 'medium',
      completed: false,
      reminderEnabled: false,
    },
    {
      id: 'sched-tomorrow-2',
      courseId: '',
      title: 'Project work & brainstorming',
      type: 'project',
      categoryLabel: 'Work',
      dueDate: `${tomorrowKey}T11:00`,
      priority: 'high',
      completed: false,
      reminderEnabled: false,
    },
    {
      id: 'sched-tomorrow-3',
      courseId: '',
      title: 'Weekly shopping run',
      type: 'assignment',
      categoryLabel: 'General',
      dueDate: `${tomorrowKey}T15:00`,
      priority: 'low',
      completed: false,
      reminderEnabled: false,
    },
  ];
}

function startOfDayMs(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0).getTime();
}

function sortAscByDue(a: AcademicTask, b: AcademicTask): number {
  return parseLocalDateTime(a.dueDate).getTime() - parseLocalDateTime(b.dueDate).getTime();
}

export function groupTasksByTimeline(
  tasks: AcademicTask[],
  now: Date = new Date()
): TimelineSections {
  const todayKey = toDateKey(now);
  const tomorrowDate = addDays(now, 1);
  const tomorrowKey = toDateKey(tomorrowDate);
  const todayStart = startOfDayMs(now);

  const overdue: AcademicTask[] = [];
  const today: AcademicTask[] = [];
  const tomorrow: AcademicTask[] = [];
  const upcomingMap = new Map<string, AcademicTask[]>();
  const completed: AcademicTask[] = [];

  for (const task of tasks) {
    if (task.completed) {
      completed.push(task);
      continue;
    }

    const due = parseLocalDateTime(task.dueDate);
    const dueKey = toDateKey(due);

    if (due.getTime() < todayStart) {
      overdue.push(task);
    } else if (dueKey === todayKey) {
      today.push(task);
    } else if (dueKey === tomorrowKey) {
      tomorrow.push(task);
    } else {
      const bucket = upcomingMap.get(dueKey) ?? [];
      bucket.push(task);
      upcomingMap.set(dueKey, bucket);
    }
  }

  overdue.sort(sortAscByDue);
  today.sort(sortAscByDue);
  tomorrow.sort(sortAscByDue);
  completed.sort(
    (a, b) => parseLocalDateTime(b.dueDate).getTime() - parseLocalDateTime(a.dueDate).getTime()
  );

  const upcoming: TimelineDateGroup[] = Array.from(upcomingMap.entries())
    .sort(([aKey], [bKey]) => aKey.localeCompare(bKey))
    .map(([dateKey, groupTasks]) => {
      groupTasks.sort(sortAscByDue);
      const [y, m, d] = dateKey.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      const daysAway = Math.round((startOfDayMs(dateObj) - todayStart) / (1000 * 60 * 60 * 24));
      const sameYear = dateObj.getFullYear() === now.getFullYear();
      const title = dateObj.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        ...(sameYear ? {} : { year: 'numeric' }),
      });
      const subtitle =
        daysAway <= 7
          ? `In ${daysAway} days`
          : daysAway < 30
          ? `In ${Math.round(daysAway / 7)} wk${Math.round(daysAway / 7) === 1 ? '' : 's'}`
          : dateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      return { dateKey, title, subtitle, tasks: groupTasks };
    });

  return { overdue, today, tomorrow, upcoming, completed };
}
