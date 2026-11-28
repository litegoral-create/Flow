import { useState } from 'react';
import { Bell, Check, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import type { AcademicTask, Course, TaskType } from '../types/academic';
import {
  capitalize,
  COURSE_SWATCH,
  filterAndSortTasks,
  formatCountdown,
  formatDueShort,
  getTaskUrgency,
} from '../utils/academic';

interface TasksViewProps {
  courses: Course[];
  tasks: AcademicTask[];
  googleConnected: boolean;
  onNewTask: () => void;
  onEditTask: (task: AcademicTask) => void;
  onToggleComplete: (id: string) => void;
  onDeleteTask: (task: AcademicTask) => void;
  onSyncTask: (task: AcademicTask) => void;
  onBulkSyncPending: () => void;
}

export function TasksView({
  courses,
  tasks,
  googleConnected,
  onNewTask,
  onEditTask,
  onToggleComplete,
  onDeleteTask,
  onSyncTask,
  onBulkSyncPending,
}: TasksViewProps) {
  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('all');
  const [type, setType] = useState<'all' | TaskType>('all');
  const [status, setStatus] = useState<'all' | 'pending' | 'completed' | 'overdue'>('pending');
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority' | 'weight'>('dueDate');

  const now = new Date();
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const filtered = filterAndSortTasks(
    tasks,
    courses,
    { search, courseId, type, status, sortBy },
    now
  );
  const unsyncedCount = tasks.filter((t) => !t.completed && !t.googleEventId).length;

  return (
    <div className="space-y-4">
      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search assignments and exams"
              placeholder="Search by title, course code, or notes..."
              className="w-full h-11 pl-9 pr-3 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBulkSyncPending}
              className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              {googleConnected ? `Sync Pending (${unsyncedCount})` : 'Sync to Google Cal'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <div className="col-span-2 inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                ['pending', 'Pending'],
                ['all', 'All'],
                ['overdue', 'Overdue'],
                ['completed', 'Done'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatus(val)}
                className={`flex-1 sm:flex-none min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  status === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by course"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="h-10 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          >
            <option value="all">All courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={type}
            onChange={(e) => setType(e.target.value as 'all' | TaskType)}
            className="h-10 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          >
            <option value="all">All types</option>
            <option value="exam">Exams</option>
            <option value="project">Major Projects</option>
            <option value="assignment">Assignments</option>
            <option value="lab">Labs</option>
          </select>

          <select
            aria-label="Sort deadlines"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'dueDate' | 'priority' | 'weight')}
            className="col-span-2 sm:col-span-1 h-10 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 sm:ml-auto"
          >
            <option value="dueDate">Sort: Due date</option>
            <option value="priority">Sort: Priority</option>
            <option value="weight">Sort: Grade weight</option>
          </select>
        </div>
      </div>

      {/* Results List */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono tabular-nums">
            Showing {filtered.length} of {tasks.length} items
          </span>
          <span>Click any item to edit details</span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">No assignments or exams found</p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your search or filters, or create a new deadline.
            </p>
            <button
              type="button"
              onClick={onNewTask}
              className="mt-4 min-h-[42px] px-4 py-2 inline-flex items-center gap-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Deadline
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((task) => {
              const course = courseMap.get(task.courseId);
              const urgency = getTaskUrgency(task, now);
              const cd = formatCountdown(task.dueDate, now);

              return (
                <li
                  key={task.id}
                  className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleComplete(task.id)}
                      aria-label={
                        task.completed
                          ? `Reopen "${task.title}"`
                          : `Mark "${task.title}" complete`
                      }
                      className="min-h-[44px] min-w-[44px] -ml-2 -my-1 flex items-center justify-center shrink-0"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                          task.completed
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-300 hover:border-blue-600'
                        }`}
                      >
                        {task.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className={`text-left text-sm font-medium hover:text-blue-600 transition-colors block truncate max-w-full ${
                          task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {task.title}
                      </button>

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
                        <span aria-hidden="true">·</span>
                        <span>{capitalize(task.priority)} priority</span>
                        {task.weight !== undefined && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{task.weight}%</span>
                          </>
                        )}
                        {task.reminderEnabled && !task.completed && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-slate-600">
                              <Bell className="w-3 h-3" aria-hidden="true" />
                              Alert on
                            </span>
                          </>
                        )}
                        {task.googleEventId && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 font-medium">In Google Cal</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-9 sm:pl-0 shrink-0">
                    <div className="text-left sm:text-right">
                      <div
                        className={`text-xs font-mono font-medium tabular-nums ${
                          task.completed
                            ? 'text-emerald-700'
                            : urgency === 'overdue'
                            ? 'text-red-600'
                            : urgency === 'urgent'
                            ? 'text-amber-600'
                            : 'text-slate-800'
                        }`}
                      >
                        {task.completed ? 'Completed' : cd.label}
                      </div>
                      <div className="text-[11px] text-slate-500 whitespace-nowrap">
                        {formatDueShort(task.dueDate, now)}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onSyncTask(task)}
                        aria-label={`Sync "${task.title}" to Google Calendar`}
                        title="Sync to Google Calendar"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                      >
                        <Upload className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        aria-label={`Edit "${task.title}"`}
                        title="Edit"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task)}
                        aria-label={`Delete "${task.title}"`}
                        title="Delete"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
