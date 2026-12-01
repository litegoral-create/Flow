import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { AcademicTask, Course, TaskPriority, TaskType } from '../types/academic';
import { toDateKey } from '../utils/academic';
import { SCHEDULE_CATEGORIES } from '../utils/timeline';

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
const NO_COURSE_VALUE = '__none__';

export function TaskModal({
  open,
  courses,
  initialTask,
  defaultDateKey,
  onSave,
  onClose,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState(NO_COURSE_VALUE);
  const [customCourseName, setCustomCourseName] = useState('');
  const [categoryLabel, setCategoryLabel] = useState('Focus');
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
      setCourseId(initialTask.courseId || NO_COURSE_VALUE);
      setCustomCourseName('');
      setCategoryLabel(initialTask.categoryLabel || 'Focus');
      setType(initialTask.type);
      setDueDate(initialTask.dueDate.slice(0, 16));
      setPriority(initialTask.priority);
      setWeight(initialTask.weight !== undefined ? String(initialTask.weight) : '');
      setReminderEnabled(initialTask.reminderEnabled);
      setNotes(initialTask.notes ?? '');
    } else {
      const datePrefix = defaultDateKey || toDateKey(new Date());
      setTitle('');
      setCourseId(NO_COURSE_VALUE);
      setCustomCourseName('');
      setCategoryLabel('Focus');
      setType('assignment');
      setDueDate(`${datePrefix}T09:00`);
      setPriority('medium');
      setWeight('');
      setReminderEnabled(true);
      setNotes('');
    }
    setError('');
  }, [open, initialTask, courses, defaultDateKey]);

  if (!open) return null;

  const isCustomCourse = courseId === CUSTOM_COURSE_VALUE;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Please enter a title for this task.');
      return;
    }
    if (isCustomCourse && !customCourseName.trim()) {
      setError('Please write a custom course name or choose None.');
      return;
    }
    if (!dueDate) {
      setError('Please choose a date and time.');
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
        courseId: courseId === NO_COURSE_VALUE || isCustomCourse ? '' : courseId,
        type,
        categoryLabel: categoryLabel.trim() || undefined,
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm pt-[var(--sat)] sm:p-4 animate-ios-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[calc(100dvh-var(--sat)-0.75rem)] sm:max-h-[90vh] flex flex-col bg-[#1F2127] text-white border border-white/10 rounded-t-[26px] sm:rounded-[22px] shadow-2xl overflow-hidden pb-[var(--sab)] sm:pb-0 animate-ios-sheet">
        <div className="sm:hidden w-10 h-1.5 bg-white/20 rounded-full mx-auto mt-2.5" aria-hidden="true" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.07]">
          <h2 id="task-modal-title" className="text-base font-semibold text-white">
            {initialTask ? 'Edit Task' : 'New Schedule Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task dialog"
            className="min-h-[38px] min-w-[38px] -mr-2 flex items-center justify-center rounded-full bg-white/[0.08] text-white/75 hover:bg-white/15 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div role="alert" className="px-3 py-2.5 text-xs font-medium text-[#FF8A8A] bg-[#FF3B30]/15 border border-[#FF3B30]/30 rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-white/70 mb-1.5">
              Title
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Morning journaling, Midterm II, Project brainstorm"
              className="w-full h-11 px-3.5 text-sm text-white placeholder:text-white/35 bg-[#15161B] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
            />
          </div>

          {/* Category Tag Chips */}
          <div>
            <span className="block text-xs font-medium text-white/70 mb-1.5">Category Tag</span>
            <div className="flex flex-wrap gap-1.5">
              {SCHEDULE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryLabel(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    categoryLabel === cat
                      ? 'bg-[#F26C4F] text-white'
                      : 'bg-white/[0.07] text-white/70 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="task-due" className="block text-xs font-medium text-white/70 mb-1.5">
                Date &amp; Time
              </label>
              <input
                id="task-due"
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-11 px-3 text-sm font-mono tabular-nums text-white bg-[#15161B] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F] [color-scheme:dark]"
              />
            </div>

            <div>
              <label htmlFor="task-type" className="block text-xs font-medium text-white/70 mb-1.5">
                Academic Type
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
                className="w-full h-11 px-3 text-sm text-white bg-[#15161B] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F] [color-scheme:dark]"
              >
                <option value="assignment">Task / Assignment</option>
                <option value="exam">Exam</option>
                <option value="project">Major Project</option>
                <option value="lab">Lab</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="task-course" className="block text-xs font-medium text-white/70 mb-1.5">
                Course (optional)
              </label>
              <select
                id="task-course"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full h-11 px-3 text-sm text-white bg-[#15161B] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F] [color-scheme:dark]"
              >
                <option value={NO_COURSE_VALUE}>None (Personal / General)</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} {c.code ? `(${c.code})` : ''}
                  </option>
                ))}
                <option value={CUSTOM_COURSE_VALUE}>+ New custom course...</option>
              </select>
              {isCustomCourse && (
                <input
                  id="task-custom-course"
                  type="text"
                  value={customCourseName}
                  onChange={(e) => setCustomCourseName(e.target.value)}
                  placeholder="Write custom course name"
                  className="mt-2 w-full h-11 px-3 text-sm text-white placeholder:text-white/35 bg-[#15161B] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
                />
              )}
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-white/70 mb-1.5">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full h-11 px-3 text-sm text-white bg-[#15161B] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F] [color-scheme:dark]"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center">
            <div>
              <label htmlFor="task-weight" className="block text-xs font-medium text-white/70 mb-1.5">
                Grade Weight % (optional)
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
                className="w-full h-11 px-3 text-sm font-mono tabular-nums text-white placeholder:text-white/35 bg-[#15161B] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F]"
              />
            </div>

            <label className="flex items-center gap-3 min-h-[44px] sm:mt-5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="w-4 h-4 rounded accent-[#F26C4F]"
              />
              <span className="text-sm text-white/80">Send push reminder</span>
            </label>
          </div>

          <div>
            <label htmlFor="task-notes" className="block text-xs font-medium text-white/70 mb-1.5">
              Notes (optional)
            </label>
            <textarea
              id="task-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Details, links, or checklist notes"
              className="w-full px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 bg-[#15161B] border border-white/10 rounded-xl focus:outline-none focus:border-[#F26C4F] resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/[0.07]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 text-sm font-medium text-white/80 bg-white/[0.08] rounded-xl hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#F26C4F] rounded-xl hover:bg-[#E25B3E] transition-colors whitespace-nowrap shrink-0"
            >
              {initialTask ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
