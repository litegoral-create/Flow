import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGrocerySummary,
  computeGymGoalStreak,
  computeGymWeekStats,
  createEmptyGymState,
  getIsoWeekKey,
  makeExerciseCompletionKey,
} from './lifestyle';

test('computeGrocerySummary accurately counts bought, remaining, and completion percentage', () => {
  const summary = computeGrocerySummary([
    { id: '1', name: 'Eggs', quantity: '12', category: 'protein', bought: true, createdAt: '2026-12-01' },
    { id: '2', name: 'Oats', quantity: '1 kg', category: 'pantry', bought: false, createdAt: '2026-12-01' },
    { id: '3', name: 'Milk', quantity: '2 L', category: 'dairy', bought: true, createdAt: '2026-12-01' },
    { id: '4', name: 'Bananas', quantity: '6', category: 'produce', bought: false, createdAt: '2026-12-01' },
  ]);
  assert.equal(summary.total, 4);
  assert.equal(summary.bought, 2);
  assert.equal(summary.remaining, 2);
  assert.equal(summary.pct, 50);
});

test('computeGymWeekStats evaluates exercises done, days completed, and Weekly Goal Gate', () => {
  const gym = createEmptyGymState();
  gym.weeklyGoal = { targetDaysPerWeek: 2, targetCompletionPct: 75 };
  gym.routines.mon = {
    day: 'mon',
    splitName: 'Push Day',
    isRestDay: false,
    exercises: [
      { id: 'e1', name: 'Bench Press', sets: 4, reps: '8' },
      { id: 'e2', name: 'Overhead Press', sets: 3, reps: '10' },
    ],
  };
  gym.routines.wed = {
    day: 'wed',
    splitName: 'Pull Day',
    isRestDay: false,
    exercises: [
      { id: 'e3', name: 'Pull Ups', sets: 4, reps: '8' },
      { id: 'e4', name: 'Barbell Row', sets: 4, reps: '10' },
    ],
  };
  gym.routines.sun.isRestDay = true;

  const weekKey = '2026-W49';
  gym.completionsByWeek[weekKey] = {
    [makeExerciseCompletionKey('mon', 'e1')]: true,
    [makeExerciseCompletionKey('mon', 'e2')]: true,
    [makeExerciseCompletionKey('wed', 'e3')]: true,
  };

  // 3/4 exercises (75%) meets pct goal, but only 1/2 full workout days -> Goal Gate not yet reached
  const partial = computeGymWeekStats(gym, weekKey);
  assert.equal(partial.completedExercises, 3);
  assert.equal(partial.totalExercises, 4);
  assert.equal(partial.completionPct, 75);
  assert.equal(partial.completedDays, 1);
  assert.equal(partial.pctGoalMet, true);
  assert.equal(partial.daysGoalMet, false);
  assert.equal(partial.goalReached, false);
  assert.equal(partial.remainingDays, 1);

  // Completing the last exercise completes day 2 -> Goal Gate reached!
  gym.completionsByWeek[weekKey][makeExerciseCompletionKey('wed', 'e4')] = true;
  const reached = computeGymWeekStats(gym, weekKey);
  assert.equal(reached.completedDays, 2);
  assert.equal(reached.completionPct, 100);
  assert.equal(reached.goalReached, true);
  assert.equal(reached.remainingDays, 0);
});

test('computeGymGoalStreak counts consecutive weeks where the goal gate was reached', () => {
  const gym = createEmptyGymState();
  gym.weeklyGoal = { targetDaysPerWeek: 1, targetCompletionPct: 100 };
  gym.routines.mon.exercises = [{ id: 'e1', name: 'Squats', sets: 4, reps: '8' }];

  const now = new Date('2026-12-01T12:00:00Z');
  const prev = new Date('2026-11-24T12:00:00Z');
  const k1 = getIsoWeekKey(now);
  const k0 = getIsoWeekKey(prev);
  gym.completionsByWeek[k1] = { [makeExerciseCompletionKey('mon', 'e1')]: true };
  gym.completionsByWeek[k0] = { [makeExerciseCompletionKey('mon', 'e1')]: true };

  assert.equal(computeGymGoalStreak(gym, now), 2);
});
