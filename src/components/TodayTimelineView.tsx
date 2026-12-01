import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  ListFilter,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { AcademicTask, Course, CourseColor, TaskType } from '../types/academic';
import {
  addDays,
  formatTime12h,
  parseLocalDateTime,
  toDateKey,
} from '../utils/academic';
import {
  groupTasksByTimeline,
  SCHEDULE_CATEGORIES,
  SCHEDULE_CATEGORY_STYLES,
} from '../utils/timeline';

interface TodayTimelineViewProps {
  tasks: AcademicTask[];
  courses: Course[];
  onToggleComplete: (id: string) => void;
  onEditTask: (task: AcademicTask) => void;
  onQuickAddTask: (title: string, dueDateIso: string, type: TaskType, categoryLabel?: string) => void;
  onOpenFullTaskModal: (dateKey?: string) => void;
  onOpenWindowsDrawer: () => void;
  onOpenSettings: () => void;
}

const TYPE_LABEL: Record<TaskType, string> = {
  exam: 'Exam',
  project: 'Project',
  assignment: 'Focus',
  lab: 'Lab',
};

const COURSE_ACCENT: Record<CourseColor, string> = {
  blue: 'bg-[#5FA8FF] text-slate-950',
  emerald: 'bg-[#34A853] text-white keep-white',
  amber: 'bg-[#C4821D] text-white keep-white',
  rose: 'bg-[#B93855] text-white keep-white',
  violet: 'bg-[#5E5CE6] text-white keep-white',
  cyan: 'bg-[#1D9A8A] text-white keep-white',
};

function resolveBadge(task: AcademicTask, course?: Course): { label: string; tone: string } {
  if (task.categoryLabel) {
    return {
      label: task.categoryLabel,
      tone: SCHEDULE_CATEGORY_STYLES[task.categoryLabel] ?? 'bg-[#5B5D66]/85 text-white keep-white',
    };
  }
  if (course) {
    return {
      label: course.code || course.title,
      tone: COURSE_ACCENT[course.color],
    };
  }
  const label = TYPE_LABEL[task.type];
  return {
    label,
    tone: SCHEDULE_CATEGORY_STYLES[label] ?? 'bg-[#C4821D] text-white keep-white',
  };
}

