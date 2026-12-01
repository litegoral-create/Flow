import type {
  GroceryCategory,
  GroceryItem,
  GymDayKey,
  GymDayRoutine,
  GymState,
  LifestyleState,
} from '../types/lifestyle';

export const GROCERY_CATEGORIES: Array<{ value: GroceryCategory; label: string }> = [
  { value: 'produce', label: 'Produce' },
  { value: 'protein', label: 'Protein' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'pantry', label: 'Pantry' },
  { value: 'snacks', label: 'Snacks' },
  { value: 'household', label: 'Household' },
  { value: 'other', label: 'Other' },
];

export const GROCERY_CATEGORY_LABEL: Record<GroceryCategory, string> = {
  produce: 'Produce',
  protein: 'Protein',
  dairy: 'Dairy',
  pantry: 'Pantry',
  snacks: 'Snacks',
  household: 'Household',
  other: 'Other',
};

export const GYM_DAYS: Array<{ key: GymDayKey; short: string; full: string }> = [
  { key: 'mon', short: 'Mon', full: 'Monday' },
  { key: 'tue', short: 'Tue', full: 'Tuesday' },
  { key: 'wed', short: 'Wed', full: 'Wednesday' },
  { key: 'thu', short: 'Thu', full: 'Thursday' },
  { key: 'fri', short: 'Fri', full: 'Friday' },
  { key: 'sat', short: 'Sat', full: 'Saturday' },
  { key: 'sun', short: 'Sun', full: 'Sunday' },
];

export function createEmptyGymState(): GymState {
  const routines = {} as Record<GymDayKey, GymDayRoutine>;
  for (const d of GYM_DAYS) {
    routines[d.key] = {
      day: d.key,
      splitName: '',
      isRestDay: false,
      exercises: [],
    };
  }
  return {
    routines,
    weeklyGoal: {
      targetDaysPerWeek: 4,
      targetCompletionPct: 80,
    },
    completionsByWeek: {},
  };
}

export function createEmptyLifestyleState(): LifestyleState {
  return {
    groceries: [],
    gym: createEmptyGymState(),
  };
}

export function getTodayGymDayKey(now = new Date()): GymDayKey {
  const map: GymDayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[now.getDay()];
}

/**
 * Returns ISO-8601 week key like "2026-W49" (Monday-based week).
 */
export function getIsoWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function makeExerciseCompletionKey(day: GymDayKey, exerciseId: string): string {
  return `${day}:${exerciseId}`;
}

export interface GymDayProgress {
  day: GymDayKey;
  splitName: string;
  isRestDay: boolean;
  totalExercises: number;
  completedExercises: number;
  status: 'rest' | 'empty' | 'done' | 'partial' | 'pending';
}

export interface GymWeekStats {
  weekKey: string;
  days: GymDayProgress[];
  totalExercises: number;
  completedExercises: number;
  completionPct: number;
  scheduledDays: number;
  completedDays: number;
  activeDays: number;
  targetDays: number;
  targetPct: number;
  daysGoalMet: boolean;
  pctGoalMet: boolean;
  goalReached: boolean;
  remainingDays: number;
  remainingExercisesForPct: number;
}

export function computeGymWeekStats(gym: GymState, weekKey: string): GymWeekStats {
  const weekMap = gym.completionsByWeek[weekKey] ?? {};
  const days: GymDayProgress[] = [];

  let totalExercises = 0;
  let completedExercises = 0;
  let scheduledDays = 0;
  let completedDays = 0;
  let activeDays = 0;

  for (const d of GYM_DAYS) {
    const routine = gym.routines[d.key];
    if (!routine || routine.isRestDay) {
      days.push({
        day: d.key,
        splitName: routine?.splitName || 'Rest Day',
        isRestDay: true,
        totalExercises: 0,
        completedExercises: 0,
        status: 'rest',
      });
      continue;
    }

    const total = routine.exercises.length;
    if (total === 0) {
      days.push({
        day: d.key,
        splitName: routine.splitName,
        isRestDay: false,
        totalExercises: 0,
        completedExercises: 0,
        status: 'empty',
      });
      continue;
    }

    scheduledDays += 1;
    let done = 0;
    for (const ex of routine.exercises) {
      if (weekMap[makeExerciseCompletionKey(d.key, ex.id)]) {
        done += 1;
      }
    }

    totalExercises += total;
    completedExercises += done;
    if (done > 0) activeDays += 1;
    if (done === total) completedDays += 1;

    days.push({
      day: d.key,
      splitName: routine.splitName,
      isRestDay: false,
      totalExercises: total,
      completedExercises: done,
      status: done === total ? 'done' : done > 0 ? 'partial' : 'pending',
    });
  }

  const completionPct =
    totalExercises > 0 ? Math.round((completedExercises / totalExercises) * 100) : 0;
  const targetDays = Math.max(1, Math.min(7, gym.weeklyGoal.targetDaysPerWeek || 4));
  const targetPct = Math.max(10, Math.min(100, gym.weeklyGoal.targetCompletionPct || 80));

  const daysGoalMet = completedDays >= targetDays;
  const pctGoalMet = totalExercises > 0 && completionPct >= targetPct;
  const goalReached = totalExercises > 0 && daysGoalMet && pctGoalMet;

  const remainingDays = Math.max(0, targetDays - completedDays);
  const neededForPct = Math.ceil((targetPct / 100) * totalExercises);
  const remainingExercisesForPct =
    totalExercises > 0 ? Math.max(0, neededForPct - completedExercises) : 0;

  return {
    weekKey,
    days,
    totalExercises,
    completedExercises,
    completionPct,
    scheduledDays,
    completedDays,
    activeDays,
    targetDays,
    targetPct,
    daysGoalMet,
    pctGoalMet,
    goalReached,
    remainingDays,
    remainingExercisesForPct,
  };
}

export function computeGymGoalStreak(gym: GymState, now = new Date()): number {
  let streak = 0;
  const cursor = new Date(now);
  const currentKey = getIsoWeekKey(cursor);
  const currentStats = computeGymWeekStats(gym, currentKey);

  if (currentStats.goalReached) {
    streak = 1;
    cursor.setDate(cursor.getDate() - 7);
  } else {
    cursor.setDate(cursor.getDate() - 7);
  }

  for (let i = 0; i < 52; i++) {
    const key = getIsoWeekKey(cursor);
    if (!gym.completionsByWeek[key]) break;
    const stats = computeGymWeekStats(gym, key);
    if (!stats.goalReached) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 7);
  }

  return streak;
}

export function computeGrocerySummary(items: GroceryItem[]) {
  const total = items.length;
  const bought = items.filter((i) => i.bought).length;
  const remaining = total - bought;
  const pct = total > 0 ? Math.round((bought / total) * 100) : 0;
  return { total, bought, remaining, pct };
}
