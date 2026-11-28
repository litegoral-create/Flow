import type { AcademicTask, Course, NotificationPrefs } from '../types/academic';
import { addDays, toDateKey } from '../utils/academic';

function offsetIso(base: Date, days: number, time: string): string {
  return `${toDateKey(addDays(base, days))}T${time}`;
}

export function createSeedData(now: Date = new Date()): {
  courses: Course[];
  tasks: AcademicTask[];
  notificationPrefs: NotificationPrefs;
} {
  const courses: Course[] = [
    {
      id: 'cs-320',
      code: 'CS 320',
      title: 'Design & Analysis of Algorithms',
      instructor: 'Dr. Hannah Lin',
      credits: 4,
      color: 'blue',
      meeting: {
        days: [1, 3, 5],
        startTime: '10:00',
        endTime: '11:15',
        location: 'Gates Hall 204',
      },
    },
    {
      id: 'math-240',
      code: 'MATH 240',
      title: 'Linear Algebra & Applications',
      instructor: 'Prof. Devon Patel',
      credits: 3,
      color: 'emerald',
      meeting: {
        days: [2, 4],
        startTime: '13:30',
        endTime: '14:45',
        location: 'Euler Center 110',
      },
    },
    {
      id: 'phys-210',
      code: 'PHYS 210',
      title: 'Modern Physics & Optics',
      instructor: 'Dr. Clara Novak',
      credits: 4,
      color: 'amber',
      meeting: {
        days: [1, 3],
        startTime: '14:00',
        endTime: '15:30',
        location: 'Maxwell Lab 302',
      },
    },
    {
      id: 'des-205',
      code: 'DES 205',
      title: 'Interaction Systems Studio',
      instructor: 'Prof. Marcus Reid',
      credits: 3,
      color: 'violet',
      meeting: {
        days: [2, 4],
        startTime: '10:30',
        endTime: '12:00',
        location: 'Design Annex 14',
      },
    },
    {
      id: 'hist-185',
      code: 'HIST 185',
      title: 'Science & Modern Society',
      instructor: 'Dr. Elena Morales',
      credits: 3,
      color: 'rose',
      meeting: {
        days: [5],
        startTime: '13:00',
        endTime: '15:30',
        location: 'Humanities 218',
      },
    },
  ];

  const tasks: AcademicTask[] = [
    {
      id: 'task-1',
      courseId: 'cs-320',
      title: 'Algorithms Midterm II (Dynamic Programming)',
      type: 'exam',
      dueDate: offsetIso(now, 1, '10:00'),
      priority: 'high',
      weight: 25,
      completed: false,
      reminderEnabled: true,
      notes: 'Covers DP, greedy proofs, and amortized analysis. Closed book, one cheat sheet allowed.',
    },
    {
      id: 'task-2',
      courseId: 'des-205',
      title: 'Mobile Navigation Prototype & Usability Report',
      type: 'project',
      dueDate: offsetIso(now, 3, '23:59'),
      priority: 'high',
      weight: 30,
      completed: false,
      reminderEnabled: true,
      notes: 'Submit Figma link + 5 participant test summaries.',
    },
    {
      id: 'task-3',
      courseId: 'math-240',
      title: 'Problem Set 7: Eigenvalues & Diagonalization',
      type: 'assignment',
      dueDate: offsetIso(now, 0, '23:59'),
      priority: 'medium',
      weight: 5,
      completed: false,
      reminderEnabled: true,
      notes: 'Sections 5.1 through 5.3, odd problems.',
    },
    {
      id: 'task-4',
      courseId: 'phys-210',
      title: 'Michelson Interferometer Lab Write-up',
      type: 'lab',
      dueDate: offsetIso(now, 2, '17:00'),
      priority: 'medium',
      weight: 10,
      completed: false,
      reminderEnabled: false,
      notes: 'Include uncertainty propagation table and wavelength plot.',
    },
    {
      id: 'task-5',
      courseId: 'hist-185',
      title: 'Primary Source Essay: Industrial Electrification',
      type: 'project',
      dueDate: offsetIso(now, 6, '18:00'),
      priority: 'high',
      weight: 20,
      completed: false,
      reminderEnabled: true,
      notes: '2,000 words with Chicago-style citations.',
    },
    {
      id: 'task-6',
      courseId: 'phys-210',
      title: 'Quantum Mechanics Quiz 4',
      type: 'exam',
      dueDate: offsetIso(now, 5, '14:00'),
      priority: 'high',
      weight: 15,
      completed: false,
      reminderEnabled: true,
      notes: '1D infinite well and tunneling probability.',
    },
    {
      id: 'task-7',
      courseId: 'cs-320',
      title: 'Graph Traversal Implementation (BFS/DFS)',
      type: 'assignment',
      dueDate: offsetIso(now, -1, '23:59'),
      priority: 'low',
      weight: 8,
      completed: true,
      reminderEnabled: false,
      notes: 'Passed all unit benchmarks.',
    },
    {
      id: 'task-8',
      courseId: 'math-240',
      title: 'Orthogonality Worksheet',
      type: 'assignment',
      dueDate: offsetIso(now, -2, '17:00'),
      priority: 'low',
      weight: 5,
      completed: true,
      reminderEnabled: false,
    },
  ];

  const notificationPrefs: NotificationPrefs = {
    enabled: true,
    examsAndProjectsOnly: true,
    leadHours: 48,
    dismissedAlertIds: [],
  };

  return { courses, tasks, notificationPrefs };
}
