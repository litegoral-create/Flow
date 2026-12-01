import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import type { AcademicTask, Course, TaskType, Weekday } from '../types/academic';
import {
  capitalize,
  computeDashboardMetrics,
  COURSE_SWATCH,
  formatCountdown,
  formatDueShort,
  formatTime12h,
  getCoursesForWeekday,
  getNextClassDaySchedule,
  getNextMajorMilestone,
  getTaskUrgency,
  WEEKDAY_SHORT,
} from '../utils/academic';

interface OverviewViewProps {
  courses: Course[];
  tasks: AcademicTask[];
  onToggleComplete: (id: string) => void;
  onEditTask: (task: AcademicTask) => void;
  onNewTask: () => void;
  onAddCourse: () => void;
  onNavigateTab: (tab: 'tasks' | 'calendar' | 'courses') => void;
}

export function OverviewView({
  courses,
  tasks,
  onToggleComplete,
  onEditTask,
  onNewTask,
  onAddCourse,
  onNavigateTab,
}: OverviewViewProps) {
  const [queueFilter, setQueueFilter] = useState<'all' | TaskType>('all');
  const now = new Date();
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const metrics = computeDashboardMetrics(tasks, courses, now);
  const nextMilestone = getNextMajorMilestone(tasks, now);
  const nextMilestoneCourse = nextMilestone ? courseMap.get(nextMilestone.courseId) : undefined;
  const nextCountdown = nextMilestone ? formatCountdown(nextMilestone.dueDate, now) : null;

  const todayWeekday = now.getDay() as Weekday;
  const todayClasses = getCoursesForWeekday(courses, todayWeekday);
  const nextClassDay = getNextClassDaySchedule(courses, now);

  const visibleDeadlines = tasks
    .filter((t) => !t.completed && (queueFilter === 'all' || t.type === queueFilter))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 6);

  return (
    <div className="space-y-6 text-white">
      {/* Focal Anchor: Next Major Milestone */}
      <section aria-label="Next major milestone" className="obsidian-card p-5 sm:p-6">
        {nextMilestone && nextCountdown ? (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/60">
                <span className="font-semibold text-white">Next Milestone</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-[2px] shrink-0 ${
                      nextMilestoneCourse ? COURSE_SWATCH[nextMilestoneCourse.color] : 'bg-[#F26C4F]'
                    }`}
                  />
                  {nextMilestoneCourse?.title ?? nextMilestone.categoryLabel ?? 'Schedule'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{capitalize(nextMilestone.type)}</span>
                {nextMilestone.weight !== undefined && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{nextMilestone.weight}%</span>
                  </>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {nextMilestone.title}
              </h2>

              <p className="text-sm text-white/65">
                Due <span className="font-medium text-white">{formatDueShort(nextMilestone.dueDate, now)}</span>
                {nextMilestone.notes ? ` — ${nextMilestone.notes}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-white/[0.08] shrink-0">
              <div className="text-left lg:text-right">
                <div className="text-xs text-white/55">
                  {nextCountdown.isOverdue ? 'Status' : 'Time remaining'}
                </div>
                <div
                  className={`text-2xl sm:text-3xl font-mono font-semibold tabular-nums tracking-tight ${
                    nextCountdown.isOverdue
                      ? 'text-[#FF6B6B]'
                      : nextCountdown.hoursRemaining <= 48
                      ? 'text-[#F26C4F]'
                      : 'text-white'
                  }`}
                >
                  {nextCountdown.label}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleComplete(nextMilestone.id)}
                className="min-h-[42px] px-4 py-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#F26C4F] rounded-xl hover:bg-[#E25B3E] transition-colors whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                Mark Done
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Start your semester dashboard</h2>
              <p className="text-sm text-white/60 mt-0.5">
                Add your custom courses or create an exam or project deadline to begin tracking.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onAddCourse}
                className="min-h-[42px] px-4 py-2 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-white/10 rounded-xl hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                Add Course
              </button>
              <button
                type="button"
                onClick={onNewTask}
                className="min-h-[42px] px-4 py-2 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-[#F26C4F] rounded-xl hover:bg-[#E25B3E] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add Deadline
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 4-Column Semester KPI Strip */}
      <section aria-label="Semester summary metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="obsidian-card px-4 py-3.5">
          <div className="text-xs text-white/55">Due in 7 days</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold tabular-nums text-white">
              {metrics.dueThisWeek}
            </span>
            {metrics.overdueCount > 0 ? (
              <span className="text-xs font-medium text-[#FF6B6B] font-mono tabular-nums">
                {metrics.overdueCount} overdue
              </span>
            ) : (
              <span className="text-xs text-white/50">On track</span>
            )}
          </div>
        </div>

        <div className="obsidian-card px-4 py-3.5">
          <div className="text-xs text-white/55">Upcoming exams</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold tabular-nums text-white">
              {metrics.upcomingExams}
            </span>
            <span className="text-xs text-white/50">Scheduled</span>
          </div>
        </div>

        <div className="obsidian-card px-4 py-3.5">
          <div className="text-xs text-white/55">Completion</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold tabular-nums text-white">
              {metrics.completionRate}%
            </span>
            <span className="text-xs text-white/50 font-mono tabular-nums">
              {metrics.completedCount}/{metrics.totalCount}
            </span>
          </div>
        </div>

        <div className="obsidian-card px-4 py-3.5">
          <div className="text-xs text-white/55">Active courses</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold tabular-nums text-white">
              {metrics.activeCourses}
            </span>
            <span className="text-xs text-white/50 font-mono tabular-nums">
              {courses.reduce((sum, c) => sum + c.credits, 0)} cr
            </span>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 obsidian-card overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-white">Priority Deadlines</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('tasks')}
                className="text-xs font-semibold text-[#F26C4F] hover:underline whitespace-nowrap"
              >
                View all
              </button>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-white/[0.07] rounded-xl self-start sm:self-auto">
              {(
                [
                  ['all', 'All'],
                  ['exam', 'Exams'],
                  ['project', 'Projects'],
                  ['assignment', 'Tasks'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setQueueFilter(val)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    queueFilter === val
                      ? 'bg-[#F26C4F] text-white'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {visibleDeadlines.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-white/60">No upcoming deadlines yet.</p>
              <button
                type="button"
                onClick={onNewTask}
                className="mt-3 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#F26C4F] rounded-xl hover:bg-[#E25B3E] transition-colors"
              >
                Add a deadline
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {visibleDeadlines.map((task) => {
                const course = courseMap.get(task.courseId);
                const urgency = getTaskUrgency(task, now);
                const cd = formatCountdown(task.dueDate, now);

                return (
                  <li
                    key={task.id}
                    className="px-4 sm:px-5 py-3.5 flex items-center gap-3 hover:bg-white/[0.03] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleComplete(task.id)}
                      aria-label={`Mark "${task.title}" complete`}
                      className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center shrink-0 group"
                    >
                      <span className="w-5 h-5 rounded-full border-2 border-white/30 group-hover:border-[#F26C4F] flex items-center justify-center transition-colors" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      className="flex-1 min-w-0 text-left py-0.5"
                    >
                      <div className="text-sm font-medium text-white truncate">{task.title}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/55">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              course ? COURSE_SWATCH[course.color] : 'bg-white/40'
                            }`}
                          />
                          {course?.title ?? task.categoryLabel ?? 'General'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{capitalize(task.type)}</span>
                        {task.weight !== undefined && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{task.weight}%</span>
                          </>
                        )}
                        {task.googleEventId && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#4ADE80]">Synced</span>
                          </>
                        )}
                      </div>
                    </button>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-xs font-mono font-medium tabular-nums ${
                          urgency === 'overdue'
                            ? 'text-[#FF6B6B]'
                            : urgency === 'urgent'
                            ? 'text-[#F26C4F]'
                            : 'text-white/85'
                        }`}
                      >
                        {cd.label}
                      </div>
                      <div className="text-[11px] text-white/45 mt-0.5 whitespace-nowrap">
                        {formatDueShort(task.dueDate, now)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="lg:col-span-5 obsidian-card overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-white">Class Schedule</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('calendar')}
              className="text-xs font-semibold text-[#F26C4F] hover:underline whitespace-nowrap"
            >
              Open calendar
            </button>
          </div>

          {courses.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-white/60">No courses added yet.</p>
              <button
                type="button"
                onClick={onAddCourse}
                className="mt-3 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-white/10 rounded-xl hover:bg-white/15 transition-colors"
              >
                Add Custom Course
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              <div className="px-5 py-3.5">
                <div className="text-xs font-medium text-white/50 mb-2.5">
                  Today · {WEEKDAY_SHORT[todayWeekday]}
                </div>
                {todayClasses.length === 0 ? (
                  <p className="text-sm text-white/50">No classes scheduled today.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {todayClasses.map((course) => (
                      <li key={course.id} className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${COURSE_SWATCH[course.color]}`}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-white truncate">
                              {course.title}
                            </div>
                            <div className="text-xs text-white/50 truncate">
                              {course.meeting.location} · {course.instructor}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-white/75 whitespace-nowrap shrink-0">
                          {formatTime12h(course.meeting.startTime)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="px-5 py-3.5">
                <div className="text-xs font-medium text-white/50 mb-2.5">
                  {nextClassDay ? nextClassDay.label : 'Upcoming Classes'}
                </div>
                {!nextClassDay ? (
                  <p className="text-sm text-white/50">No upcoming class times set.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {nextClassDay.courses.map((course) => (
                      <li key={course.id} className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${COURSE_SWATCH[course.color]}`}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-white truncate">
                              {course.title}
                            </div>
                            <div className="text-xs text-white/50 truncate">
                              {course.meeting.location}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-white/65 whitespace-nowrap shrink-0">
                          {formatTime12h(course.meeting.startTime)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
