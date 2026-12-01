import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import {
  Bell,
  BookOpen,
  Calendar as CalendarIcon,
  CheckSquare,
  ChevronLeft,
  Dumbbell,
  LayoutDashboard,
  LayoutGrid,
  Plus,
  ShoppingCart,
  StickyNote,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AcademicTask,
  Course,
  CourseColor,
  GoogleCalendarEvent,
  GoogleCalendarMeta,
  NotificationPrefs,
  PushAlert,
  TaskType,
} from './types/academic';
import {
  addDays,
  computeDashboardMetrics,
  evaluateDueAlerts,
  generateICSExport,
} from './utils/academic';
import {
  getAccessToken,
  initGoogleAuth,
  resolveGoogleRedirectResult,
  signInWithGoogleCalendar,
  signOutGoogle,
} from './services/googleAuth';
import {
  deleteGoogleCalendarEvent,
  fetchGoogleCalendarEvents,
  listGoogleCalendars,
  upsertGoogleCalendarTask,
} from './services/googleCalendar';
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  triggerBrowserNotification,
  type BrowserNotificationPermission,
} from './services/notifications';
import type { NotesStoreState } from './types/notes';
import type { LifestyleState } from './types/lifestyle';
import {
  computeGrocerySummary,
  computeGymWeekStats,
  createEmptyLifestyleState,
  getIsoWeekKey,
} from './utils/lifestyle';
import { createSuggestedScheduleTasks } from './utils/timeline';
import { TodayTimelineView } from './components/TodayTimelineView';
import { WindowsDrawer, type WorkspaceWindow } from './components/WindowsDrawer';
import { OverviewView } from './components/OverviewView';
import { TasksView } from './components/TasksView';
import { CalendarView } from './components/CalendarView';
import { CoursesView } from './components/CoursesView';
import { NotesView } from './components/NotesView';
import { GroceryView } from './components/GroceryView';
import { GymView } from './components/GymView';
import { TaskModal } from './components/TaskModal';
import { CourseModal } from './components/CourseModal';
import { SyncAlertsModal } from './components/SyncAlertsModal';
import { ConfirmModal } from './components/ConfirmModal';

const STORAGE_KEY = 'flow_academic_state_v3';
const LEGACY_STORAGE_KEY = 'flow_academic_state_v2';
const NOTES_STORAGE_KEY = 'flow_academic_notes_v1';
const LIFESTYLE_STORAGE_KEY = 'flow_academic_lifestyle_v1';
const THEME_STORAGE_KEY = 'flow_theme_v1';
const COURSE_COLORS: CourseColor[] = ['blue', 'emerald', 'amber', 'rose', 'violet', 'cyan'];

interface PersistedState {
  courses: Course[];
  tasks: AcademicTask[];
  notificationPrefs: NotificationPrefs;
}

function createEmptyState(includeSuggested = false): PersistedState {
  return {
    courses: [],
    tasks: includeSuggested ? createSuggestedScheduleTasks(new Date()) : [],
    notificationPrefs: {
      enabled: true,
      examsAndProjectsOnly: true,
      leadHours: 48,
      dismissedAlertIds: [],
    },
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.courses) && Array.isArray(parsed.tasks) && parsed.notificationPrefs) {
        return {
          courses: parsed.courses,
          tasks:
            parsed.tasks.length > 0
              ? parsed.tasks
              : localStorage.getItem(STORAGE_KEY)
              ? parsed.tasks
              : createSuggestedScheduleTasks(new Date()),
          notificationPrefs: parsed.notificationPrefs,
        };
      }
    }
  } catch {
    // Fallback to suggested schedule
  }
  return createEmptyState(true);
}

interface ConfirmDialogState {
  title: string;
  description: string;
  items?: string[];
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  action: () => Promise<void> | void;
}

function createEmptyNotesState(): NotesStoreState {
  return {
    notes: [],
    folders: [],
    autoSortChecked: true,
  };
}

function loadInitialNotesState(): NotesStoreState {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NotesStoreState>;
      if (Array.isArray(parsed.notes) && Array.isArray(parsed.folders)) {
        return {
          notes: parsed.notes,
          folders: parsed.folders,
          autoSortChecked: parsed.autoSortChecked ?? true,
        };
      }
    }
  } catch {
    // Fallback to empty notes state
  }
  return createEmptyNotesState();
}

function loadInitialLifestyleState(): LifestyleState {
  try {
    const raw = localStorage.getItem(LIFESTYLE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LifestyleState>;
      const fallback = createEmptyLifestyleState();
      if (Array.isArray(parsed.groceries) && parsed.gym?.routines) {
        return {
          groceries: parsed.groceries,
          gym: {
            routines: { ...fallback.gym.routines, ...parsed.gym.routines },
            weeklyGoal: parsed.gym.weeklyGoal ?? fallback.gym.weeklyGoal,
            completionsByWeek: parsed.gym.completionsByWeek ?? {},
          },
        };
      }
    }
  } catch {
    // Fallback to empty lifestyle state
  }
  return createEmptyLifestyleState();
}

