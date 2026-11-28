import { useState } from 'react';
import { Bell, Calendar, Check, Plus, Upload } from 'lucide-react';
import type { AcademicTask, Course, NotificationPrefs, TaskType, Weekday } from '../types/academic';
import type { BrowserNotificationPermission } from '../services/notifications';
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
  notificationPrefs: NotificationPrefs;
  browserPermission: BrowserNotificationPermission;
  googleConnected: boolean;
  onToggleComplete: (id: string) => void;
  onEditTask: (task: AcademicTask) => void;
  onNewTask: () => void;
  onSyncTask: (task: AcademicTask) => void;
  onOpenSyncModal: (section: 'google' | 'alerts') => void;
  onNavigateTab: (tab: 'tasks' | 'calendar' | 'courses') => void;
}

export function OverviewView({
  courses,
  tasks,
  notificationPrefs,
  browserPermission,
  googleConnected,
  onToggleComplete,
  onEditTask,
  onNewTask,
  onSyncTask,
  onOpenSyncModal,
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
    <div className="space-y-6">
      {/* Focal Anchor: Next Major Exam / Project Countdown */}
      <section
        aria-label="Next major milestone"
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
      >
        {nextMilestone && nextCountdown ? (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                <span className="font-semibold text-slate-800">Next Major Milestone</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-[2px] shrink-0 ${
                      nextMilestoneCourse ? COURSE_SWATCH[nextMilestoneCourse.color] : 'bg-blue-600'
                    }`}
                  />
                  {nextMilestoneCourse?.code ?? 'Course'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{capitalize(nextMilestone.type)}</span>
                {nextMilestone.weight !== undefined && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{nextMilestone.weight}% of grade</span>
                  </>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {nextMilestone.title}
              </h2>

              <p className="text-sm text-slate-600">
                Due <span className="font-medium text-slate-800">{formatDueShort(nextMilestone.dueDate, now)}</span>
                {nextMilestone.notes ? ` — ${nextMilestone.notes}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
              <div className="text-left lg:text-right">
                <div className="text-xs text-slate-500">
                  {nextCountdown.isOverdue ? 'Status' : 'Time remaining'}
                </div>
                <div
                  className={`text-2xl sm:text-3xl font-mono font-semibold tabular-nums tracking-tight ${
                    nextCountdown.isOverdue
                      ? 'text-red-600'
                      : nextCountdown.hoursRemaining <= 48
                      ? 'text-amber-600'
                      : 'text-slate-900'
                  }`}
                >
                  {nextCountdown.label}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSyncTask(nextMilestone)}
                  className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {nextMilestone.googleEventId ? 'Update Cal' : 'Push to Cal'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleComplete(nextMilestone.id)}
                  className="min-h-[44px] sm:min-h-[40px] px-4 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                  Mark Done
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">All caught up for now</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                No pending exams, projects, or assignments. Add your next deadline to keep your semester on track.
              </p>
            </div>
            <button
              type="button"
              onClick={onNewTask}
              className="min-h-[44px] sm:min-h-[40px] px-4 py-2 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Deadline
            </button>
          </div>
        )}
      </section>

      {/* 4-Column Semester KPI Strip */}
      <section aria-label="Semester summary metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-500">Due in 7 days</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
              {metrics.dueThisWeek}
            </span>
            {metrics.overdueCount > 0 ? (
              <span className="text-xs font-medium text-red-600 font-mono tabular-nums">
                {metrics.overdueCount} overdue
              </span>
            ) : (
              <span className="text-xs text-slate-500">On track</span>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-500">Upcoming exams</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
              {metrics.upcomingExams}
            </span>
            <span className="text-xs text-slate-500">Scheduled</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-500">Completion</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
              {metrics.completionRate}%
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {metrics.completedCount}/{metrics.totalCount}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-500">Active courses</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
              {metrics.activeCourses}
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {courses.reduce((sum, c) => sum + c.credits, 0)} cr
            </span>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Priority Deadlines Queue */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">Priority Deadlines</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('tasks')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                View all
              </button>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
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
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    queueFilter === val
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {visibleDeadlines.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-slate-600">No pending items match this filter.</p>
              <button
                type="button"
                onClick={onNewTask}
                className="mt-3 min-h-[40px] px-4 py-2 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
              >
                Add a deadline
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {visibleDeadlines.map((task) => {
                const course = courseMap.get(task.courseId);
                const urgency = getTaskUrgency(task, now);
                const cd = formatCountdown(task.dueDate, now);

                return (
                  <li
                    key={task.id}
                    className="px-4 sm:px-5 py-3.5 flex items-center gap-3 hover:bg-slate-50/80 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleComplete(task.id)}
                      aria-label={`Mark "${task.title}" complete`}
                      className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center shrink-0 group"
                    >
                      <span className="w-5 h-5 rounded-md border border-slate-300 group-hover:border-blue-600 flex items-center justify-center bg-white transition-colors" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      className="flex-1 min-w-0 text-left py-0.5"
                    >
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {task.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-[2px] shrink-0 ${
                              course ? COURSE_SWATCH[course.color] : 'bg-slate-400'
                            }`}
                          />
                          {course?.code ?? 'Course'}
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
                            <span className="text-emerald-700">Synced</span>
                          </>
                        )}
                      </div>
                    </button>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-xs font-mono font-medium tabular-nums ${
                          urgency === 'overdue'
                            ? 'text-red-600'
                            : urgency === 'urgent'
                            ? 'text-amber-600'
                            : 'text-slate-700'
                        }`}
                      >
                        {cd.label}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap">
                        {formatDueShort(task.dueDate, now)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right: Class Schedule & Alerts/Sync Summary */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">Class Schedule</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('calendar')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                Open calendar
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              <div className="px-5 py-3.5">
                <div className="text-xs font-medium text-slate-500 mb-2.5">
                  Today · {WEEKDAY_SHORT[todayWeekday]}
                </div>
                {todayClasses.length === 0 ? (
                  <p className="text-sm text-slate-500">No classes scheduled today.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {todayClasses.map((course) => (
                      <li key={course.id} className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-[2px] mt-1.5 shrink-0 ${COURSE_SWATCH[course.color]}`}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate">
                              {course.code} — {course.title}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              {course.meeting.location} · {course.instructor}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap shrink-0">
                          {formatTime12h(course.meeting.startTime)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="px-5 py-3.5">
                <div className="text-xs font-medium text-slate-500 mb-2.5">
                  {nextClassDay ? nextClassDay.label : 'Upcoming Classes'}
                </div>
                {!nextClassDay ? (
                  <p className="text-sm text-slate-500">Add a course schedule to see upcoming lectures.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {nextClassDay.courses.map((course) => (
                      <li key={course.id} className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-[2px] mt-1.5 shrink-0 ${COURSE_SWATCH[course.color]}`}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate">
                              {course.code} — {course.title}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              {course.meeting.location}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
                          {formatTime12h(course.meeting.startTime)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            <div className="px-5 py-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">Push Alerts</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {notificationPrefs.enabled
                    ? `${notificationPrefs.leadHours}h lead time · ${
                        browserPermission === 'granted' ? 'Browser & in-app' : 'In-app active'
                      }`
                    : 'Reminders paused'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenSyncModal('alerts')}
                className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Bell className="w-3.5 h-3.5" />
                Configure
              </button>
            </div>

            <div className="px-5 py-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">Google Calendar</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {googleConnected
                    ? 'Connected · Ready to pull & push events'
                    : 'Connect to sync exams & classes'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenSyncModal('google')}
                className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Calendar className="w-3.5 h-3.5" />
                {googleConnected ? 'Manage Sync' : 'Connect'}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
