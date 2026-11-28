import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Course, CourseColor, Weekday } from '../types/academic';
import { COURSE_SWATCH, WEEKDAY_SHORT } from '../utils/academic';

const COLOR_OPTIONS: CourseColor[] = ['blue', 'emerald', 'amber', 'rose', 'violet', 'cyan'];
const DAY_OPTIONS: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

interface CourseModalProps {
  open: boolean;
  initialCourse: Course | null;
  onSave: (course: Omit<Course, 'id'> & { id?: string }) => void;
  onClose: () => void;
}

export function CourseModal({ open, initialCourse, onSave, onClose }: CourseModalProps) {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [instructor, setInstructor] = useState('');
  const [credits, setCredits] = useState('3');
  const [color, setColor] = useState<CourseColor>('blue');
  const [days, setDays] = useState<Weekday[]>([1, 3, 5]);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:15');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialCourse) {
      setCode(initialCourse.code);
      setTitle(initialCourse.title);
      setInstructor(initialCourse.instructor);
      setCredits(String(initialCourse.credits));
      setColor(initialCourse.color);
      setDays(initialCourse.meeting.days);
      setStartTime(initialCourse.meeting.startTime);
      setEndTime(initialCourse.meeting.endTime);
      setLocation(initialCourse.meeting.location);
    } else {
      setCode('');
      setTitle('');
      setInstructor('');
      setCredits('3');
      setColor('blue');
      setDays([1, 3, 5]);
      setStartTime('10:00');
      setEndTime('11:15');
      setLocation('');
    }
    setError('');
  }, [open, initialCourse]);

  if (!open) return null;

  const toggleDay = (d: Weekday) => {
    setDays((prev) =>
      prev.includes(d) ? prev.filter((item) => item !== d) : [...prev, d].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a course name.');
      return;
    }
    if (days.length === 0) {
      setError('Select at least one meeting day.');
      return;
    }
    if (endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }
    const parsedCredits = Number(credits);
    if (Number.isNaN(parsedCredits) || parsedCredits < 1 || parsedCredits > 12) {
      setError('Credits must be between 1 and 12.');
      return;
    }

    const cleanTitle = title.trim();
    const generatedCode =
      code.trim().toUpperCase() ||
      cleanTitle
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 4)
        .toUpperCase();

    onSave({
      id: initialCourse?.id,
      code: generatedCode,
      title: cleanTitle,
      instructor: instructor.trim() || 'TBA',
      credits: parsedCredits,
      color,
      meeting: {
        days,
        startTime,
        endTime,
        location: location.trim() || 'Room TBA',
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] pt-[var(--sat)] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[calc(100dvh-var(--sat)-0.75rem)] sm:max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl shadow-lg overflow-hidden pb-[var(--sab)] sm:pb-0">
        <div className="sm:hidden w-10 h-1 bg-slate-300 rounded-full mx-auto mt-2.5" aria-hidden="true" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 id="course-modal-title" className="text-base font-semibold text-slate-900">
            {initialCourse ? 'Edit Course' : 'Add Custom Course'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course dialog"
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="course-title" className="block text-xs font-medium text-slate-700 mb-1.5">
                Custom Course Name
              </label>
              <input
                id="course-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Organic Chemistry or Senior Thesis"
                className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="course-code" className="block text-xs font-medium text-slate-700 mb-1.5">
                Short Code (optional)
              </label>
              <input
                id="course-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g., CHEM 201"
                className="w-full h-11 px-3 text-sm font-mono text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="course-instructor" className="block text-xs font-medium text-slate-700 mb-1.5">
                Instructor
              </label>
              <input
                id="course-instructor"
                type="text"
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                placeholder="Dr. Sarah Kim"
                className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="course-credits" className="block text-xs font-medium text-slate-700 mb-1.5">
                Credits
              </label>
              <input
                id="course-credits"
                type="number"
                min={1}
                max={12}
                value={credits}
                onChange={(e) => setCredits(e.target.value)}
                className="w-full h-11 px-3 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">Meeting Days</span>
            <div className="grid grid-cols-7 gap-1.5">
              {DAY_OPTIONS.map((d) => {
                const active = days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    aria-pressed={active}
                    className={`min-h-[42px] text-xs font-medium rounded-lg border transition-colors ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {WEEKDAY_SHORT[d]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="course-start" className="block text-xs font-medium text-slate-700 mb-1.5">
                Start
              </label>
              <input
                id="course-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full h-11 px-3 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="course-end" className="block text-xs font-medium text-slate-700 mb-1.5">
                End
              </label>
              <input
                id="course-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full h-11 px-3 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="course-location" className="block text-xs font-medium text-slate-700 mb-1.5">
                Location
              </label>
              <input
                id="course-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Hall 204"
                className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">Color Marker</span>
            <div className="flex items-center gap-2.5">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Select ${c} course color`}
                  aria-pressed={color === c}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-all ${
                    color === c ? 'border-slate-900 ring-2 ring-slate-900/15' : 'border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-sm ${COURSE_SWATCH[c]}`} />
                </button>
              ))}
            </div>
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
              {initialCourse ? 'Save Course' : 'Add Course'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