type AcademicSubTab = 'overview' | 'tasks' | 'calendar' | 'courses';

const ACADEMIC_SUB_TABS: Array<{
  id: AcademicSubTab;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Overview', icon: LayoutDashboard },
  { id: 'tasks', label: 'Assignments', mobileLabel: 'Tasks', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', mobileLabel: 'Calendar', icon: CalendarIcon },
  { id: 'courses', label: 'Courses', mobileLabel: 'Courses', icon: BookOpen },
];

const WINDOW_SWITCHER_ITEMS: Array<{
  id: Exclude<WorkspaceWindow, 'today'>;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'academic', label: 'Academic', icon: BookOpen },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'grocery', label: 'Grocery', icon: ShoppingCart },
  { id: 'gym', label: 'Gym', icon: Dumbbell },
];

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const initialNotes = useMemo(() => loadInitialNotesState(), []);
  const initialLifestyle = useMemo(() => loadInitialLifestyleState(), []);
  const [courses, setCourses] = useState<Course[]>(initial.courses);
  const [tasks, setTasks] = useState<AcademicTask[]>(initial.tasks);
  const [notesState, setNotesState] = useState<NotesStoreState>(initialNotes);
  const [lifestyleState, setLifestyleState] = useState<LifestyleState>(initialLifestyle);
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>(
    initial.notificationPrefs
  );
  const [activeWindow, setActiveWindow] = useState<WorkspaceWindow>('today');
  const [academicTab, setAcademicTab] = useState<AcademicSubTab>('overview');
  const [windowsDrawerOpen, setWindowsDrawerOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
    if (Capacitor.isNativePlatform()) {
      SystemBars.setStyle({
        style: theme === 'light' ? SystemBarsStyle.Light : SystemBarsStyle.Dark,
      }).catch(() => {
        // Ignore on unsupported platforms
      });
    }
  }, [theme]);

  // Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<AcademicTask | null>(null);
  const [defaultTaskDate, setDefaultTaskDate] = useState<string | undefined>(undefined);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncModalSection, setSyncModalSection] = useState<'google' | 'alerts'>('google');
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Google Calendar live state (in-memory only for tokens & fetched events)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [calendars, setCalendars] = useState<GoogleCalendarMeta[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>('primary');
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEvent[]>([]);
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);

  // Push alerts state
  const [browserPermission, setBrowserPermission] = useState<BrowserNotificationPermission>(() =>
    getBrowserNotificationPermission()
  );
  const [activeAlerts, setActiveAlerts] = useState<PushAlert[]>([]);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  const showFeedback = useCallback((msg: string) => {
    setFeedbackMessage(msg);
  }, []);

  useEffect(() => {
    if (!feedbackMessage) return;
    const t = window.setTimeout(() => setFeedbackMessage(null), 4000);
    return () => window.clearTimeout(t);
  }, [feedbackMessage]);

  // Persist academic data locally (never tokens)
  useEffect(() => {
    try {
      const state: PersistedState = { courses, tasks, notificationPrefs };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [courses, tasks, notificationPrefs]);

  // Persist notes locally
  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notesState));
    } catch {
      // Ignore storage quota errors
    }
  }, [notesState]);

  // Persist grocery & gym data locally
  useEffect(() => {
    try {
      localStorage.setItem(LIFESTYLE_STORAGE_KEY, JSON.stringify(lifestyleState));
    } catch {
      // Ignore storage quota errors
    }
  }, [lifestyleState]);

  // Initialize Firebase Auth listener & resolve any pending redirect login (Android APK / mobile browser)
  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (user) => {
        setGoogleUser(user);
        setGoogleConnected(true);
      },
      () => {
        setGoogleUser(null);
        setGoogleConnected(false);
        setCalendars([]);
        setGoogleEvents([]);
      }
    );

    let cancelled = false;
    (async () => {
      try {
        const redirectResult = await resolveGoogleRedirectResult();
        if (cancelled || !redirectResult) return;
        setGoogleBusy(true);
        setGoogleError(null);
        setGoogleUser(redirectResult.user);
        setGoogleConnected(true);
        const list = await listGoogleCalendars(redirectResult.accessToken);
        if (cancelled) return;
        setCalendars(list);
        const primary = list.find((c) => c.primary)?.id ?? list[0]?.id ?? 'primary';
        setSelectedCalendarId(primary);
        const now = new Date();
        const events = await fetchGoogleCalendarEvents(
          redirectResult.accessToken,
          primary,
          addDays(now, -30),
          addDays(now, 90)
        );
        if (cancelled) return;
        setGoogleEvents(events);
        setLastSyncedLabel(
          new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        );
        showFeedback('Connected to Google Calendar.');
      } catch (err: unknown) {
        if (!cancelled) {
          setGoogleError(err instanceof Error ? err.message : 'Google sign-in failed.');
        }
      } finally {
        if (!cancelled) setGoogleBusy(false);
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [showFeedback]);

  // Push notification evaluation loop
  useEffect(() => {
    const checkAlerts = () => {
      const due = evaluateDueAlerts(tasks, courses, notificationPrefs, new Date());
      setActiveAlerts(due);
      for (const alert of due) {
        if (!notifiedIdsRef.current.has(alert.id)) {
          notifiedIdsRef.current.add(alert.id);
          triggerBrowserNotification(alert.title, `${alert.subtitle} (${alert.dueLabel})`);
        }
      }
    };
    checkAlerts();
    const interval = window.setInterval(checkAlerts, 30000);
    return () => window.clearInterval(interval);
  }, [tasks, courses, notificationPrefs]);

  const pullGoogleEvents = useCallback(
    async (calId?: string) => {
      const token = getAccessToken();
      if (!token) {
        setGoogleConnected(false);
        setGoogleError('Please sign in with Google to refresh calendar events.');
        return;
      }
      const targetId = calId || selectedCalendarId || 'primary';
      setGoogleBusy(true);
      setGoogleError(null);
      try {
        const now = new Date();
        const events = await fetchGoogleCalendarEvents(
          token,
          targetId,
          addDays(now, -30),
          addDays(now, 90)
        );
        setGoogleEvents(events);
        setLastSyncedLabel(
          new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        );
      } catch (err: unknown) {
        setGoogleError(err instanceof Error ? err.message : 'Unable to fetch Google Calendar events.');
      } finally {
        setGoogleBusy(false);
      }
    },
    [selectedCalendarId]
  );

  const handleGoogleSignIn = async () => {
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      const result = await signInWithGoogleCalendar();
      // When signInWithRedirect starts (Android APK or popup-blocked mobile browser), page navigates away
      if (!result) return;
      const { user, accessToken } = result;
      setGoogleUser(user);
      setGoogleConnected(true);
      const list = await listGoogleCalendars(accessToken);
      setCalendars(list);
      const primary = list.find((c) => c.primary)?.id ?? list[0]?.id ?? 'primary';
      setSelectedCalendarId(primary);
      await pullGoogleEvents(primary);
      showFeedback('Connected to Google Calendar.');
    } catch (err: unknown) {
      setGoogleError(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogle();
    setGoogleUser(null);
    setGoogleConnected(false);
    setCalendars([]);
    setGoogleEvents([]);
    setLastSyncedLabel(null);
    showFeedback('Disconnected from Google Calendar.');
  };

  const selectedCalendarName =
    calendars.find((c) => c.id === selectedCalendarId)?.summary || 'Primary Calendar';

  // Single task sync (with mandatory explicit confirmation dialog before mutating Google Calendar)
  const requestSyncSingleTask = (task: AcademicTask) => {
    if (!googleConnected || !getAccessToken()) {
      setSyncModalSection('google');
      setSyncModalOpen(true);
      return;
    }
    const course = courses.find((c) => c.id === task.courseId);
    const isUpdate = Boolean(task.googleEventId);
    setConfirmState({
      title: isUpdate ? 'Update Google Calendar Event?' : 'Push Deadline to Google Calendar?',
      description: isUpdate
        ? `Update "${task.title}" on "${selectedCalendarName}" with its latest date, notes, and reminder settings?`
        : `Add "${task.title}" to "${selectedCalendarName}" with automatic reminders?`,
      items: [`${course?.title ?? 'Course'} — ${task.title}`],
      confirmLabel: isUpdate ? 'Update Event' : 'Push to Calendar',
      tone: 'primary',
      action: async () => {
        const token = getAccessToken();
        if (!token) throw new Error('Session expired. Please sign in again.');
        const eventId = await upsertGoogleCalendarTask(token, selectedCalendarId, task, course);
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? { ...t, googleEventId: eventId } : t))
        );
        await pullGoogleEvents(selectedCalendarId);
        showFeedback(isUpdate ? 'Updated event in Google Calendar.' : 'Pushed deadline to Google Calendar.');
      },
    });
  };

  // Bulk push pending tasks (with mandatory confirmation dialog listing all affected items)
  const requestBulkPushPending = () => {
    if (!googleConnected || !getAccessToken()) {
      setSyncModalSection('google');
      setSyncModalOpen(true);
      return;
    }
    const unsynced = tasks.filter((t) => !t.completed && !t.googleEventId);
    if (unsynced.length === 0) {
      showFeedback('All pending deadlines are already synced.');
      return;
    }
    const courseMap = new Map(courses.map((c) => [c.id, c]));
    setConfirmState({
      title: `Push ${unsynced.length} Pending Deadlines to Google Calendar?`,
      description: `This will create ${unsynced.length} new event(s) in "${selectedCalendarName}" with popup reminders.`,
      items: unsynced.map((t) => `${courseMap.get(t.courseId)?.title ?? 'Course'} — ${t.title}`),
      confirmLabel: `Push ${unsynced.length} Event${unsynced.length === 1 ? '' : 's'}`,
      tone: 'primary',
      action: async () => {
        const token = getAccessToken();
        if (!token) throw new Error('Session expired. Please sign in again.');
        const updates = new Map<string, string>();
        for (const t of unsynced) {
          const id = await upsertGoogleCalendarTask(
            token,
            selectedCalendarId,
            t,
            courseMap.get(t.courseId)
          );
          updates.set(t.id, id);
        }
        setTasks((prev) =>
          prev.map((t) => (updates.has(t.id) ? { ...t, googleEventId: updates.get(t.id) } : t))
        );
        await pullGoogleEvents(selectedCalendarId);
        showFeedback(`Synced ${updates.size} deadlines to Google Calendar.`);
      },
    });
  };

  // Task CRUD (supports writing a custom course name directly inline)
  const handleSaveTask = (
    data: Omit<AcademicTask, 'id'> & { id?: string },
    customCourseName?: string
  ) => {
    let resolvedCourseId = data.courseId;

    if (customCourseName) {
      const normalized = customCourseName.trim();
      const existing = courses.find(
        (c) =>
          c.title.toLowerCase() === normalized.toLowerCase() ||
          c.code.toLowerCase() === normalized.toLowerCase()
      );
      if (existing) {
        resolvedCourseId = existing.id;
      } else {
        const newCourseId = `course-${Date.now()}`;
        const code = normalized
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 4)
          .toUpperCase();
        const newCourse: Course = {
          id: newCourseId,
          code: code || 'CRS',
          title: normalized,
          instructor: 'TBA',
          credits: 3,
          color: COURSE_COLORS[courses.length % COURSE_COLORS.length],
          meeting: {
            days: [],
            startTime: '09:00',
            endTime: '10:00',
            location: 'Room TBA',
          },
        };
        setCourses((prev) => [...prev, newCourse]);
        resolvedCourseId = newCourseId;
      }
    }

    const nextTaskData = { ...data, courseId: resolvedCourseId };

    if (nextTaskData.id) {
      setTasks((prev) =>
        prev.map((t) => (t.id === nextTaskData.id ? { ...t, ...nextTaskData, id: nextTaskData.id } : t))
      );
      showFeedback('Deadline updated.');
    } else {
      const id = `task-${Date.now()}`;
      setTasks((prev) => [{ ...nextTaskData, id }, ...prev]);
      showFeedback('Deadline added.');
    }
    setTaskModalOpen(false);
    setEditingTask(null);
    setDefaultTaskDate(undefined);
  };

  const handleQuickAddTask = (
    title: string,
    dueDateIso: string,
    type: TaskType,
    categoryLabel?: string
  ) => {
    const newTask: AcademicTask = {
      id: `task-${Date.now()}`,
      courseId: '',
      title,
      type,
      categoryLabel,
      dueDate: dueDateIso,
      priority: 'medium',
      completed: false,
      reminderEnabled: true,
    };
    setTasks((prev) => [newTask, ...prev]);
    showFeedback('Task added.');
  };

  const handleToggleComplete = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const requestDeleteTask = (task: AcademicTask) => {
    const syncedAndConnected = Boolean(task.googleEventId && googleConnected && getAccessToken());
    setConfirmState({
      title: 'Delete Deadline?',
      description: syncedAndConnected
        ? `Remove "${task.title}" from your dashboard and delete its linked event from "${selectedCalendarName}"?`
        : `Remove "${task.title}" from your semester dashboard? This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
      action: async () => {
        if (syncedAndConnected && task.googleEventId) {
          const token = getAccessToken();
          if (token) {
            await deleteGoogleCalendarEvent(token, selectedCalendarId, task.googleEventId);
            await pullGoogleEvents(selectedCalendarId);
          }
        }
        setTasks((prev) => prev.filter((t) => t.id !== task.id));
        showFeedback('Deadline deleted.');
      },
    });
  };

  // Course CRUD
  const handleSaveCourse = (data: Omit<Course, 'id'> & { id?: string }) => {
    if (data.id) {
      setCourses((prev) => prev.map((c) => (c.id === data.id ? { ...c, ...data, id: data.id } : c)));
      showFeedback('Course updated.');
    } else {
      const id = `course-${Date.now()}`;
      setCourses((prev) => [...prev, { ...data, id }]);
      showFeedback('Course added.');
    }
    setCourseModalOpen(false);
    setEditingCourse(null);
  };

  const requestDeleteCourse = (course: Course) => {
    const linkedCount = tasks.filter((t) => t.courseId === course.id).length;
    setConfirmState({
      title: `Delete ${course.title}?`,
      description:
        linkedCount > 0
          ? `Deleting "${course.title}" will also remove ${linkedCount} linked assignment(s)/exam(s).`
          : `Remove "${course.title}" from your course schedule?`,
      confirmLabel: 'Delete Course',
      tone: 'danger',
      action: () => {
        setCourses((prev) => prev.filter((c) => c.id !== course.id));
        setTasks((prev) => prev.filter((t) => t.courseId !== course.id));
        showFeedback(`${course.title} removed.`);
      },
    });
  };

  // Push alerts helpers
  const handleRequestBrowserPermission = async () => {
    const perm = await requestBrowserNotificationPermission();
    setBrowserPermission(perm);
    if (perm === 'granted') {
      triggerBrowserNotification(
        'Flow Academic Alerts Enabled',
        'You will receive push reminders for upcoming exams and major project due dates.'
      );
      showFeedback('Browser push notifications enabled.');
    }
  };

  const handleSendTestAlert = () => {
    const testAlert: PushAlert = {
      id: `test-${Date.now()}`,
      taskId: '',
      title: 'Exam Reminder: Upcoming Milestone Check',
      subtitle: 'Push alert preview · Lead time active',
      type: 'exam',
      dueLabel: 'Test notification',
    };
    triggerBrowserNotification(testAlert.title, testAlert.subtitle);
    setActiveAlerts((prev) => [testAlert, ...prev.filter((a) => !a.id.startsWith('test-'))]);
    setSyncModalOpen(false);
  };

  const handleDismissAlert = (alertId: string) => {
    setActiveAlerts((prev) => prev.filter((a) => a.id !== alertId));
    if (!alertId.startsWith('test-')) {
      setNotificationPrefs((prev) => ({
        ...prev,
        dismissedAlertIds: Array.from(new Set([...prev.dismissedAlertIds, alertId])),
      }));
    }
  };

  const handleDownloadIcs = () => {
    const ics = generateICSExport(tasks, courses);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'flow-academic-schedule.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showFeedback('Downloaded flow-academic-schedule.ics');
  };

  const requestResetData = () => {
    setConfirmState({
      title: 'Clear All Local Data?',
      description: 'This removes all courses, deadlines, notes, groceries, and gym routines saved on this device.',
      confirmLabel: 'Clear All',
      tone: 'danger',
      action: () => {
        const empty = createEmptyState();
        setCourses(empty.courses);
        setTasks(empty.tasks);
        setNotificationPrefs(empty.notificationPrefs);
        setNotesState(createEmptyNotesState());
        setLifestyleState(createEmptyLifestyleState());
        notifiedIdsRef.current.clear();
        setSyncModalOpen(false);
        showFeedback('All local data cleared.');
      },
    });
  };

  const executeConfirm = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.action();
      setConfirmState(null);
    } catch (err: unknown) {
      setGoogleError(err instanceof Error ? err.message : 'Action failed.');
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const openNewTask = (dateKey?: string) => {
    setEditingTask(null);
    setDefaultTaskDate(dateKey);
    setTaskModalOpen(true);
  };

  const openNewCourse = () => {
    setEditingCourse(null);
    setCourseModalOpen(true);
  };

  const openSyncModal = (section: 'google' | 'alerts') => {
    setSyncModalSection(section);
    setSyncModalOpen(true);
  };

  const now = new Date();
  const weekKey = getIsoWeekKey(now);
  const academicMetrics = useMemo(
    () => computeDashboardMetrics(tasks, courses, now),
    [tasks, courses]
  );
  const activeNotes = useMemo(
    () => notesState.notes.filter((n) => !n.deletedAt),
    [notesState.notes]
  );
  const notesPinnedCount = useMemo(
    () => activeNotes.filter((n) => n.pinned).length,
    [activeNotes]
  );
  const unsyncedPendingCount = tasks.filter((t) => !t.completed && !t.googleEventId).length;
  const grocerySummary = useMemo(
    () => computeGrocerySummary(lifestyleState.groceries),
    [lifestyleState.groceries]
  );
  const gymWeekStats = useMemo(
    () => computeGymWeekStats(lifestyleState.gym, weekKey),
    [lifestyleState.gym, weekKey]
  );

  const windowTitle =
    activeWindow === 'today'
      ? 'Flow'
      : activeWindow === 'academic'
      ? academicTab === 'overview'
        ? 'Academic'
        : academicTab === 'tasks'
        ? 'Assignments'
        : academicTab === 'calendar'
        ? 'Calendar'
        : 'Courses'
      : activeWindow === 'notes'
      ? 'Notes'
      : activeWindow === 'grocery'
      ? 'Grocery'
      : 'Gym';

  const showAcademicSidebar = activeWindow === 'academic';

  return (
    <div className="min-h-screen obsidian-canvas text-white flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar (only inside Academic Window) */}
      {showAcademicSidebar && (
        <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-[#1B1D23]/95 backdrop-blur-xl border-r border-white/[0.07] z-30">
          <div className="h-14 px-4 flex items-center justify-between border-b border-white/[0.06]">
            <button
              type="button"
              onClick={() => setActiveWindow('today')}
              className="min-h-[36px] px-2 -ml-1 inline-flex items-center gap-1 text-sm font-medium text-[#F26C4F] hover:bg-white/[0.07] rounded-xl transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Schedule</span>
            </button>
          </div>

          <nav aria-label="Academic navigation" className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
            <div className="space-y-1">
              <div className="px-3 pb-1 text-xs font-semibold text-white/45 uppercase tracking-wider">
                Academic
              </div>
              {ACADEMIC_SUB_TABS.map(({ id, label, icon: Icon }) => {
                const active = academicTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAcademicTab(id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full min-h-[42px] px-3 py-2 flex items-center gap-3 text-sm font-medium rounded-xl transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#F26C4F]/20 text-[#F26C4F]'
                        : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1 pt-3 border-t border-white/[0.07]">
              <div className="px-3 pb-1 text-xs font-semibold text-white/45 uppercase tracking-wider">
                Windows
              </div>
              {WINDOW_SWITCHER_ITEMS.filter((w) => w.id !== 'academic').map(
                ({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveWindow(id)}
                    className="w-full min-h-[40px] px-3 py-1.5 flex items-center gap-3 text-sm font-medium text-white/70 hover:bg-white/[0.06] hover:text-white rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                )
              )}
            </div>
          </nav>
        </aside>
      )}

      {/* Main Content Shell */}
      <div className={`flex-1 flex flex-col min-w-0 ${showAcademicSidebar ? 'lg:pl-60' : ''}`}>
        {/* Sub-Window Sticky Header (Hidden on Main Chronological Schedule so it matches the clean screenshot directly) */}
        {activeWindow !== 'today' && (
          <header className="sticky top-0 z-20 bg-[#22242B]/85 backdrop-blur-xl border-b border-white/[0.07] pt-[var(--sat)] pl-[var(--sal)] pr-[var(--sar)]">
            <div className="h-13 lg:h-14 max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveWindow('today')}
                  aria-label="Back to Chronological Schedule"
                  className={`min-h-[40px] px-2 -ml-2 inline-flex items-center gap-0.5 text-[15px] font-medium text-[#F26C4F] hover:bg-white/[0.07] rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                    showAcademicSidebar ? 'lg:hidden' : ''
                  }`}
                >
                  <ChevronLeft className="w-5 h-5" />
                  <span>Schedule</span>
                </button>

                <span className="text-[17px] font-bold tracking-tight text-white truncate">
                  {windowTitle}
                </span>
              </div>

              {/* Quick Desktop Window Switcher when inside Notes / Grocery / Gym */}
              {activeWindow !== 'academic' && (
                <div className="hidden md:flex items-center gap-1 obsidian-glass p-1 rounded-2xl">
                  {WINDOW_SWITCHER_ITEMS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveWindow(id)}
                      className={`h-8 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
                        activeWindow === id
                          ? 'bg-white/20 text-white shadow-xs'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 shrink-0">
                {activeWindow === 'academic' && (
                  <button
                    type="button"
                    onClick={() => openNewTask()}
                    aria-label="New Task or Deadline"
                    className="min-h-[38px] px-3 sm:px-3.5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-white bg-[#F26C4F] hover:bg-[#E25B3E] rounded-xl active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4 stroke-[2.4]" />
                    <span className="hidden sm:inline">Add</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setWindowsDrawerOpen(true)}
                  aria-label="Open Windows and Settings"
                  className="min-h-[38px] px-3 sm:px-3.5 inline-flex items-center gap-1.5 text-[13px] font-medium obsidian-glass text-white hover:bg-white/15 rounded-xl active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
                >
                  <LayoutGrid className="w-4 h-4 text-[#F26C4F]" />
                  <span>Windows</span>
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Main Workspace Container */}
        <main
          className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pl-[max(1rem,var(--sal))] pr-[max(1rem,var(--sar))] space-y-5 ${
            activeWindow === 'today'
              ? 'pt-[calc(0.75rem+var(--sat))] sm:pt-[calc(1.25rem+var(--sat))] pb-[calc(2rem+var(--sab))] lg:pb-8'
              : activeWindow === 'academic'
              ? 'py-4 sm:py-6 pb-[calc(5.25rem+var(--sab))] lg:pb-8'
              : 'py-4 sm:py-6 pb-[calc(2rem+var(--sab))] lg:pb-8'
          }`}
        >
          {/* Active Push Alerts Stack */}
          {activeAlerts.length > 0 && (
            <div aria-live="polite" className="space-y-2 max-w-2xl mx-auto">
              {activeAlerts.slice(0, 2).map((alert) => (
                <div
                  key={alert.id}
                  role="status"
                  className="obsidian-card px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Bell className="w-4 h-4 text-[#F26C4F] mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white leading-snug">
                        {alert.title}
                      </div>
                      <div className="text-xs text-white/60 mt-0.5">
                        {alert.subtitle} · {alert.dueLabel}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-1.5 shrink-0">
                    {alert.taskId && (
                      <button
                        type="button"
                        onClick={() => {
                          handleToggleComplete(alert.taskId);
                          handleDismissAlert(alert.id);
                        }}
                        className="min-h-[36px] px-3 py-1 text-xs font-semibold text-white keep-white bg-[#F26C4F] hover:bg-[#E25B3E] rounded-xl transition-colors whitespace-nowrap"
                      >
                        Mark Done
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDismissAlert(alert.id)}
                      aria-label={`Dismiss alert "${alert.title}"`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-white/55 hover:bg-white/10 hover:text-white transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Transient Action Feedback */}
          {feedbackMessage && (
            <div
              role="status"
              aria-live="polite"
              className="bg-[#141519]/95 border border-white/12 backdrop-blur-md text-white text-xs font-medium px-4 py-3 rounded-2xl shadow-lg flex items-center justify-between gap-3"
            >
              <span>{feedbackMessage}</span>
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                aria-label="Dismiss notification"
                className="text-white/60 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* HOME: Chronological Schedule */}
          {activeWindow === 'today' && (
            <TodayTimelineView
              tasks={tasks}
              courses={courses}
              onToggleComplete={handleToggleComplete}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onQuickAddTask={handleQuickAddTask}
              onOpenFullTaskModal={(dateKey) => openNewTask(dateKey)}
              onOpenWindowsDrawer={() => setWindowsDrawerOpen(true)}
              onOpenSettings={() => openSyncModal('google')}
            />
          )}

          {/* ACADEMIC WINDOW */}
          {activeWindow === 'academic' && academicTab === 'overview' && (
            <OverviewView
              courses={courses}
              tasks={tasks}
              onToggleComplete={handleToggleComplete}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onNewTask={() => openNewTask()}
              onAddCourse={openNewCourse}
              onNavigateTab={(tab) => setAcademicTab(tab)}
            />
          )}

          {activeWindow === 'academic' && academicTab === 'tasks' && (
            <TasksView
              courses={courses}
              tasks={tasks}
              googleConnected={googleConnected}
              onNewTask={() => openNewTask()}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onToggleComplete={handleToggleComplete}
              onDeleteTask={requestDeleteTask}
              onSyncTask={requestSyncSingleTask}
            />
          )}

          {activeWindow === 'academic' && academicTab === 'calendar' && (
            <CalendarView
              courses={courses}
              tasks={tasks}
              googleEvents={googleEvents}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onAddTaskOnDate={(dateKey) => openNewTask(dateKey)}
            />
          )}

          {activeWindow === 'academic' && academicTab === 'courses' && (
            <CoursesView
              courses={courses}
              tasks={tasks}
              onAddCourse={openNewCourse}
              onEditCourse={(c) => {
                setEditingCourse(c);
                setCourseModalOpen(true);
              }}
              onDeleteCourse={requestDeleteCourse}
            />
          )}

          {/* NOTES WINDOW */}
          {activeWindow === 'notes' && (
            <NotesView
              notes={notesState.notes}
              folders={notesState.folders}
              courses={courses}
              autoSortChecked={notesState.autoSortChecked}
              onChangeNotes={(updater) =>
                setNotesState((prev) => ({ ...prev, notes: updater(prev.notes) }))
              }
              onChangeFolders={(updater) =>
                setNotesState((prev) => ({ ...prev, folders: updater(prev.folders) }))
              }
              onToggleAutoSortChecked={() =>
                setNotesState((prev) => ({ ...prev, autoSortChecked: !prev.autoSortChecked }))
              }
              onShowFeedback={showFeedback}
            />
          )}

          {/* GROCERY WINDOW */}
          {activeWindow === 'grocery' && (
            <GroceryView
              items={lifestyleState.groceries}
              onChangeItems={(updater) =>
                setLifestyleState((prev) => ({
                  ...prev,
                  groceries: updater(prev.groceries),
                }))
              }
              onShowFeedback={showFeedback}
            />
          )}

          {/* GYM WINDOW */}
          {activeWindow === 'gym' && (
            <GymView
              gym={lifestyleState.gym}
              onChangeGym={(updater) =>
                setLifestyleState((prev) => ({
                  ...prev,
                  gym: updater(prev.gym),
                }))
              }
              onShowFeedback={showFeedback}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (only inside Academic Window) */}
      {activeWindow === 'academic' && (
        <nav
          aria-label="Academic mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#1B1D23]/92 backdrop-blur-xl border-t border-white/[0.08] pb-[var(--sab)] pl-[var(--sal)] pr-[var(--sar)]"
        >
          <div className="h-14 grid grid-cols-4">
            {ACADEMIC_SUB_TABS.map(({ id, mobileLabel, icon: Icon }) => {
              const active = academicTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAcademicTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                    active ? 'text-[#F26C4F]' : 'text-white/55 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span className="text-[11px] font-medium leading-none">{mobileLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Windows & Settings Slide Sheet */}
      <WindowsDrawer
        open={windowsDrawerOpen}
        activeWindow={activeWindow}
        academicDueWeek={academicMetrics.dueThisWeek}
        academicOverdue={academicMetrics.overdueCount}
        academicCourses={academicMetrics.activeCourses}
        notesTotal={activeNotes.length}
        notesPinned={notesPinnedCount}
        groceryRemaining={grocerySummary.remaining}
        groceryTotal={grocerySummary.total}
        groceryPct={grocerySummary.pct}
        gymCompletedDays={gymWeekStats.completedDays}
        gymTargetDays={gymWeekStats.targetDays}
        gymCompletionPct={gymWeekStats.completionPct}
        gymGoalReached={gymWeekStats.goalReached}
        gymTotalExercises={gymWeekStats.totalExercises}
        googleConnected={googleConnected}
        alertsEnabled={notificationPrefs.enabled}
        alertsLeadHours={notificationPrefs.leadHours}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onSelectWindow={(win) => setActiveWindow(win)}
        onOpenGoogleSync={() => openSyncModal('google')}
        onOpenAlerts={() => openSyncModal('alerts')}
        onExportIcs={handleDownloadIcs}
        onAddCourse={openNewCourse}
        onResetData={requestResetData}
        onClose={() => setWindowsDrawerOpen(false)}
      />

      {/* Modals */}
      <TaskModal
        open={taskModalOpen}
        courses={courses}
        initialTask={editingTask}
        defaultDateKey={defaultTaskDate}
        onSave={handleSaveTask}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
          setDefaultTaskDate(undefined);
        }}
      />

      <CourseModal
        open={courseModalOpen}
        initialCourse={editingCourse}
        onSave={handleSaveCourse}
        onClose={() => {
          setCourseModalOpen(false);
          setEditingCourse(null);
        }}
      />

      <SyncAlertsModal
        open={syncModalOpen}
        initialSection={syncModalSection}
        googleUser={googleUser}
        googleConnected={googleConnected}
        googleBusy={googleBusy}
        googleError={googleError}
        calendars={calendars}
        selectedCalendarId={selectedCalendarId}
        lastSyncedLabel={lastSyncedLabel}
        importedEventCount={googleEvents.length}
        unsyncedPendingCount={unsyncedPendingCount}
        onSelectCalendar={(id) => {
          setSelectedCalendarId(id);
          pullGoogleEvents(id);
        }}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        onPullGoogleEvents={() => pullGoogleEvents()}
        onRequestBulkPush={requestBulkPushPending}
        notificationPrefs={notificationPrefs}
        browserPermission={browserPermission}
        onUpdatePrefs={setNotificationPrefs}
        onRequestPermission={handleRequestBrowserPermission}
        onSendTestAlert={handleSendTestAlert}
        onDownloadIcs={handleDownloadIcs}
        onRequestResetData={requestResetData}
        onClose={() => setSyncModalOpen(false)}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        items={confirmState?.items}
        confirmLabel={confirmState?.confirmLabel ?? 'Confirm'}
        tone={confirmState?.tone}
        busy={confirmBusy}
        onConfirm={executeConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
