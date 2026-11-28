import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { AcademicTask, Course, TaskPriority, TaskType } from '../types/academic';
import { toDateKey } from '../utils/academic';

interface TaskModalProps {
  open: boolean;
  courses: Course[];
  initialTask: AcademicTask | null;
  defaultDateKey?: string;
  onSave: (
    task: Omit<AcademicTask, 'id'> & { id?: string },
    customCourseName?: string
  ) => void;
  onClose: () => void;
}

const CUSTOM_COURSE_VALUE = '__custom__';

export function TaskModal({
  open,
  courses,
  initialTask,
  defaultDateKey,
  onSave,
  onClose,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [customCourseName, setCustomCourseName] = useState('');
  const [type, setType] = useState<TaskType>('assignment');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [weight, setWeight] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setCourseId(initialTask.courseId || CUSTOM_COURSE_VALUE);
      setCustomCourseName('');
      setType(initialTask.type);
      setDueDate(initialTask.dueDate.slice(0, 16));
      setPriority(initialTask.priority);
      setWeight(initialTask.weight !== undefined ? String(initialTask.weight) : '');
      setReminderEnabled(initialTask.reminderEnabled);
      setNotes(initialTask.notes ?? '');
    } else {
      const datePrefix = defaultDateKey || toDateKey(new Date());
      setTitle('');
      setCourseId(courses[0]?.id ?? CUSTOM_COURSE_VALUE);
      setCustomCourseName('');
      setType('assignment');
      setDueDate(`${datePrefix}T23:59`);
      setPriority('medium');
      setWeight('');
      setReminderEnabled(true);
      setNotes('');
    }
    setError('');
  }, [open, initialTask, courses, defaultDateKey]);

  if (!open) return null;

  const isCustomCourse = courses.length === 0 || courseId === CUSTOM_COURSE_VALUE;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Please enter a title for this deadline.');
      return;
    }
    if (isCustomCourse && !customCourseName.trim()) {
      setError('Please write a custom course name.');
      return;
    }
    if (!isCustomCourse && !courseId) {
      setError('Please select a course or write a custom course name.');
      return;
    }
    if (!dueDate) {
      setError('Please choose a due date and time.');
      return;
    }
    const parsedWeight = weight.trim() === '' ? undefined : Number(weight);
    if (parsedWeight !== undefined && (Number.isNaN(parsedWeight) || parsedWeight < 0 || parsedWeight > 100)) {
      setError('Grade weight must be between 0 and 100.');
      return;
    }

    onSave(
      {
        id: initialTask?.id,
        title: trimmed,
        courseId: isCustomCourse ? '' : courseId,
        type,
        dueDate,
        priority,
        weight: parsedWeight,
        completed: initialTask?.completed ?? false,
        reminderEnabled,
        notes: notes.trim() || undefined,
        googleEventId: initialTask?.googleEventId,
      },
      isCustomCourse ? customCourseName.trim() : undefined
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] pt-[var(--sat)] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[calc(100dvh-var(--sat)-0.75rem)] sm:max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl shadow-lg overflow-hidden pb-[var(--sab)] sm:pb-0">
        <div className="sm:hidden w-10 h-1 bg-slate-300 rounded-full mx-auto mt-2.5" aria-hidden="true" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 id="task-modal-title" className="text-base font-semibold text-slate-900">
            {initialTask ? 'Edit Deadline' : 'New Assignment or Exam'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deadline dialog"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div role="alert" className="px-3 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-slate-700 mb-1.5">
              Title
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Midterm II or Capstone Design Report"
              className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="task-course" className="block text-xs font-medium text-slate-700 mb-1.5">
                {courses.length === 0 ? 'Course Name' : 'Course'}
              </label>
              {courses.length > 0 && (
                <select
                  id="task-course"
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} {c.code ? `(${c.code})` : ''}
                    </option>
                  ))}
                  <option value={CUSTOM_COURSE_VALUE}>+ Write custom course name...</option>
                </select>
              )}
              {isCustomCourse && (
                <input
                  id={courses.length === 0 ? 'task-course' : 'task-custom-course'}
                  type="text"
                  value={customCourseName}
                  onChange={(e) => setCustomCourseName(e.target.value)}
                  placeholder="Write custom course name"
                  className={`w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
                    courses.length > 0 ? 'mt-2' : ''
                  }`}
                />
              )}
            </div>

            <div>
              <label htmlFor="task-type" className="block text-xs font-medium text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="task-type"
                value={type}
                onChange={(e) => {
                  const next = e.target.value as TaskType;
                  setType(next);
                  if (next === 'exam' || next === 'project') {
                    setPriority('high');
                    setReminderEnabled(true);
                  }
                }}
                className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="assignment">Assignment</option>
                <option value="exam">Exam</option>
                <option value="project">Major Project</option>
                <option value="lab">Lab</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="task-due" className="block text-xs font-medium text-slate-700 mb-1.5">
                Due Date & Time
              </label>
              <input
                id="task-due"
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-11 px-3 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="task-weight" className="block text-xs font-medium text-slate-700 mb-1.5">
                Weight (%)
              </label>
              <input
                id="task-weight"
                type="number"
                min={0}
                max={100}
                step={1}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="20"
                className="w-full h-11 px-3 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center">
            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-slate-700 mb-1.5">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <label className="flex items-center gap-3 min-h-[44px] sm:mt-5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span className="text-sm text-slate-700">Send push reminder</span>
            </label>
          </div>

          <div>
            <label htmlFor="task-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
              Notes (optional)
            </label>
            <textarea
              id="task-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Chapters covered, rubric link, or submission notes"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] sm:min-h-[40px] px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              {initialTask ? 'Save Changes' : 'Add Deadline'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
