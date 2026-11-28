import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Plus, RefreshCw } from 'lucide-react';
import type { AcademicTask, Course, GoogleCalendarEvent } from '../types/academic';
import {
  addDays,
  buildMonthGrid,
  buildWeekDates,
  COURSE_SWATCH,
  getAgendaForDate,
  toDateKey,
  WEEKDAY_SHORT,
} from '../utils/academic';

interface CalendarViewProps {
  courses: Course[];
  tasks: AcademicTask[];
  googleEvents: GoogleCalendarEvent[];
  googleConnected: boolean;
  googleBusy: boolean;
  onEditTask: (task: AcademicTask) => void;
  onAddTaskOnDate: (dateKey: string) => void;
  onOpenGoogleSync: () => void;
  onRefreshGoogle: () => void;
  onDownloadIcs: () => void;
}

export function CalendarView({
  courses,
  tasks,
  googleEvents,
  googleConnected,
  googleBusy,
  onEditTask,
  onAddTaskOnDate,
  onOpenGoogleSync,
  onRefreshGoogle,
  onDownloadIcs,
}: CalendarViewProps) {
  const today = new Date();
  const todayKey = toDateKey(today);
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [cursorDate, setCursorDate] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate())
  );
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);

  const monthGrid = buildMonthGrid(cursorDate.getFullYear(), cursorDate.getMonth());
  const weekDates = buildWeekDates(cursorDate);
  const visibleDates = viewMode === 'month' ? monthGrid : weekDates;

  const selectedDate = (() => {
    const [y, m, d] = selectedKey.split('-').map(Number);
    return new Date(y, m - 1, d);
  })();
  const selectedAgenda = getAgendaForDate(selectedDate, courses, tasks, googleEvents);

  const stepPeriod = (dir: -1 | 1) => {
    if (viewMode === 'month') {
      setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() + dir, 1));
    } else {
      setCursorDate(addDays(cursorDate, dir * 7));
    }
  };

  const goToday = () => {
    const now = new Date();
    setCursorDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
    setSelectedKey(toDateKey(now));
  };

  const headingLabel =
    viewMode === 'month'
      ? cursorDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })
      : `${weekDates[0].toLocaleString('en-US', { month: 'short', day: 'numeric' })} – ${weekDates[6].toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <div className="space-y-4">
      {/* Calendar Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => stepPeriod(-1)}
              aria-label={viewMode === 'month' ? 'Previous month' : 'Previous week'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="min-h-[40px] px-3 text-xs font-medium text-slate-700 border-x border-slate-200 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepPeriod(1)}
              aria-label={viewMode === 'month' ? 'Next month' : 'Next week'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <h2 className="text-base sm:text-lg font-semibold text-slate-900 ml-1 whitespace-nowrap">
            {headingLabel}
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'month'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'week'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Week
            </button>
          </div>

          {googleConnected ? (
            <button
              type="button"
              onClick={onRefreshGoogle}
              disabled={googleBusy}
              className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${googleBusy ? 'animate-spin' : ''}`} />
              Refresh Cal
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenGoogleSync}
              className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
            >
              Connect Google Cal
            </button>
          )}

          <button
            type="button"
            onClick={onDownloadIcs}
            aria-label="Download .ics calendar file"
            className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">.ics</span>
          </button>
        </div>
      </div>

      {/* Calendar Grid + Day Agenda Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section
          aria-label="Semester calendar grid"
          className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70">
            {WEEKDAY_SHORT.map((day) => (
              <div
                key={day}
                className="py-2 text-center text-[11px] font-medium text-slate-500"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {visibleDates.map((cellDate) => {
              const key = toDateKey(cellDate);
              const isCurrentMonth = cellDate.getMonth() === cursorDate.getMonth();
              const isToday = key === todayKey;
              const isSelected = key === selectedKey;
              const dayItems = getAgendaForDate(cellDate, courses, tasks, googleEvents);
              const taskItems = dayItems.filter((i) => i.kind === 'task');
              const classItems = dayItems.filter((i) => i.kind === 'class');
              const gcalItems = dayItems.filter((i) => i.kind === 'google');

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedKey(key)}
                  aria-label={`${cellDate.toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })}, ${dayItems.length} items`}
                  aria-pressed={isSelected}
                  className={`text-left p-1.5 sm:p-2 transition-colors flex flex-col justify-between ${
                    viewMode === 'week' ? 'min-h-[150px] sm:min-h-[210px]' : 'min-h-[72px] sm:min-h-[96px]'
                  } ${
                    isSelected
                      ? 'bg-blue-50/70 ring-1 ring-inset ring-blue-600'
                      : 'hover:bg-slate-50'
                  } ${viewMode === 'month' && !isCurrentMonth ? 'bg-slate-50/50 text-slate-400' : ''}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-mono tabular-nums inline-flex items-center justify-center w-6 h-6 rounded-md ${
                        isToday
                          ? 'bg-blue-600 text-white font-semibold'
                          : isSelected
                          ? 'text-blue-700 font-semibold'
                          : 'text-slate-700'
                      }`}
                    >
                      {cellDate.getDate()}
                    </span>
                    {dayItems.length > 0 && (
                      <span className="text-[10px] font-mono tabular-nums text-slate-400 hidden sm:inline">
                        {dayItems.length}
                      </span>
                    )}
                  </div>

                  {/* Mobile compact color bars */}
                  <div className="flex sm:hidden items-center gap-0.5 mt-1 flex-wrap">
                    {taskItems.slice(0, 3).map((item) => (
                      <span
                        key={item.id}
                        className={`w-1.5 h-1.5 rounded-[1px] ${
                          item.color === 'slate' ? 'bg-slate-500' : COURSE_SWATCH[item.color]
                        }`}
                      />
                    ))}
                    {classItems.length > 0 && (
                      <span className="w-1.5 h-1.5 rounded-[1px] bg-slate-300" />
                    )}
                    {gcalItems.length > 0 && (
                      <span className="w-1.5 h-1.5 rounded-[1px] bg-emerald-600" />
                    )}
                  </div>

                  {/* Desktop item preview lines (prioritize deadlines & Google events over recurring lectures) */}
                  <div className="hidden sm:flex flex-col gap-1 mt-1.5 w-full overflow-hidden">
                    {(viewMode === 'month'
                      ? [...dayItems].sort((a, b) => {
                          const rank = { task: 0, google: 1, class: 2 } as const;
                          return rank[a.kind] - rank[b.kind];
                        })
                      : dayItems
                    )
                      .slice(0, viewMode === 'week' ? 6 : 2)
                      .map((item) => (
                        <div
                          key={item.id}
                          className={`flex items-center gap-1 text-[11px] leading-tight truncate ${
                            item.kind === 'task' ? 'font-medium text-slate-900' : 'text-slate-600'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-[1px] shrink-0 ${
                              item.kind === 'google'
                                ? 'bg-emerald-600'
                                : item.color === 'slate'
                                ? 'bg-slate-400'
                                : COURSE_SWATCH[item.color]
                            }`}
                          />
                          <span className={`truncate ${item.task?.completed ? 'line-through text-slate-400' : ''}`}>
                            {item.kind === 'class' ? item.course?.code : item.title}
                          </span>
                        </div>
                      ))}
                    {dayItems.length > (viewMode === 'week' ? 6 : 2) && (
                      <span className="text-[10px] text-slate-500 font-mono">
                        +{dayItems.length - (viewMode === 'week' ? 6 : 2)} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Day Agenda */}
        <aside
          aria-label="Selected day agenda"
          className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900 truncate">
                {selectedDate.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </h3>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {selectedAgenda.length} scheduled {selectedAgenda.length === 1 ? 'item' : 'items'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onAddTaskOnDate(selectedKey)}
              className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Due
            </button>
          </div>

          {selectedAgenda.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-slate-600">No lectures, deadlines, or synced events on this day.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {selectedAgenda.map((item) => (
                <li key={item.id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-[2px] mt-1.5 shrink-0 ${
                          item.kind === 'google'
                            ? 'bg-emerald-600'
                            : item.color === 'slate'
                            ? 'bg-slate-400'
                            : COURSE_SWATCH[item.color]
                        }`}
                      />
                      <div className="min-w-0">
                        {item.task ? (
                          <button
                            type="button"
                            onClick={() => onEditTask(item.task!)}
                            className={`text-left text-sm font-medium hover:text-blue-600 transition-colors ${
                              item.task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                            }`}
                          >
                            {item.title}
                          </button>
                        ) : (
                          <div className="text-sm font-medium text-slate-900">{item.title}</div>
                        )}
                        <div className="text-xs text-slate-500 mt-0.5">{item.subtitle}</div>
                      </div>
                    </div>

                    <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
                      {item.timeLabel}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
