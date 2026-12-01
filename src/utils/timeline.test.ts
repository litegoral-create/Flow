import test from 'node:test';
import assert from 'node:assert/strict';
import type { AcademicTask } from '../types/academic';
import { createSuggestedScheduleTasks, groupTasksByTimeline } from './timeline';

function makeTask(id: string, dueDate: string, completed = false): AcademicTask {
  return {
    id,
    courseId: 'c1',
    title: id,
    type: 'assignment',
    dueDate,
    priority: 'medium',
    completed,
    reminderEnabled: true,
  };
}

test('groupTasksByTimeline places overdue, today, tomorrow, and upcoming in chronological order', () => {
  const now = new Date(2026, 11, 1, 11, 0, 0); // Dec 1, 2026 11:00
  const tasks: AcademicTask[] = [
    makeTask('far-future', '2026-12-10T18:00'),
    makeTask('tomorrow-late', '2026-12-02T20:00'),
    makeTask('today-late', '2026-12-01T19:00'),
    makeTask('overdue-item', '2026-11-30T23:59'),
    makeTask('near-future', '2026-12-04T09:00'),
    makeTask('today-early', '2026-12-01T09:30'),
    makeTask('tomorrow-early', '2026-12-02T08:00'),
    makeTask('done-item', '2026-12-01T14:00', true),
  ];

  const grouped = groupTasksByTimeline(tasks, now);

  assert.deepEqual(
    grouped.overdue.map((t) => t.id),
    ['overdue-item']
  );
  assert.deepEqual(
    grouped.today.map((t) => t.id),
    ['today-early', 'today-late']
  );
  assert.deepEqual(
    grouped.tomorrow.map((t) => t.id),
    ['tomorrow-early', 'tomorrow-late']
  );
  assert.deepEqual(
    grouped.upcoming.map((g) => g.dateKey),
    ['2026-12-04', '2026-12-10']
  );
  assert.deepEqual(
    grouped.completed.map((t) => t.id),
    ['done-item']
  );
});

test('createSuggestedScheduleTasks seeds Today and Tomorrow tasks in chronological order with categories', () => {
  const now = new Date(2026, 11, 2, 8, 0, 0); // Dec 2, 2026 08:00
  const seeded = createSuggestedScheduleTasks(now);
  const grouped = groupTasksByTimeline(seeded, now);

  assert.equal(grouped.today.length, 4);
  assert.equal(grouped.tomorrow.length, 3);
  assert.equal(grouped.today[0].categoryLabel, 'Philosophy');
  assert.equal(grouped.tomorrow[0].categoryLabel, 'Mind/Body');
});

test('groupTasksByTimeline includes all future dates across the entire year and next year chronologically', () => {
  const now = new Date(2026, 11, 2, 8, 0, 0);
  const tasks: AcademicTask[] = [
    makeTask('next-year', '2027-06-15T10:00'),
    makeTask('later-month', '2026-12-28T14:00'),
    makeTask('next-week', '2026-12-09T09:00'),
  ];
  const grouped = groupTasksByTimeline(tasks, now);
  assert.deepEqual(
    grouped.upcoming.map((g) => g.dateKey),
    ['2026-12-09', '2026-12-28', '2027-06-15']
  );
  assert.ok(grouped.upcoming[2].title.includes('2027'));
});
