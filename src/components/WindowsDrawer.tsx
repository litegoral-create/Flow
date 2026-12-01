import { useEffect } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Download,
  Dumbbell,
  Moon,
  PlusCircle,
  RefreshCw,
  ShoppingCart,
  StickyNote,
  Sun,
  Trash2,
  X,
} from 'lucide-react';

export type WorkspaceWindow = 'today' | 'academic' | 'notes' | 'grocery' | 'gym';

interface WindowsDrawerProps {
  open: boolean;
  activeWindow: WorkspaceWindow;
  academicDueWeek: number;
  academicOverdue: number;
  academicCourses: number;
  notesTotal: number;
  notesPinned: number;
  groceryRemaining: number;
  groceryTotal: number;
  groceryPct: number;
  gymCompletedDays: number;
  gymTargetDays: number;
  gymCompletionPct: number;
  gymGoalReached: boolean;
  gymTotalExercises: number;
  googleConnected: boolean;
  alertsEnabled: boolean;
  alertsLeadHours: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSelectWindow: (win: WorkspaceWindow) => void;
  onOpenGoogleSync: () => void;
  onOpenAlerts: () => void;
  onExportIcs: () => void;
  onAddCourse: () => void;
  onResetData: () => void;
  onClose: () => void;
}

export function WindowsDrawer({
  open,
  activeWindow,
  academicDueWeek,
  academicOverdue,
  academicCourses,
  notesTotal,
  notesPinned,
  groceryRemaining,
  groceryTotal,
  groceryPct,
  gymCompletedDays,
  gymTargetDays,
  gymCompletionPct,
  gymGoalReached,
  gymTotalExercises,
  googleConnected,
  alertsEnabled,
  alertsLeadHours,
  theme,
  onToggleTheme,
  onSelectWindow,
  onOpenGoogleSync,
  onOpenAlerts,
  onExportIcs,
  onAddCourse,
  onResetData,
  onClose,
}: WindowsDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const choose = (win: WorkspaceWindow) => {
    onSelectWindow(win);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/55 backdrop-blur-sm animate-ios-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Workspaces and Settings"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[420px] max-h-[90dvh] sm:max-h-none sm:h-full bg-[#1F2127] text-white border-t sm:border-t-0 sm:border-l border-white/10 rounded-t-[28px] sm:rounded-t-none sm:rounded-l-[28px] shadow-2xl flex flex-col overflow-hidden animate-ios-sheet pt-2 sm:pt-[var(--sat)] pb-[var(--sab)]"
      >
        {/* Mobile Grab Handle */}
        <div className="sm:hidden w-10 h-1.5 bg-white/20 rounded-full mx-auto mb-2 shrink-0" />

        {/* Sheet Header */}
        <div className="px-5 py-3 flex items-center justify-between shrink-0">
          <h2 className="text-[20px] font-bold tracking-tight text-white">
            Windows &amp; Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Windows and Settings"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-white/80 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Sheet Content */}
        <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-6">
          {/* Chronological Schedule Home Shortcut */}
          <button
            type="button"
            onClick={() => choose('today')}
            className={`w-full min-h-[56px] obsidian-card px-4 py-3 flex items-center justify-between gap-3 active:scale-[0.98] transition-all ${
              activeWindow === 'today' ? 'ring-2 ring-[#F26C4F]' : 'hover:border-white/15'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#F26C4F] text-white flex items-center justify-center shrink-0">
                <CalendarDays className="w-4 h-4" />
              </span>
              <span className="text-left min-w-0">
                <span className="block text-[15px] font-semibold text-white">
                  Chronological Schedule
                </span>
                <span className="block text-xs text-white/55 truncate">
                  Today, Tomorrow &amp; Upcoming by time
                </span>
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-white/30 shrink-0" />
          </button>

          {/* Section 1: Workspace Folder Windows */}
          <div className="space-y-2.5">
            <h3 className="px-1 text-xs font-semibold text-white/55 tracking-wide uppercase">
              Workspace Windows
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <WindowTile
                active={activeWindow === 'academic'}
                iconBg="bg-[#3B82F6] text-white"
                icon={<BookOpen className="w-5 h-5" />}
                title="Academic"
                primary={`${academicDueWeek} due wk`}
                secondary={
                  academicOverdue > 0
                    ? `${academicOverdue} overdue`
                    : `${academicCourses} ${academicCourses === 1 ? 'course' : 'courses'}`
                }
                onClick={() => choose('academic')}
              />

              <WindowTile
                active={activeWindow === 'notes'}
                iconBg="bg-[#D9822B] text-white"
                icon={<StickyNote className="w-5 h-5" />}
                title="Notes"
                primary={`${notesTotal} ${notesTotal === 1 ? 'note' : 'notes'}`}
                secondary={`${notesPinned} pinned`}
                onClick={() => choose('notes')}
              />

              <WindowTile
                active={activeWindow === 'grocery'}
                iconBg="bg-[#2E9D5B] text-white"
                icon={<ShoppingCart className="w-5 h-5" />}
                title="Grocery"
                primary={groceryTotal === 0 ? 'Empty' : `${groceryRemaining} left`}
                secondary={groceryTotal === 0 ? 'Tap to add' : `${groceryPct}% bought`}
                progressPct={groceryTotal > 0 ? groceryPct : undefined}
                progressColor="bg-[#34C759]"
                onClick={() => choose('grocery')}
              />

              <WindowTile
                active={activeWindow === 'gym'}
                iconBg={gymGoalReached ? 'bg-[#2E9D5B] text-white' : 'bg-[#635BFF] text-white'}
                icon={gymGoalReached ? <Award className="w-5 h-5" /> : <Dumbbell className="w-5 h-5" />}
                title="Gym"
                primary={
                  gymTotalExercises === 0
                    ? 'Set split'
                    : gymGoalReached
                    ? 'Goal met'
                    : `${gymCompletedDays}/${gymTargetDays} days`
                }
                secondary={gymTotalExercises === 0 ? 'Mon–Sun' : `${gymCompletionPct}% done`}
                progressPct={gymTotalExercises > 0 ? gymCompletionPct : undefined}
                progressColor={gymGoalReached ? 'bg-[#34C759]' : 'bg-[#F26C4F]'}
                onClick={() => choose('gym')}
              />
            </div>
          </div>

          {/* Section 2: iOS Grouped Settings */}
          <div className="space-y-2.5">
            <h3 className="px-1 text-xs font-semibold text-white/55 tracking-wide uppercase">
              Settings
            </h3>
            <div className="obsidian-card divide-y divide-white/[0.07] overflow-hidden">
              {/* Day / Dark Mode Switch */}
              <div className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3">
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 keep-white ${
                      theme === 'light'
                        ? 'bg-amber-500 text-white'
                        : 'bg-[#5E5CE6] text-white'
                    }`}
                  >
                    {theme === 'light' ? (
                      <Sun className="w-4 h-4" />
                    ) : (
                      <Moon className="w-4 h-4" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] text-white/95 leading-tight">
                      {theme === 'light' ? 'Day Mode' : 'Dark Mode'}
                    </span>
                    <span className="block text-[11px] text-white/50">
                      Switch between frosted day &amp; dark theme
                    </span>
                  </span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={theme === 'dark'}
                  aria-label={theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Dark Mode'}
                  onClick={onToggleTheme}
                  className={`relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full p-0.5 transition-colors ${
                    theme === 'dark' ? 'bg-[#F26C4F]' : 'bg-amber-400'
                  }`}
                >
                  <span
                    className={`inline-block h-[22px] w-[22px] rounded-full bg-white shadow-sm transition-transform duration-150 ${
                      theme === 'dark' ? 'translate-x-[20px]' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <SettingsRow
                iconBg="bg-[#3B82F6] text-white keep-white"
                icon={<RefreshCw className="w-4 h-4" />}
                label="Google Calendar Sync"
                value={googleConnected ? 'Connected' : 'Off'}
                valueAccent={googleConnected ? 'text-emerald-400 font-medium' : undefined}
                onClick={() => {
                  onClose();
                  onOpenGoogleSync();
                }}
              />
              <SettingsRow
                iconBg="bg-[#F26C4F] text-white"
                icon={<Bell className="w-4 h-4" />}
                label="Push Alerts"
                value={alertsEnabled ? `${alertsLeadHours}h before` : 'Off'}
                onClick={() => {
                  onClose();
                  onOpenAlerts();
                }}
              />
              <SettingsRow
                iconBg="bg-[#635BFF] text-white"
                icon={<PlusCircle className="w-4 h-4" />}
                label="Add Custom Course"
                onClick={() => {
                  onClose();
                  onAddCourse();
                }}
              />
              <SettingsRow
                iconBg="bg-[#2E9D5B] text-white"
                icon={<Download className="w-4 h-4" />}
                label="Export Schedule (.ics)"
                onClick={() => {
                  onClose();
                  onExportIcs();
                }}
              />
            </div>

            <div className="obsidian-card overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onResetData();
                }}
                className="w-full min-h-[48px] px-4 py-3 flex items-center gap-3 text-left text-[15px] font-medium text-[#FF6B6B] hover:bg-white/[0.04] transition-colors"
              >
                <span className="w-7 h-7 rounded-lg bg-[#FF6B6B]/15 text-[#FF6B6B] flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </span>
                <span>Clear All Local Data</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WindowTile({
  active,
  iconBg,
  icon,
  title,
  primary,
  secondary,
  progressPct,
  progressColor,
  onClick,
}: {
  active: boolean;
  iconBg: string;
  icon: React.ReactNode;
  title: string;
  primary: string;
  secondary: string;
  progressPct?: number;
  progressColor?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`obsidian-card p-4 text-left flex flex-col justify-between gap-3 active:scale-[0.97] transition-all ${
        active ? 'ring-2 ring-[#F26C4F]' : 'hover:border-white/15'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${iconBg}`}>
          {icon}
        </span>
        <ChevronRight className="w-4 h-4 text-white/30 mt-1 shrink-0" />
      </div>

      <div className="space-y-1 min-w-0">
        <div className="text-[15px] font-bold text-white truncate">{title}</div>
        <div className="text-xs font-semibold font-mono tabular-nums text-white/85 truncate">
          {primary}
        </div>
        <div className="text-[11px] text-white/50 font-mono tabular-nums truncate">
          {secondary}
        </div>
        {progressPct !== undefined && (
          <div className="pt-1">
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${progressColor ?? 'bg-[#F26C4F]'}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </button>
  );
}

function SettingsRow({
  iconBg,
  icon,
  label,
  value,
  valueAccent,
  onClick,
}: {
  iconBg: string;
  icon: React.ReactNode;
  label: string;
  value?: string;
  valueAccent?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors"
    >
      <span className="flex items-center gap-3 min-w-0">
        <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
          {icon}
        </span>
        <span className="text-[15px] text-white/95 truncate">{label}</span>
      </span>
      <span className="flex items-center gap-1.5 shrink-0">
        {value && (
          <span className={`text-[13px] tabular-nums ${valueAccent ?? 'text-white/50'}`}>
            {value}
          </span>
        )}
        <ChevronRight className="w-4 h-4 text-white/30" />
      </span>
    </button>
  );
}
