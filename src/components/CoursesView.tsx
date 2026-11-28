import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { AcademicTask, Course } from '../types/academic';
import {
  COURSE_SWATCH,
  formatDueShort,
  formatTime12h,
  WEEKDAY_SHORT,
} from '../utils/academic';

interface CoursesViewProps {
  courses: Course[];
  tasks: AcademicTask[];
  onAddCourse: () => void;
  onEditCourse: (course: Course) => void;
  onDeleteCourse: (course: Course) => void;
}

export function CoursesView({
  courses,
  tasks,
  onAddCourse,
  onEditCourse,
  onDeleteCourse,
}: CoursesViewProps) {
  const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Enrolled Courses</h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            {courses.length} active {courses.length === 1 ? 'course' : 'courses'} · {totalCredits} total credits
          </p>
        </div>

        <button
          type="button"
          onClick={onAddCourse}
          className="min-h-[44px] sm:min-h-[40px] px-4 py-2 inline-flex items-center gap-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Course
        </button>
      </div>

      {courses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">No courses added yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Add your class schedule so lectures automatically populate your semester calendar.
          </p>
          <button
            type="button"
            onClick={onAddCourse}
            className="mt-4 min-h-[42px] px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Add First Course
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {courses.map((course) => {
            const courseTasks = tasks.filter((t) => t.courseId === course.id);
            const completed = courseTasks.filter((t) => t.completed).length;
            const pending = courseTasks
              .filter((t) => !t.completed)
              .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
            const nextTask = pending[0];
            const pct = courseTasks.length === 0 ? 0 : Math.round((completed / courseTasks.length) * 100);

            return (
              <article
                key={course.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className={`w-2.5 h-2.5 rounded-[2px] shrink-0 ${COURSE_SWATCH[course.color]}`} />
                      <span className="font-mono font-semibold text-slate-800">{course.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{course.credits} cr</span>
                    </div>

                    <div className="flex items-center gap-0.5 -mt-1.5 -mr-2">
                      <button
                        type="button"
                        onClick={() => onEditCourse(course)}
                        aria-label={`Edit ${course.code}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCourse(course)}
                        aria-label={`Delete ${course.code}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-slate-900 leading-snug">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">{course.instructor}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                    <div className="font-mono tabular-nums text-slate-800">
                      {course.meeting.days.map((d) => WEEKDAY_SHORT[d]).join(' / ')} ·{' '}
                      {formatTime12h(course.meeting.startTime)} – {formatTime12h(course.meeting.endTime)}
                    </div>
                    <div className="text-slate-500">{course.meeting.location}</div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Coursework progress</span>
                    <span className="font-mono tabular-nums text-slate-700">
                      {completed}/{courseTasks.length} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${COURSE_SWATCH[course.color]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {nextTask
                      ? `Next: ${nextTask.title} (${formatDueShort(nextTask.dueDate)})`
                      : 'No upcoming deadlines'}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
