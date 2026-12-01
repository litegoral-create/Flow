export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun ... 6 = Sat

export type CourseColor =
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'cyan';

export interface CourseMeeting {
  days: Weekday[];
  startTime: string; // HH:mm 24h
  endTime: string;   // HH:mm 24h
  location: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  instructor: string;
  credits: number;
  color: CourseColor;
  meeting: CourseMeeting;
}

export type TaskType = 'exam' | 'project' | 'assignment' | 'lab';
export type TaskPriority = 'high' | 'medium' | 'low';

export interface AcademicTask {
  id: string;
  courseId: string;
  title: string;
  type: TaskType;
  categoryLabel?: string;
  dueDate: string; // ISO string YYYY-MM-DDTHH:mm
  priority: TaskPriority;
  weight?: number; // percentage of grade
  completed: boolean;
  reminderEnabled: boolean;
  notes?: string;
  googleEventId?: string;
}

export interface NotificationPrefs {
  enabled: boolean;
  examsAndProjectsOnly: boolean;
  leadHours: number; // e.g. 24, 48, 72, or 2
  dismissedAlertIds: string[];
}

export interface PushAlert {
  id: string;
  taskId: string;
  title: string;
  subtitle: string;
  type: TaskType;
  dueLabel: string;
}

export interface GoogleCalendarMeta {
  id: string;
  summary: string;
  primary?: boolean;
  backgroundColor?: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  start: string; // ISO date or datetime
  end: string;
  location?: string;
  description?: string;
  allDay: boolean;
  htmlLink?: string;
}

export interface CalendarAgendaItem {
  id: string;
  kind: 'class' | 'task' | 'google';
  title: string;
  subtitle: string;
  dateKey: string; // YYYY-MM-DD
  timeLabel: string;
  sortTime: string;
  color: CourseColor | 'slate';
  task?: AcademicTask;
  course?: Course;
  googleEvent?: GoogleCalendarEvent;
}

export type ActiveTab = 'overview' | 'tasks' | 'calendar' | 'notes' | 'courses' | 'grocery' | 'gym';
