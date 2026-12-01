export type GroceryCategory =
  | 'produce'
  | 'protein'
  | 'dairy'
  | 'pantry'
  | 'snacks'
  | 'household'
  | 'other';

export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  category: GroceryCategory;
  bought: boolean;
  notes?: string;
  createdAt: string;
}

export type GymDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface GymExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  weight?: string;
  notes?: string;
}

export interface GymDayRoutine {
  day: GymDayKey;
  splitName: string;
  isRestDay: boolean;
  exercises: GymExercise[];
}

export interface GymWeeklyGoal {
  targetDaysPerWeek: number;
  targetCompletionPct: number;
}

export interface GymState {
  routines: Record<GymDayKey, GymDayRoutine>;
  weeklyGoal: GymWeeklyGoal;
  /** Map of ISO week key (e.g. "2026-W49") -> map of "${day}:${exerciseId}" -> true */
  completionsByWeek: Record<string, Record<string, boolean>>;
}

export interface LifestyleState {
  groceries: GroceryItem[];
  gym: GymState;
}