export function TodayTimelineView({
  tasks,
  courses,
  onToggleComplete,
  onEditTask,
  onQuickAddTask,
  onOpenFullTaskModal,
  onOpenWindowsDrawer,
  onOpenSettings,
}: TodayTimelineViewProps) {
  const now = new Date();
  const todayKey = toDateKey(now);
  const tomorrowKey = toDateKey(addDays(now, 1));

  const [closestFirst, setClosestFirst] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showCategoryBar, setShowCategoryBar] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showComposer, setShowComposer] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);

  const [quickTitle, setQuickTitle] = useState('');
  const [quickDay, setQuickDay] = useState<'today' | 'tomorrow'>('today');
  const [quickTime, setQuickTime] = useState('09:00');
  const [quickCategory, setQuickCategory] = useState<string>('Focus');

  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(SCHEDULE_CATEGORIES);
    for (const t of tasks) {
      if (t.categoryLabel) set.add(t.categoryLabel);
    }
    return Array.from(set);
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      const course = courseMap.get(t.courseId);
      const badge = resolveBadge(t, course);
      if (categoryFilter !== 'all' && badge.label.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (q) {
        const hay = `${t.title} ${badge.label} ${t.notes ?? ''} ${course?.title ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, categoryFilter, searchQuery, courseMap]);

  const sections = useMemo(() => {
    const grouped = groupTasksByTimeline(filteredTasks, now);
    if (!closestFirst) {
      return {
        overdue: [...grouped.overdue].reverse(),
        today: [...grouped.today].reverse(),
        tomorrow: [...grouped.tomorrow].reverse(),
        upcoming: [...grouped.upcoming].reverse().map((g) => ({
          ...g,
          tasks: [...g.tasks].reverse(),
        })),
        completed: grouped.completed,
      };
    }
    return grouped;
  }, [filteredTasks, closestFirst]);

  const dateLine = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const tomorrowDateLine = addDays(now, 1).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const handleQuickSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = quickTitle.trim();
    if (!cleaned) return;
    const dateKey = quickDay === 'today' ? todayKey : tomorrowKey;
    const type: TaskType =
      quickCategory === 'Work'
        ? 'project'
        : quickCategory === 'Exam'
        ? 'exam'
        : 'assignment';
    onQuickAddTask(cleaned, `${dateKey}T${quickTime}`, type, quickCategory);
    setQuickTitle('');
    setShowComposer(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 text-white pt-[var(--sat)]">
      {/* Top Row: Settings / Windows Button Top-Right */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowComposer((prev) => !prev)}
            aria-label="Add new task"
            className="min-h-[36px] px-3 rounded-xl bg-[#F26C4F] hover:bg-[#E25B3E] text-white keep-white text-[13px] font-semibold inline-flex items-center gap-1.5 active:scale-[0.97] transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Task</span>
          </button>
          <button
            type="button"
            onClick={onOpenWindowsDrawer}
            aria-label="Open Windows and Settings"
            className="min-h-[36px] px-3.5 rounded-xl obsidian-glass text-white/95 hover:bg-white/15 text-[13px] font-medium inline-flex items-center gap-1.5 active:scale-[0.97] transition-all whitespace-nowrap"
          >
            <Settings className="w-4 h-4 text-white/85" />
            <span>Settings</span>
          </button>
        </div>

        {/* Title + Subtitle + Filter/Search Icons */}
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[26px] sm:text-[31px] font-bold tracking-tight text-white leading-tight">
              Chronological Schedule
            </h1>
            <div className="mt-1 flex items-center gap-2 text-[14px] text-white/80">
              <span className="font-bold tracking-wide text-white">TODAY</span>
              <span aria-hidden="true" className="text-white/50">•</span>
              <span>{dateLine}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowCategoryBar((prev) => !prev)}
              aria-label="Filter by category"
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors ${
                showCategoryBar || categoryFilter !== 'all'
                  ? 'bg-[#F26C4F]/20 text-[#F26C4F]'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ListFilter className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setShowSearch((prev) => !prev)}
              aria-label="Search schedule"
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors ${
                showSearch || searchQuery
                  ? 'bg-[#F26C4F]/20 text-[#F26C4F]'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Search className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Frosted 5-Slot Segmented Bar with Crisp Hairline Dividers */}
        <div className="obsidian-glass rounded-[16px] p-1 grid grid-cols-[54px_1fr_1fr_1fr_50px] items-center">
          <button
            type="button"
            onClick={() => setClosestFirst((prev) => !prev)}
            aria-label={closestFirst ? 'Sorted closest first' : 'Sorted latest first'}
            title={closestFirst ? 'Closest time first' : 'Latest time first'}
            className="min-h-[36px] rounded-[12px] bg-white/20 text-white flex items-center justify-center shadow-xs transition-all active:scale-95"
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setClosestFirst((prev) => !prev)}
            className="min-h-[36px] px-2 text-[13px] font-medium text-white/80 hover:text-white border-r border-white/12 transition-colors whitespace-nowrap truncate"
          >
            {closestFirst ? 'Sort' : 'Latest'}
          </button>

          <button
            type="button"
            onClick={() => setShowCategoryBar((prev) => !prev)}
            className={`min-h-[36px] px-2 text-[13px] font-medium border-r border-white/12 transition-colors whitespace-nowrap truncate ${
              categoryFilter !== 'all' ? 'text-[#F26C4F]' : 'text-white/80 hover:text-white'
            }`}
          >
            {categoryFilter === 'all' ? 'Category' : categoryFilter}
          </button>

          <button
            type="button"
            onClick={onOpenWindowsDrawer}
            className="min-h-[36px] px-2 text-[13px] font-medium text-white/80 hover:text-white border-r border-white/12 transition-colors whitespace-nowrap truncate"
          >
            Windows
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Sync and Alert Settings"
            className="min-h-[36px] flex items-center justify-center text-white/80 hover:text-white transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Expandable Search Input */}
        {showSearch && (
          <div className="obsidian-card px-3.5 py-2.5 flex items-center gap-2.5">
            <Search className="w-4 h-4 text-white/45 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks, categories, or courses..."
              aria-label="Search tasks"
              autoFocus
              className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="text-white/50 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Expandable Category Filter Bar */}
        {showCategoryBar && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === 'all'
                  ? 'bg-[#F26C4F] text-white keep-white'
                  : 'bg-white/[0.08] text-white/75 hover:bg-white/15 hover:text-white'
              }`}
            >
              All
            </button>
            {availableCategories.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[34px] px-3 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#F26C4F] text-white keep-white'
                      : 'bg-white/[0.08] text-white/75 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Expandable Quick Add Task Card */}
        {showComposer && (
          <form onSubmit={handleQuickSubmit} className="obsidian-card p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="What do you want to schedule?"
                aria-label="Task title"
                autoFocus
                className="flex-1 min-w-0 bg-transparent text-[15px] text-white placeholder:text-white/40 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onOpenFullTaskModal(quickDay === 'today' ? todayKey : tomorrowKey)}
                aria-label="Full task details"
                title="Custom date, course & reminders"
                className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-white/60 hover:bg-white/10 hover:text-white transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowComposer(false)}
                aria-label="Close composer"
                className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-white/50 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/[0.08]">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex p-0.5 bg-white/[0.08] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setQuickDay('today')}
                    className={`min-h-[32px] px-3 rounded-[10px] text-xs font-semibold transition-colors ${
                      quickDay === 'today' ? 'bg-[#F26C4F] text-white keep-white' : 'text-white/70 hover:text-white'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickDay('tomorrow')}
                    className={`min-h-[32px] px-3 rounded-[10px] text-xs font-semibold transition-colors ${
                      quickDay === 'tomorrow' ? 'bg-[#F26C4F] text-white keep-white' : 'text-white/70 hover:text-white'
                    }`}
                  >
                    Tomorrow
                  </button>
                </div>

                <label className="inline-flex items-center gap-1.5 px-2.5 h-[34px] bg-white/[0.08] rounded-xl text-xs text-white/80">
                  <Clock className="w-3.5 h-3.5 text-white/50" />
                  <input
                    type="time"
                    value={quickTime}
                    onChange={(e) => setQuickTime(e.target.value)}
                    aria-label="Due time"
                    className="bg-transparent font-mono tabular-nums text-xs text-white focus:outline-none"
                  />
                </label>

                <select
                  value={quickCategory}
                  onChange={(e) => setQuickCategory(e.target.value)}
                  aria-label="Category tag"
                  className="h-[34px] px-2.5 bg-white/[0.08] rounded-xl text-xs font-medium text-white focus:outline-none"
                >
                  {SCHEDULE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={!quickTitle.trim()}
                className="min-h-[36px] px-4 rounded-xl bg-[#F26C4F] text-white keep-white text-xs font-semibold hover:bg-[#E25B3E] disabled:opacity-40 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                Save Task
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Chronological Rail Feed */}
      <div className="space-y-6 min-w-0">
        {/* OVERDUE (if any) */}
        {sections.overdue.length > 0 && (
          <section aria-label="Overdue tasks" className="space-y-3">
            <div className="flex items-baseline gap-2">
              <h2 className="text-[14px] font-bold tracking-wide text-[#FF6B6B]">OVERDUE</h2>
              <span className="text-xs text-white/50 font-mono tabular-nums">
                ({sections.overdue.length})
              </span>
            </div>
            <TimelineRailList
              tasks={sections.overdue}
              courseMap={courseMap}
              highlightFirst="coral"
              showDate
              onToggle={onToggleComplete}
              onEdit={onEditTask}
            />
          </section>
        )}

        {/* TODAY (closest time first) */}
        <section aria-label="Today's schedule" className="space-y-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-[14px] font-bold tracking-wide text-white">TODAY</h2>
            <span className="text-[13px] text-white/60 truncate">
              ({closestFirst ? 'closest time first' : 'latest time first'})
            </span>
          </div>

          {sections.today.length === 0 ? (
            <div className="obsidian-card px-5 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white">All clear for today</p>
                <p className="text-xs text-white/55 mt-0.5">
                  Add a task to line it up chronologically by time.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowComposer(true)}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#F26C4F] text-white keep-white text-xs font-semibold hover:bg-[#E25B3E] transition-colors whitespace-nowrap self-start sm:self-center"
              >
                + Add Today
              </button>
            </div>
          ) : (
            <TimelineRailList
              tasks={sections.today}
              courseMap={courseMap}
              highlightFirst="coral"
              onToggle={onToggleComplete}
              onEdit={onEditTask}
            />
          )}
        </section>

        {/* TOMORROW */}
        <section aria-label="Tomorrow's schedule" className="space-y-3 pt-1">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-[14px] font-bold tracking-wide text-white">TOMORROW</h2>
            <span className="text-[13px] text-white/60 truncate">({tomorrowDateLine})</span>
          </div>

          {sections.tomorrow.length === 0 ? (
            <div className="obsidian-card px-5 py-4 flex items-center justify-between gap-3">
              <span className="text-xs text-white/55">Nothing scheduled for tomorrow.</span>
              <button
                type="button"
                onClick={() => onOpenFullTaskModal(tomorrowKey)}
                className="text-xs font-semibold text-[#F26C4F] hover:underline whitespace-nowrap"
              >
                + Add
              </button>
            </div>
          ) : (
            <TimelineRailList
              tasks={sections.tomorrow}
              courseMap={courseMap}
              highlightFirst="silver"
              onToggle={onToggleComplete}
              onEdit={onEditTask}
            />
          )}
        </section>

        {/* UPCOMING (Nearest dates above, farther below) */}
        {sections.upcoming.length > 0 && (
          <section aria-label="Upcoming schedule" className="space-y-4 pt-1">
            <div className="flex items-baseline gap-2">
              <h2 className="text-[14px] font-bold tracking-wide text-white/90">UPCOMING</h2>
              <span className="text-[13px] text-white/55">(nearest date first)</span>
            </div>

            <div className="space-y-5">
              {sections.upcoming.map((group) => (
                <div key={group.dateKey} className="space-y-2.5">
                  <div className="flex items-baseline justify-between px-0.5">
                    <h3 className="text-xs font-semibold text-white/80 uppercase tracking-wider">
                      {group.title}
                    </h3>
                    <span className="text-xs text-white/45">{group.subtitle}</span>
                  </div>
                  <TimelineRailList
                    tasks={group.tasks}
                    courseMap={courseMap}
                    highlightFirst="silver"
                    onToggle={onToggleComplete}
                    onEdit={onEditTask}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* COMPLETED */}
        {sections.completed.length > 0 && (
          <section aria-label="Completed tasks" className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => setShowCompleted((prev) => !prev)}
              className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-white/55 hover:text-white transition-colors"
            >
              {showCompleted ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              <span>Completed ({sections.completed.length})</span>
            </button>

            {showCompleted && (
              <div className="opacity-70">
                <TimelineRailList
                  tasks={sections.completed}
                  courseMap={courseMap}
                  highlightFirst="none"
                  showDate
                  onToggle={onToggleComplete}
                  onEdit={onEditTask}
                />
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function TimelineRailList({
  tasks,
  courseMap,
  highlightFirst,
  showDate = false,
  onToggle,
  onEdit,
}: {
  tasks: AcademicTask[];
  courseMap: Map<string, Course>;
  highlightFirst: 'coral' | 'silver' | 'none';
  showDate?: boolean;
  onToggle: (id: string) => void;
  onEdit: (task: AcademicTask) => void;
}) {
  return (
    <div className="space-y-3">
      {tasks.map((task, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === tasks.length - 1;
        const course = courseMap.get(task.courseId);
        const due = parseLocalDateTime(task.dueDate);
        const timeText = formatTime12h(
          `${String(due.getHours()).padStart(2, '0')}:${String(due.getMinutes()).padStart(2, '0')}`
        );
        const dateText = due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const badge = resolveBadge(task, course);

        return (
          <div key={task.id} className="relative flex items-stretch gap-3.5">
            {/* Left Vertical Chronological Rail */}
            <div className="relative w-5 flex flex-col items-center shrink-0">
              {!isFirst && (
                <span
                  aria-hidden="true"
                  className="absolute top-[-12px] bottom-1/2 w-[1.5px]"
                  style={{ backgroundColor: 'var(--rail-line)' }}
                />
              )}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 bottom-[-12px] w-[1.5px]"
                  style={{ backgroundColor: 'var(--rail-line)' }}
                />
              )}

              <span
                aria-hidden="true"
                className={`relative z-10 my-auto w-[18px] h-[18px] rounded-full flex items-center justify-center ${
                  isFirst && highlightFirst === 'coral' && !task.completed
                    ? 'border-2 border-[#F26C4F] shadow-[0_0_12px_rgba(242,108,79,0.55)]'
                    : 'border'
                }`}
                style={{
                  backgroundColor: 'var(--rail-node-bg)',
                  borderColor:
                    isFirst && highlightFirst === 'coral' && !task.completed
                      ? '#F26C4F'
                      : 'var(--rail-node-border)',
                }}
              >
                {isFirst && highlightFirst === 'coral' && !task.completed && (
                  <span className="w-2 h-2 rounded-full bg-[#F26C4F]" />
                )}
                {isFirst && highlightFirst === 'silver' && !task.completed && (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: 'var(--ink-secondary)' }}
                  />
                )}
              </span>
            </div>

            {/* Task Card */}
            <div className="flex-1 min-w-0 obsidian-card px-4 py-3.5 flex items-center gap-3.5 hover:border-white/15 transition-colors">
              <button
                type="button"
                onClick={() => onToggle(task.id)}
                aria-label={
                  task.completed ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`
                }
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-90 ${
                  task.completed
                    ? 'bg-[#34A853] text-white keep-white'
                    : 'border-2 border-white/30 hover:border-[#F26C4F]'
                }`}
              >
                {task.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
              </button>

              <button
                type="button"
                onClick={() => onEdit(task)}
                className="flex-1 min-w-0 text-left space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium font-mono tabular-nums text-white/60 whitespace-nowrap">
                    {showDate ? `${dateText} · ${timeText}` : timeText}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-tight whitespace-nowrap shrink-0 ${badge.tone}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <div
                  className={`text-[15.5px] font-medium leading-snug ${
                    task.completed ? 'line-through text-white/45' : 'text-white'
                  }`}
                >
                  {task.title}
                </div>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
