import type { Timestamp } from 'firebase/firestore';

/* ------------------------------------------------------------------ */
/*  Shared analytics types                                            */
/* ------------------------------------------------------------------ */

export type RiskLevel = 'none' | 'low' | 'medium' | 'high';

export interface GradeSummary {
  assignmentId: string;
  assignmentTitle: string;
  classroomId: string;
  classroomName: string;
  dueDate: Date | null;
  score: number | null;
  maxPoints: number;
  percentage: number | null;
  released: boolean;
  submittedAt: Date | null;
  isLate: boolean;
}

export interface UpcomingDeadline {
  assignmentId: string;
  assignmentTitle: string;
  classroomId: string;
  classroomName: string;
  dueDate: Date;
  minutesUntilDeadline: number;
  status: 'upcoming' | 'due-soon' | 'overdue';
  submitted: boolean;
  isLate: boolean;
}

/* ------------------------------------------------------------------ */
/*  Reminder types                                                    */
/* ------------------------------------------------------------------ */

// Reminder offsets in minutes before a deadline
export const REMINDER_OFFSETS_MINUTES = [10080, 1440, 60, 30, 10] as const;

export type ReminderOffset = (typeof REMINDER_OFFSETS_MINUTES)[number];

export interface ReminderLabel {
  offset: ReminderOffset;
  label: string;
}

export const REMINDER_LABELS: ReminderLabel[] = [
  { offset: 10080, label: '1 week before' },
  { offset: 1440, label: '24 hours before' },
  { offset: 60, label: '1 hour before' },
  { offset: 30, label: '30 minutes before' },
  { offset: 10, label: '10 minutes before' },
];

export interface StudentReminderPreference {
  id: string; // `${classroomId}_${assignmentId}_${studentId}`
  classroomId: string;
  assignmentId: string;
  studentId: string;
  enabled: boolean;
  offsets: ReminderOffset[]; // subset of REMINDER_OFFSETS_MINUTES
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface SentReminderRecord {
  id: string; // `${preferenceId}_${offset}min`
  preferenceId: string;
  studentId: string;
  assignmentId: string;
  classroomId: string;
  offsetMinutes: ReminderOffset;
  sentAt: Timestamp | Date;
}

/* ------------------------------------------------------------------ */
/*  Student analytics                                                 */
/* ------------------------------------------------------------------ */

export interface StudentAnalytics {
  classroomId: string;
  classroomName: string;
  courseCode: string;
  sectionCode: string;
  totalAssignments: number;
  submittedAssignments: number;
  missedAssignments: number;
  lateAssignments: number;
  gradedAssignments: number;
  averageScore: number | null;
  averagePercentage: number | null;
  riskLevel: RiskLevel;
  riskReasons: string[];
  upcomingDeadlines: UpcomingDeadline[];
  recentGrades: GradeSummary[];
  gradeTrend: 'improving' | 'declining' | 'stable' | null;
}

/* ------------------------------------------------------------------ */
/*  Teacher analytics                                                 */
/* ------------------------------------------------------------------ */

export interface ScoreBucket {
  range: string; // e.g. "90-100", "80-89", "F"
  min: number;
  max: number;
  count: number;
  percentage: number;
}

export interface TeacherAssignmentAnalytics {
  assignmentId: string;
  assignmentTitle: string;
  classroomId: string;
  classroomName: string;
  dueDate: Date | null;
  totalStudents: number;
  submittedCount: number;
  gradedCount: number;
  pendingCount: number;
  averageScore: number | null;
  medianScore: number | null;
  minScore: number | null;
  maxScore: number | null;
  passRate: number | null; // percentage >= 60% (configurable)
  scoreDistribution: ScoreBucket[];
}

export interface AssignmentScorePoint {
  assignmentId: string;
  assignmentTitle: string;
  dueDate: Date | null;
  score: number | null;
  maxPoints: number;
  percentage: number | null;
  released: boolean;
}

export interface TeacherStudentPerformance {
  studentId: string;
  studentName: string;
  classroomId: string;
  classroomName: string;
  assignmentCount: number;
  gradedCount: number;
  averageScore: number | null;
  averagePercentage: number | null;
  trend: 'improving' | 'declining' | 'stable' | null;
  scores: AssignmentScorePoint[];
}

/* ------------------------------------------------------------------ */
/*  Classroom-level summary for teacher                               */
/* ------------------------------------------------------------------ */

export interface TeacherClassroomSummary {
  classroomId: string;
  classroomName: string;
  courseCode: string;
  sectionCode: string;
  totalStudents: number;
  totalAssignments: number;
  averageClassScore: number | null;
  atRiskStudents: string[]; // studentIds
  upcomingDeadlines: UpcomingDeadline[];
}

/* ------------------------------------------------------------------ */
/*  Input types                                                       */
/* ------------------------------------------------------------------ */

export interface ComputeStudentAnalyticsInput {
  classroomId: string;
  classroomName: string;
  courseCode: string;
  sectionCode: string;
  assignments: Array<{ id: string; title: string; dueDate?: Date | null; maxPoints?: number; status: string; allowLateSubmission: boolean }>;
  submissions: Array<{ id: string; assignmentId: string; studentId: string; status: string; grade?: number; maxPoints?: number; submittedAt?: Date | null; isLate?: boolean; isReleased: boolean }>;
}

export interface ComputeTeacherAssignmentAnalyticsInput {
  assignmentId: string;
  assignmentTitle: string;
  classroomId: string;
  classroomName: string;
  dueDate: Date | null;
  maxPoints: number | null;
  submissions: Array<{ studentId: string; studentName: string; grade?: number; maxPoints?: number; status: string; isReleased: boolean }>;
  totalEnrolledStudents: number;
}

export interface ComputeTeacherStudentPerformanceInput {
  studentId: string;
  studentName: string;
  classroomId: string;
  classroomName: string;
  assignments: Array<{ id: string; title: string; dueDate?: Date | null; maxPoints?: number }>;
  submissions: Array<{ assignmentId: string; grade?: number; maxPoints?: number; isReleased: boolean }>;
}

export interface ReminderCheckResult {
  shouldRemind: boolean;
  offsetMinutes: ReminderOffset | null;
  minutesUntilDeadline: number;
}
