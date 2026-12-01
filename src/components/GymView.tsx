import { useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Dumbbell,
  Flame,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type { GymDayKey, GymExercise, GymState } from '../types/lifestyle';
import {
  computeGymGoalStreak,
  computeGymWeekStats,
  getIsoWeekKey,
  getTodayGymDayKey,
  GYM_DAYS,
  makeExerciseCompletionKey,
} from '../utils/lifestyle';

interface GymViewProps {
  gym: GymState;
  onChangeGym: (updater: (prev: GymState) => GymState) => void;
  onShowFeedback: (message: string) => void;
}

export function GymView({ gym, onChangeGym, onShowFeedback }: GymViewProps) {
  const now = new Date();
  const weekKey = getIsoWeekKey(now);
  const todayKey = getTodayGymDayKey(now);

  const [selectedDay, setSelectedDay] = useState<GymDayKey>(todayKey);
  const [goalEditorOpen, setGoalEditorOpen] = useState(false);

  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('10');
  const [exWeight, setExWeight] = useState('');

  const [editingExId, setEditingExId] = useState<string | null>(null);
  const [editExName, setEditExName] = useState('');
  const [editExSets, setEditExSets] = useState('3');
  const [editExReps, setEditExReps] = useState('10');
  const [editExWeight, setEditExWeight] = useState('');

  const stats = useMemo(() => computeGymWeekStats(gym, weekKey), [gym, weekKey]);
  const streak = useMemo(() => computeGymGoalStreak(gym, now), [gym, weekKey]);

  const currentRoutine = gym.routines[selectedDay];
  const weekCompletions = gym.completionsByWeek[weekKey] ?? {};
  const selectedDayMeta = GYM_DAYS.find((d) => d.key === selectedDay)!;
  const selectedDayStats = stats.days.find((d) => d.day === selectedDay)!;

  const updateDayRoutine = (
    day: GymDayKey,
    patch: Partial<GymState['routines'][GymDayKey]>
  ) => {
    onChangeGym((prev) => ({
      ...prev,
      routines: {
        ...prev.routines,
        [day]: { ...prev.routines[day], ...patch },
      },
    }));
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = exName.trim();
    if (!cleanName) return;
    const parsedSets = Math.max(1, Math.min(20, Number(exSets) || 3));
    const newEx: GymExercise = {
      id: `ex-${Date.now()}`,
      name: cleanName,
      sets: parsedSets,
      reps: exReps.trim() || '10',
      weight: exWeight.trim() || undefined,
    };
    updateDayRoutine(selectedDay, {
      isRestDay: false,
      exercises: [...currentRoutine.exercises, newEx],
    });
    setExName('');
    setExWeight('');
    onShowFeedback(`Added "${cleanName}" to ${selectedDayMeta.full}.`);
  };

  const handleToggleExercise = (day: GymDayKey, exerciseId: string) => {
    const compKey = makeExerciseCompletionKey(day, exerciseId);
    onChangeGym((prev) => {
      const currentWeek = { ...(prev.completionsByWeek[weekKey] ?? {}) };
      if (currentWeek[compKey]) {
        delete currentWeek[compKey];
      } else {
        currentWeek[compKey] = true;
      }
      return {
        ...prev,
        completionsByWeek: {
          ...prev.completionsByWeek,
          [weekKey]: currentWeek,
        },
      };
    });
  };

  const handleCompleteAllForDay = () => {
    if (currentRoutine.exercises.length === 0) return;
    onChangeGym((prev) => {
      const currentWeek = { ...(prev.completionsByWeek[weekKey] ?? {}) };
      for (const ex of currentRoutine.exercises) {
        currentWeek[makeExerciseCompletionKey(selectedDay, ex.id)] = true;
      }
      return {
        ...prev,
        completionsByWeek: {
          ...prev.completionsByWeek,
          [weekKey]: currentWeek,
        },
      };
    });
    onShowFeedback(`Completed all exercises for ${selectedDayMeta.full}!`);
  };

  const handleResetDay = () => {
    onChangeGym((prev) => {
      const currentWeek = { ...(prev.completionsByWeek[weekKey] ?? {}) };
      for (const ex of currentRoutine.exercises) {
        delete currentWeek[makeExerciseCompletionKey(selectedDay, ex.id)];
      }
      return {
        ...prev,
        completionsByWeek: {
          ...prev.completionsByWeek,
          [weekKey]: currentWeek,
        },
      };
    });
  };

  const handleResetWeek = () => {
    onChangeGym((prev) => {
      const nextMap = { ...prev.completionsByWeek };
      delete nextMap[weekKey];
      return { ...prev, completionsByWeek: nextMap };
    });
    onShowFeedback('Cleared this week’s workout checkmarks.');
  };

  const handleDeleteExercise = (exerciseId: string) => {
    updateDayRoutine(selectedDay, {
      exercises: currentRoutine.exercises.filter((ex) => ex.id !== exerciseId),
    });
    onChangeGym((prev) => {
      const currentWeek = { ...(prev.completionsByWeek[weekKey] ?? {}) };
      delete currentWeek[makeExerciseCompletionKey(selectedDay, exerciseId)];
      return {
        ...prev,
        completionsByWeek: { ...prev.completionsByWeek, [weekKey]: currentWeek },
      };
    });
  };

  const startEditExercise = (ex: GymExercise) => {
    setEditingExId(ex.id);
    setEditExName(ex.name);
    setEditExSets(String(ex.sets));
    setEditExReps(ex.reps);
    setEditExWeight(ex.weight ?? '');
  };

  const saveEditExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExId || !editExName.trim()) return;
    updateDayRoutine(selectedDay, {
      exercises: currentRoutine.exercises.map((ex) =>
        ex.id === editingExId
          ? {
              ...ex,
              name: editExName.trim(),
              sets: Math.max(1, Math.min(20, Number(editExSets) || 3)),
              reps: editExReps.trim() || '10',
              weight: editExWeight.trim() || undefined,
            }
          : ex
      ),
    });
    setEditingExId(null);
  };

  const daysProgressPct = Math.min(100, Math.round((stats.completedDays / stats.targetDays) * 100));

  return (
    <div className="space-y-5 text-white">
      {/* Weekly Goal Gate & Progress Tracker */}
      <section
        aria-label="Weekly gym goal gate and progress"
        className={`obsidian-card p-4 sm:p-5 space-y-4 ${
          stats.goalReached ? 'ring-1 ring-[#34A853]/50' : ''
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {stats.goalReached ? (
                <Award className="w-5 h-5 text-[#4ADE80] shrink-0" />
              ) : (
                <Target className="w-5 h-5 text-[#F26C4F] shrink-0" />
              )}
              <h2 className="text-base sm:text-lg font-semibold text-white">
                {stats.totalExercises === 0
                  ? 'Weekly Gym Goal Gate'
                  : stats.goalReached
                  ? 'Weekly Goal Reached!'
                  : 'Weekly Goal In Progress'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-white/60">
              {stats.totalExercises === 0
                ? 'Name each day’s routine below and add exercises to track your weekly progress.'
                : stats.goalReached
                ? `You completed ${stats.completedDays} workout day${stats.completedDays === 1 ? '' : 's'} and ${stats.completionPct}% of this week’s exercises (${weekKey}).`
                : [
                    stats.remainingDays > 0
                      ? `${stats.remainingDays} more workout day${stats.remainingDays === 1 ? '' : 's'}`
                      : null,
                    stats.remainingExercisesForPct > 0
                      ? `${stats.remainingExercisesForPct} more exercise${stats.remainingExercisesForPct === 1 ? '' : 's'} to hit ${stats.targetPct}%`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' and ') + ' needed to pass this week’s goal gate.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setGoalEditorOpen((v) => !v)}
              className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-white/85 bg-white/[0.08] rounded-xl hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {goalEditorOpen ? 'Done' : 'Edit Goal'}
            </button>
            {stats.completedExercises > 0 && (
              <button
                type="button"
                onClick={handleResetWeek}
                className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-white/75 bg-white/[0.08] rounded-xl hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Week
              </button>
            )}
          </div>
        </div>

        {/* Inline Goal Gate Configuration */}
        {goalEditorOpen && (
          <div className="p-3.5 bg-[#121317] border border-white/10 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="gym-target-days" className="block text-xs font-medium text-white/70 mb-1">
                Target Workout Days / Week
              </label>
              <select
                id="gym-target-days"
                value={gym.weeklyGoal.targetDaysPerWeek}
                onChange={(e) =>
                  onChangeGym((prev) => ({
                    ...prev,
                    weeklyGoal: { ...prev.weeklyGoal, targetDaysPerWeek: Number(e.target.value) },
                  }))
                }
                className="w-full h-10 px-3 text-sm font-mono text-white bg-[#1B1D23] border border-white/10 rounded-xl [color-scheme:dark]"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'day' : 'days'} / week
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="gym-target-pct" className="block text-xs font-medium text-white/70 mb-1">
                Minimum Weekly Routine Completion
              </label>
              <select
                id="gym-target-pct"
                value={gym.weeklyGoal.targetCompletionPct}
                onChange={(e) =>
                  onChangeGym((prev) => ({
                    ...prev,
                    weeklyGoal: {
                      ...prev.weeklyGoal,
                      targetCompletionPct: Number(e.target.value),
                    },
                  }))
                }
                className="w-full h-10 px-3 text-sm font-mono text-white bg-[#1B1D23] border border-white/10 rounded-xl [color-scheme:dark]"
              >
                {[50, 60, 70, 75, 80, 90, 100].map((pct) => (
                  <option key={pct} value={pct}>
                    {pct}% of scheduled exercises
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* 3 Weekly KPI Metrics + Progress Bars */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="bg-white/[0.04] border border-white/[0.07] rounded-xl p-3">
            <div className="text-[11px] text-white/55">Exercises Done</div>
            <div className="mt-1 flex items-baseline justify-between gap-1">
              <span className="text-lg sm:text-xl font-mono font-semibold tabular-nums text-white">
                {stats.completedExercises}/{stats.totalExercises}
              </span>
              <span className="text-xs font-mono tabular-nums text-white/55">
                {stats.completionPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  stats.pctGoalMet ? 'bg-[#34A853]' : 'bg-[#F26C4F]'
                }`}
                style={{ width: `${stats.completionPct}%` }}
              />
            </div>
          </div>

          <div className="bg-white/[0.04] border border-white/[0.07] rounded-xl p-3">
            <div className="text-[11px] text-white/55">Days Completed</div>
            <div className="mt-1 flex items-baseline justify-between gap-1">
              <span className="text-lg sm:text-xl font-mono font-semibold tabular-nums text-white">
                {stats.completedDays}/{stats.targetDays}
              </span>
              <span className="text-[11px] text-white/45 hidden sm:inline">goal</span>
            </div>
            <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  stats.daysGoalMet ? 'bg-[#34A853]' : 'bg-[#F26C4F]'
                }`}
                style={{ width: `${daysProgressPct}%` }}
              />
            </div>
          </div>

          <div className="bg-white/[0.04] border border-white/[0.07] rounded-xl p-3">
            <div className="text-[11px] text-white/55">Goal Streak</div>
            <div className="mt-1 flex items-center gap-1.5">
              <Flame
                className={`w-4 h-4 shrink-0 ${
                  streak > 0 ? 'text-[#F26C4F]' : 'text-white/30'
                }`}
              />
              <span className="text-lg sm:text-xl font-mono font-semibold tabular-nums text-white">
                {streak} wk
              </span>
            </div>
            <div className="mt-2 text-[11px] font-mono tabular-nums text-white/45 truncate">
              {weekKey}
            </div>
          </div>
        </div>
      </section>

      {/* Mon–Sun Interactive Weekly Split Strip */}
      <section aria-label="Weekly workout schedule" className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {GYM_DAYS.map((dayObj) => {
          const dayStat = stats.days.find((d) => d.day === dayObj.key)!;
          const isSelected = selectedDay === dayObj.key;
          const isToday = todayKey === dayObj.key;

          return (
            <button
              key={dayObj.key}
              type="button"
              onClick={() => {
                setSelectedDay(dayObj.key);
                setEditingExId(null);
              }}
              className={`p-2 sm:p-3 rounded-2xl border text-left transition-all flex flex-col justify-between min-h-[76px] sm:min-h-[86px] ${
                isSelected
                  ? 'bg-[#F26C4F] text-white border-[#F26C4F] shadow-lg'
                  : dayStat.status === 'done'
                  ? 'bg-[#2E9D5B]/20 border-[#34A853]/40 text-white hover:bg-[#2E9D5B]/30'
                  : 'bg-[#18191E] border-white/[0.08] text-white/85 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-xs font-semibold ${
                    isSelected ? 'text-white' : isToday ? 'text-[#F26C4F]' : 'text-white'
                  }`}
                >
                  {dayObj.short}
                </span>
                {dayStat.status === 'done' && (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-white' : 'text-[#4ADE80]'
                    }`}
                  />
                )}
              </div>

              <div className="mt-1 space-y-0.5 min-w-0">
                <div
                  className={`text-[10px] sm:text-xs truncate ${
                    isSelected ? 'text-white/95' : 'text-white/65'
                  }`}
                >
                  {dayStat.isRestDay ? 'Rest' : dayStat.splitName || '—'}
                </div>
                <div
                  className={`text-[10px] font-mono tabular-nums ${
                    isSelected ? 'text-white/80' : 'text-white/45'
                  }`}
                >
                  {dayStat.isRestDay
                    ? 'Off'
                    : dayStat.totalExercises > 0
                    ? `${dayStat.completedExercises}/${dayStat.totalExercises}`
                    : '0 ex'}
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Selected Day Routine & Exercise List */}
      <section className="obsidian-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-[#F26C4F]" />
              <h3 className="text-base font-semibold text-white">
                {selectedDayMeta.full}
                {selectedDay === todayKey ? ' (Today)' : ''}
              </h3>
              {selectedDayStats.totalExercises > 0 && !currentRoutine.isRestDay && (
                <span className="text-xs font-mono tabular-nums text-white/55">
                  {selectedDayStats.completedExercises}/{selectedDayStats.totalExercises} done
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={currentRoutine.isRestDay}
                  onChange={(e) =>
                    updateDayRoutine(selectedDay, { isRestDay: e.target.checked })
                  }
                  className="w-4 h-4 rounded accent-[#F26C4F]"
                />
                Rest Day
              </label>

              {!currentRoutine.isRestDay && currentRoutine.exercises.length > 0 && (
                <>
                  {selectedDayStats.status !== 'done' ? (
                    <button
                      type="button"
                      onClick={handleCompleteAllForDay}
                      className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-white bg-[#2E9D5B] hover:bg-[#27894E] rounded-xl transition-colors whitespace-nowrap"
                    >
                      Complete Day
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResetDay}
                      className="min-h-[34px] px-2.5 py-1 text-xs font-medium text-white/80 bg-white/10 hover:bg-white/15 rounded-xl transition-colors whitespace-nowrap"
                    >
                      Uncheck Day
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="gym-split-name" className="block text-xs font-medium text-white/60 mb-1">
              Day Exercise Set / Split Name
            </label>
            <input
              id="gym-split-name"
              type="text"
              value={currentRoutine.splitName}
              onChange={(e) => updateDayRoutine(selectedDay, { splitName: e.target.value })}
              placeholder={
                currentRoutine.isRestDay
                  ? 'e.g., Active Recovery / Stretching'
                  : 'e.g., Push Day, Back & Biceps, Leg Day, Full Body'
              }
              className="w-full h-10 px-3.5 text-sm text-white placeholder:text-white/35 bg-[#121317] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
            />
          </div>
        </div>

        {/* Add Exercise Form */}
        {!currentRoutine.isRestDay && (
          <form
            onSubmit={handleAddExercise}
            className="p-4 sm:px-5 bg-white/[0.02] border-b border-white/[0.07] grid grid-cols-2 sm:grid-cols-12 gap-2"
          >
            <input
              type="text"
              value={exName}
              onChange={(e) => setExName(e.target.value)}
              placeholder="Exercise name (e.g., Bench Press)"
              aria-label="Exercise name"
              className="col-span-2 sm:col-span-5 h-10 px-3 text-sm text-white placeholder:text-white/35 bg-[#121317] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
            />
            <input
              type="number"
              min={1}
              max={20}
              value={exSets}
              onChange={(e) => setExSets(e.target.value)}
              placeholder="Sets"
              aria-label="Sets"
              className="col-span-1 sm:col-span-2 h-10 px-2.5 text-sm font-mono tabular-nums text-white bg-[#121317] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
            />
            <input
              type="text"
              value={exReps}
              onChange={(e) => setExReps(e.target.value)}
              placeholder="Reps (10)"
              aria-label="Reps"
              className="col-span-1 sm:col-span-2 h-10 px-2.5 text-sm font-mono tabular-nums text-white bg-[#121317] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
            />
            <input
              type="text"
              value={exWeight}
              onChange={(e) => setExWeight(e.target.value)}
              placeholder="Weight (opt)"
              aria-label="Weight optional"
              className="col-span-1 sm:col-span-2 h-10 px-2.5 text-sm text-white placeholder:text-white/35 bg-[#121317] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
            />
            <button
              type="submit"
              className="col-span-1 sm:col-span-1 h-10 px-3 inline-flex items-center justify-center gap-1 text-sm font-semibold text-white bg-[#F26C4F] hover:bg-[#E25B3E] rounded-xl transition-colors"
              aria-label="Add exercise"
            >
              <Plus className="w-4 h-4" />
              <span className="sm:hidden">Add</span>
            </button>
          </form>
        )}

        {/* Exercise Checklist */}
        {currentRoutine.isRestDay ? (
          <div className="px-5 py-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-white">
              {selectedDayMeta.full} is marked as a Rest Day
            </p>
            <p className="text-xs text-white/50">
              Rest days do not count against your weekly exercise target. Uncheck Rest Day anytime to add exercises.
            </p>
          </div>
        ) : currentRoutine.exercises.length === 0 ? (
          <div className="px-5 py-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-white">
              No exercises added for {selectedDayMeta.full} yet
            </p>
            <p className="text-xs text-white/50">
              Add your exercises above with sets, reps, and optional weight.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {currentRoutine.exercises.map((ex) => {
              const checked = Boolean(
                weekCompletions[makeExerciseCompletionKey(selectedDay, ex.id)]
              );

              if (editingExId === ex.id) {
                return (
                  <li key={ex.id} className="px-4 py-3 bg-white/[0.03]">
                    <form onSubmit={saveEditExercise} className="grid grid-cols-2 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={editExName}
                        onChange={(e) => setEditExName(e.target.value)}
                        className="col-span-2 sm:col-span-5 h-9 px-2.5 text-sm text-white bg-[#121317] border border-white/15 rounded-lg"
                        autoFocus
                      />
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={editExSets}
                        onChange={(e) => setEditExSets(e.target.value)}
                        className="col-span-1 sm:col-span-2 h-9 px-2 text-sm font-mono text-white bg-[#121317] border border-white/15 rounded-lg"
                      />
                      <input
                        type="text"
                        value={editExReps}
                        onChange={(e) => setEditExReps(e.target.value)}
                        className="col-span-1 sm:col-span-2 h-9 px-2 text-sm font-mono text-white bg-[#121317] border border-white/15 rounded-lg"
                      />
                      <input
                        type="text"
                        value={editExWeight}
                        onChange={(e) => setEditExWeight(e.target.value)}
                        placeholder="Weight"
                        className="col-span-1 sm:col-span-1 h-9 px-2 text-xs text-white bg-[#121317] border border-white/15 rounded-lg"
                      />
                      <div className="col-span-1 sm:col-span-2 flex items-center justify-end gap-1">
                        <button
                          type="submit"
                          className="h-9 px-3 text-xs font-semibold text-white bg-[#F26C4F] rounded-lg"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingExId(null)}
                          aria-label="Cancel exercise edit"
                          className="h-9 w-9 flex items-center justify-center rounded-lg text-white/60 hover:bg-white/10"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </form>
                  </li>
                );
              }

              return (
                <li
                  key={ex.id}
                  className={`px-4 sm:px-5 py-3 flex items-center justify-between gap-3 transition-colors ${
                    checked ? 'bg-[#34A853]/10' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleExercise(selectedDay, ex.id)}
                      aria-label={checked ? `Uncheck ${ex.name}` : `Complete ${ex.name}`}
                      className="min-h-[42px] min-w-[42px] -ml-2 flex items-center justify-center shrink-0 group"
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                          checked
                            ? 'bg-[#34A853] text-white'
                            : 'border-2 border-white/30 group-hover:border-[#34A853]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </span>
                    </button>

                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium truncate ${
                          checked ? 'text-white/45 line-through' : 'text-white'
                        }`}
                      >
                        {ex.name}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-white/55">
                        {ex.sets} sets × {ex.reps} reps
                        {ex.weight ? ` · ${ex.weight}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditExercise(ex)}
                      aria-label={`Edit ${ex.name}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-white/45 hover:bg-white/10 hover:text-white"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteExercise(ex.id)}
                      aria-label={`Delete ${ex.name}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-white/45 hover:bg-[#FF3B30]/15 hover:text-[#FF6B6B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
