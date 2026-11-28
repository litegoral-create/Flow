import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleCalendarPayload,
  buildMonthGrid,
  computeDashboardMetrics,
  evaluateDueAlerts,
  filterAndSortTasks,
  formatCountdown,
  generateICSExport,
  getAgendaForDate,
  getNextClassDaySchedule,
  getNextMajorMilestone,
  getTaskUrgency,
  toDateKey,
} from './academic';
import type { AcademicTask, Course, GoogleCalendarEvent, NotificationPrefs } from '../types/academic';

const COURSES: Course[] = [
  {
    id: 'c1',
    code: 'CS 320',
    title: 'Algorithms',
    instructor: 'Dr. Lin',
    credits: 4,
    color: 'blue',
    meeting: { days: [1, 3, 5], startTime: '10:00', endTime: '11:15', location: 'Gates 204' },
  },
  {
    id: 'c2',
    code: 'MATH 240',
    title: 'Linear Algebra',
    instructor: 'Prof. Patel',
    credits: 3,
    color: 'emerald',
    meeting: { days: [2, 4], startTime: '13:30', endTime: '14:45', location: 'Euler 110' },
  },
];

const NOW = new Date(2026, 10, 28, 10, 0, 0); // Sat Nov 28, 2026 10:00

const TASKS: AcademicTask[] = [
  {
    id: 't1',
    courseId: 'c1',
    title: 'Midterm Exam',
    type: 'exam',
    dueDate: '2026-11-29T10:00', // 24h away
    priority: 'high',
    weight: 25,
    completed: false,
    reminderEnabled: true,
  },
  {
    id: 't2',
    courseId: 'c2',
    title: 'Problem Set 6',
    type: 'assignment',
    dueDate: '2026-11-27T17:00', // overdue
    priority: 'medium',
    weight: 5,
    completed: false,
    reminderEnabled: true,
  },
  {
    id: 't3',
    courseId: 'c1',
    title: 'Capstone Graph Engine',
    type: 'project',
    dueDate: '2026-12-03T23:59', // 5d away
    priority: 'high',
    weight: 30,
    completed: false,
    reminderEnabled: true,
  },
  {
    id: 't4',
    courseId: 'c2',
    title: 'Matrix Lab 3',
    type: 'lab',
    dueDate: '2026-11-26T15:00',
    priority: 'low',
    weight: 10,
    completed: true,
    reminderEnabled: false,
  },
];

test('computeDashboardMetrics accurately computes weekly, exams, overdue, and completion rate', () => {
  const m = computeDashboardMetrics(TASKS, COURSES, NOW);
  assert.equal(m.dueThisWeek, 2);
  assert.equal(m.upcomingExams, 1);
  assert.equal(m.overdueCount, 1);
  assert.equal(m.completedCount, 1);
  assert.equal(m.totalCount, 4);
  assert.equal(m.completionRate, 25);
  assert.equal(m.activeCourses, 2);
});

test('getTaskUrgency and formatCountdown classify overdue, urgent, and completed items', () => {
  assert.equal(getTaskUrgency(TASKS[0], NOW), 'urgent');
  assert.equal(getTaskUrgency(TASKS[1], NOW), 'overdue');
  assert.equal(getTaskUrgency(TASKS[2], NOW), 'upcoming');
  assert.equal(getTaskUrgency(TASKS[3], NOW), 'completed');

  const cd = formatCountdown('2026-11-29T10:00', NOW);
  assert.equal(cd.isOverdue, false);
  assert.equal(cd.label, '1d 0h');
});

test('getNextMajorMilestone prioritizes earliest pending exam or project', () => {
  const next = getNextMajorMilestone(TASKS, NOW);
  assert.equal(next?.id, 't1');
});

test('filterAndSortTasks filters by search, type, status and sorts by weight', () => {
  const res = filterAndSortTasks(
    TASKS,
    COURSES,
    { search: 'cs 320', courseId: 'all', type: 'all', status: 'pending', sortBy: 'weight' },
    NOW
  );
  assert.deepEqual(
    res.map((r) => r.id),
    ['t3', 't1']
  );
});

test('evaluateDueAlerts triggers only for eligible items within lead window and skips dismissed', () => {
  const prefs: NotificationPrefs = {
    enabled: true,
    examsAndProjectsOnly: true,
    leadHours: 48,
    dismissedAlertIds: [],
  };
  const alerts = evaluateDueAlerts(TASKS, COURSES, prefs, NOW);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].taskId, 't1');

  const dismissedAlerts = evaluateDueAlerts(
    TASKS,
    COURSES,
    { ...prefs, dismissedAlertIds: [alerts[0].id] },
    NOW
  );
  assert.equal(dismissedAlerts.length, 0);
});

test('getAgendaForDate merges recurring lectures, tasks, and Google Calendar events', () => {
  const monday = new Date(2026, 10, 30); // Mon Nov 30, 2026
  const gcal: GoogleCalendarEvent[] = [
    {
      id: 'g1',
      summary: 'Study Group',
      start: '2026-11-30T15:00:00',
      end: '2026-11-30T16:00:00',
      allDay: false,
    },
  ];
  const agenda = getAgendaForDate(monday, COURSES, TASKS, gcal);
  assert.equal(agenda.length, 2);
  assert.equal(agenda[0].kind, 'class');
  assert.equal(agenda[1].kind, 'google');
});

test('buildMonthGrid always produces 42 cells starting on Sunday', () => {
  const grid = buildMonthGrid(2026, 10);
  assert.equal(grid.length, 42);
  assert.equal(grid[0].getDay(), 0);
  assert.equal(toDateKey(new Date(2026, 10, 28)), '2026-11-28');
});

test('buildGoogleCalendarPayload and generateICSExport format valid event structures', () => {
  const payload = buildGoogleCalendarPayload(TASKS[0], COURSES[0]);
  assert.equal(payload.summary, '[CS 320] Midterm Exam');
  assert.equal(payload.reminders.overrides.length, 2);

  const ics = generateICSExport([TASKS[0]], COURSES);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('SUMMARY:[CS 320] Midterm Exam'));
  assert.ok(ics.includes('END:VCALENDAR'));
});

test('getNextClassDaySchedule finds Monday lectures when evaluated on Saturday', () => {
  const next = getNextClassDaySchedule(COURSES, NOW);
  assert.ok(next);
  assert.equal(next.label, 'Next Class Day · Mon');
  assert.equal(next.courses.length, 1);
  assert.equal(next.courses[0].code, 'CS 320');
});
