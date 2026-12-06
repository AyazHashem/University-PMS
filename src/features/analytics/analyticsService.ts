import type {
  AssignmentScorePoint,
  ComputeStudentAnalyticsInput,
  ComputeTeacherAssignmentAnalyticsInput,
  ComputeTeacherStudentPerformanceInput,
  GradeSummary,
  ReminderCheckResult,
  ReminderOffset,
  RiskLevel,
  ScoreBucket,
  StudentAnalytics,
  TeacherAssignmentAnalytics,
  TeacherClassroomSummary,
  TeacherStudentPerformance,
  UpcomingDeadline,
} from './types';
import {
  REMINDER_LABELS,
  REMINDER_OFFSETS_MINUTES,
  type StudentReminderPreference,
} from './types';
import { toJsDate } from '../../shared/utils/date';

/* ------------------------------------------------------------------ */
/*  Re-export reminder constants for consumers                        */
/* ------------------------------------------------------------------ */

export { REMINDER_LABELS, REMINDER_OFFSETS_MINUTES };
export type { StudentReminderPreference };

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

const now = () => new Date();

const minutesBetween = (earlier: Date, later: Date) =>
  (later.getTime() - earlier.getTime()) / (1000 * 60);

const riskThresholds = {
  low: 70,
  medium: 50,
} as const;

/* ------------------------------------------------------------------ */
/*  Deadline computation                                              */
/* ------------------------------------------------------------------ */

export const computeUpcomingDeadlines = (
  assignments: NonNullable<ComputeStudentAnalyticsInput['assignments']>,
  submissions: NonNullable<ComputeStudentAnalyticsInput['submissions']>,
): UpcomingDeadline[] => {
  const deadlines: UpcomingDeadline[] = [];

  for (const assignment of assignments) {
    if (!assignment.dueDate) continue;

    const dueDate = toJsDate(assignment.dueDate);
    if (!dueDate) continue;

    const submission = submissions.find((s) => s.assignmentId === assignment.id);
    const submitted = Boolean(submission);
    const isLate = Boolean(submission?.isLate);
    const mins = minutesBetween(now(), dueDate);

    let status: UpcomingDeadline['status'];
    if (mins < 0) status = 'overdue';
    else if (mins <= 60) status = 'due-soon';
    else status = 'upcoming';

    deadlines.push({
      assignmentId: assignment.id,
      assignmentTitle: assignment.title,
      classroomId: '',
      classroomName: '',
      dueDate,
      minutesUntilDeadline: Math.round(mins),
      status,
      submitted,
      isLate,
    });
  }

  deadlines.sort((a, b) => a.minutesUntilDeadline - b.minutesUntilDeadline);
  return deadlines;
};

/* ------------------------------------------------------------------ */
/*  Student analytics                                                 */
/* ------------------------------------------------------------------ */

export const computeStudentAnalytics = (
  input: ComputeStudentAnalyticsInput
): StudentAnalytics => {
  const {
    classroomId,
    classroomName,
    courseCode,
    sectionCode,
    assignments,
    submissions,
  } = input;

  const totalAssignments = assignments.length;
  const submittedAssignments = submissions.filter(
    (s) => s.status === 'submitted' || s.status === 'graded' || s.status === 'returned'
  ).length;
  const lateAssignments = submissions.filter((s) => Boolean(s.isLate)).length;
  const gradedAssignments = submissions.filter(
    (s) => s.grade !== undefined && s.isReleased
  ).length;
  const missedAssignments = totalAssignments - submittedAssignments;

  // Average score across graded & released submissions
  const gradedWithScore = submissions.filter(
    (s) => s.grade !== undefined && s.isReleased && s.maxPoints != null
  );
  const averageScore =
    gradedWithScore.length > 0
      ? gradedWithScore.reduce((sum, s) => sum + (s.grade ?? 0), 0) /
        gradedWithScore.length
      : null;

  const averagePercentage =
    gradedWithScore.length > 0
      ? gradedWithScore.reduce((sum, s) => {
          const scoreA = s.grade ?? 0;
          const mpA = typeof s.maxPoints === 'number' ? s.maxPoints : null;
          const percentageA = mpA == null || mpA <= 0 ? null : (scoreA / mpA) * 100;
          return sum + (percentageA ?? 0);
        }, 0) / gradedWithScore.length
      : null;

  // Grade trend: compare first half vs second half of graded submissions by submitted date
  const sortedByDate = [...gradedWithScore].sort(
    (a, b) =>
      (a.submittedAt?.getTime() ?? 0) - (b.submittedAt?.getTime() ?? 0)
  );
  let gradeTrend: StudentAnalytics['gradeTrend'] = null;
  if (sortedByDate.length >= 4) {
    const mid = Math.floor(sortedByDate.length / 2);
    const firstHalf = sortedByDate.slice(0, mid);
    const secondHalf = sortedByDate.slice(mid);
    const firstAvg =
      firstHalf.reduce((sum, s) => {
        const score = s.grade ?? 0;
        const mp = typeof s.maxPoints === 'number' ? s.maxPoints : null;
        const p = mp == null || mp <= 0 ? null : (score / mp) * 100;
        return sum + (p ?? 0);
      }, 0) /
      firstHalf.length;
    const secondAvg =
      secondHalf.reduce((sum, s) => {
        const score = s.grade ?? 0;
        const mp = typeof s.maxPoints === 'number' ? s.maxPoints : null;
        const p = mp == null || mp <= 0 ? null : (score / mp) * 100;
        return sum + (p ?? 0);
      }, 0) /
      secondHalf.length;
    const diff = secondAvg - firstAvg;
    if (diff > 5) gradeTrend = 'improving';
    else if (diff < -5) gradeTrend = 'declining';
    else gradeTrend = 'stable';
  }

  // Risk assessment
  const riskReasons: string[] = [];
  let riskScore = 0;

  if (missedAssignments > 0) {
    riskReasons.push(`${missedAssignments} missed assignment(s)`);
    riskScore += missedAssignments * 2;
  }
  if (lateAssignments > 0) {
    riskReasons.push(`${lateAssignments} late submission(s)`);
    riskScore += lateAssignments;
  }
  if (averagePercentage !== null && averagePercentage < riskThresholds.medium) {
    riskReasons.push(`Average score below ${riskThresholds.medium}%`);
    riskScore += 3;
  } else if (
    averagePercentage !== null &&
    averagePercentage < riskThresholds.low
  ) {
    riskReasons.push(`Average score below ${riskThresholds.low}%`);
    riskScore += 1;
  }
  if (gradeTrend === 'declining') {
    riskReasons.push('Declining grade trend');
    riskScore += 2;
  }

  let riskLevel: RiskLevel = 'none';
  if (riskScore >= 6) riskLevel = 'high';
  else if (riskScore >= 3) riskLevel = 'medium';
  else if (riskScore >= 1) riskLevel = 'low';

  const deadlines = computeUpcomingDeadlines(assignments, submissions);
  deadlines.forEach((d) => {
    d.classroomId = classroomId;
    d.classroomName = classroomName;
  });

  const recentGrades: GradeSummary[] = [...submissions]
    .filter((s) => s.grade !== undefined && s.isReleased)
    .sort(
      (a, b) =>
        (b.submittedAt?.getTime() ?? 0) - (a.submittedAt?.getTime() ?? 0)
    )
    .slice(0, 10)
    .map((s) => {
      const assignment = assignments.find((a) => a.id === s.assignmentId);
      return {
        assignmentId: s.assignmentId,
        assignmentTitle: assignment?.title ?? 'Unknown Assignment',
        classroomId,
        classroomName,
        dueDate: assignment?.dueDate ? toJsDate(assignment.dueDate) : null,
        score: s.grade ?? null,
        maxPoints: s.maxPoints ?? assignment?.maxPoints ?? 0,
        percentage:
          typeof (s.maxPoints ?? assignment?.maxPoints) !== 'number' ||
          (s.maxPoints ?? assignment?.maxPoints ?? 0) <= 0
            ? null
            : ((s.grade ?? 0) / (s.maxPoints ?? assignment?.maxPoints ?? 1)) * 100,
        released: s.isReleased,
        submittedAt: s.submittedAt ?? null,
        isLate: Boolean(s.isLate),
      };
    });

  return {
    classroomId,
    classroomName,
    courseCode,
    sectionCode,
    totalAssignments,
    submittedAssignments,
    missedAssignments,
    lateAssignments,
    gradedAssignments,
    averageScore,
    averagePercentage,
    riskLevel,
    riskReasons,
    upcomingDeadlines: deadlines,
    recentGrades,
    gradeTrend,
  };
};

/* ------------------------------------------------------------------ */
/*  Teacher assignment analytics                                      */
/* ------------------------------------------------------------------ */

export const computeTeacherAssignmentAnalytics = (
  input: ComputeTeacherAssignmentAnalyticsInput
): TeacherAssignmentAnalytics => {
  const {
    assignmentId,
    assignmentTitle,
    classroomId,
    classroomName,
    dueDate,
    maxPoints,
    submissions,
    totalEnrolledStudents,
  } = input;

  const graded = submissions.filter(
    (s) => s.grade !== undefined && (s.maxPoints != null || maxPoints != null)
  );
  const submittedCount = submissions.length;
  const gradedCount = graded.length;
  const pendingCount = totalEnrolledStudents - submittedCount;

  let averageScore: number | null = null;
  let medianScore: number | null = null;
  let minScore: number | null = null;
  let maxScore: number | null = null;
  let passRate: number | null = null;

  if (graded.length > 0) {
    const scores = graded.map((s) => s.grade ?? 0);
    averageScore = scores.reduce((sum, v) => sum + v, 0) / scores.length;

    const sorted = [...scores].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    medianScore =
      sorted.length % 2 === 0
        ? (sorted[mid - 1] + sorted[mid]) / 2
        : sorted[mid];

    minScore = sorted[0];
    maxScore = sorted[sorted.length - 1];

    if (maxPoints != null && maxPoints > 0) {
      const passCount = scores.filter((v) => (v / maxPoints) * 100 >= 60).length;
      passRate = (passCount / scores.length) * 100;
    }
  }

  // Score distribution buckets (percentage-based)
  const buckets: ScoreBucket[] = [
    { range: '90-100', min: 90, max: 100, count: 0, percentage: 0 },
    { range: '80-89', min: 80, max: 89, count: 0, percentage: 0 },
    { range: '70-79', min: 70, max: 79, count: 0, percentage: 0 },
    { range: '60-69', min: 60, max: 69, count: 0, percentage: 0 },
    { range: '50-59', min: 50, max: 59, count: 0, percentage: 0 },
    { range: 'Below 50', min: 0, max: 49, count: 0, percentage: 0 },
  ];

  graded.forEach((s) => {
    const score = s.grade ?? 0;
    const mp = typeof s.maxPoints === 'number' ? s.maxPoints : maxPoints;
    const percentage = mp == null || mp <= 0 ? null : (score / mp) * 100;
    if (percentage === null) return;
    const bucket = buckets.find((b) => percentage >= b.min && percentage <= b.max);
    if (bucket) bucket.count += 1;
  });

  const totalGraded = graded.length;
  buckets.forEach((b) => {
    b.percentage = totalGraded > 0 ? (b.count / totalGraded) * 100 : 0;
  });

  return {
    assignmentId,
    assignmentTitle,
    classroomId,
    classroomName,
    dueDate: dueDate ?? null,
    totalStudents: totalEnrolledStudents,
    submittedCount,
    gradedCount,
    pendingCount,
    averageScore,
    medianScore,
    minScore,
    maxScore,
    passRate,
    scoreDistribution: buckets,
  };
};

/* ------------------------------------------------------------------ */
/*  Teacher student performance                                       */
/* ------------------------------------------------------------------ */

export const computeTeacherStudentPerformance = (
  input: ComputeTeacherStudentPerformanceInput
): TeacherStudentPerformance => {
  const { studentId, studentName, classroomId, classroomName, assignments, submissions } = input;

  const assignmentMap = new Map(assignments.map((a) => [a.id, a]));
  const scored: AssignmentScorePoint[] = submissions.map((s) => {
    const assignment = assignmentMap.get(s.assignmentId);
    const maxPoints = s.maxPoints ?? assignment?.maxPoints ?? 0;
    const percentage =
      typeof s.grade !== 'number' || maxPoints <= 0
        ? null
        : (s.grade / maxPoints) * 100;
    return {
      assignmentId: s.assignmentId,
      assignmentTitle: assignment?.title ?? 'Unknown Assignment',
      dueDate: assignment?.dueDate ? toJsDate(assignment.dueDate) : null,
      score: s.grade ?? null,
      maxPoints,
      percentage,
      released: s.isReleased,
    };
  });

  const gradedScored = scored.filter((s) => s.score != null);
  const assignmentCount = scored.length;
  const gradedCount = gradedScored.length;

  let averageScore: number | null = null;
  let averagePercentage: number | null = null;
  let trend: TeacherStudentPerformance['trend'] = null;

  if (gradedScored.length > 0) {
    averageScore =
      gradedScored.reduce((sum, s) => sum + (s.score ?? 0), 0) / gradedScored.length;

    const pcts = gradedScored.map((s) => s.percentage ?? 0);
    averagePercentage = pcts.reduce((sum, v) => sum + v, 0) / pcts.length;

    if (gradedScored.length >= 4) {
      const sortedByDate = [...gradedScored].sort(
        (a, b) =>
          (a.dueDate?.getTime() ?? 0) - (b.dueDate?.getTime() ?? 0)
      );
      const mid = Math.floor(sortedByDate.length / 2);
      const firstHalf = sortedByDate.slice(0, mid);
      const secondHalf = sortedByDate.slice(mid);
      const firstAvg =
        firstHalf.reduce((sum, s) => sum + (s.percentage ?? 0), 0) / firstHalf.length;
      const secondAvg =
        secondHalf.reduce((sum, s) => sum + (s.percentage ?? 0), 0) / secondHalf.length;
      const diff = secondAvg - firstAvg;
      if (diff > 5) trend = 'improving';
      else if (diff < -5) trend = 'declining';
      else trend = 'stable';
    }
  }

  return {
    studentId,
    studentName,
    classroomId,
    classroomName,
    assignmentCount,
    gradedCount,
    averageScore,
    averagePercentage,
    trend,
    scores: scored,
  };
};

/* ------------------------------------------------------------------ */
/*  Classroom summary                                                 */
/* ------------------------------------------------------------------ */

export const computeTeacherClassroomSummary = (
  classroomId: string,
  classroomName: string,
  courseCode: string,
  sectionCode: string,
  totalStudents: number,
  assignments: Array<{ id: string; title: string; dueDate?: Date | null }>,
  studentAnalyticsList: StudentAnalytics[]
): TeacherClassroomSummary => {
  const allScores = studentAnalyticsList.flatMap((sa) => sa.recentGrades).filter((g) => g.score != null);
  const averageClassScore =
    allScores.length > 0
      ? allScores.reduce((sum, g) => sum + (g.score ?? 0), 0) / allScores.length
      : null;

  const atRiskStudents = studentAnalyticsList
    .filter((sa) => sa.riskLevel === 'medium' || sa.riskLevel === 'high')
    .map((sa) => sa.classroomId);

  const upcomingDeadlines = studentAnalyticsList.flatMap((sa) => sa.upcomingDeadlines).filter((d) => d.status !== 'overdue');

  return {
    classroomId,
    classroomName,
    courseCode,
    sectionCode,
    totalStudents,
    totalAssignments: assignments.length,
    averageClassScore,
    atRiskStudents,
    upcomingDeadlines,
  };
};

/* ------------------------------------------------------------------ */
/*  Reminder checking                                                 */
/* ------------------------------------------------------------------ */

export const checkReminder = (
  dueDate: Date,
  enabledOffsets: ReminderOffset[],
  alreadySentOffsets: ReminderOffset[] = []
): ReminderCheckResult => {
  const minsUntil = minutesBetween(now(), dueDate);
  const sentSet = new Set(alreadySentOffsets);

  // Check offsets in ascending order so the tightest matching threshold fires first
  for (const offset of [...enabledOffsets].sort((a, b) => a - b)) {
    if (sentSet.has(offset)) continue;
    if (minsUntil > 0 && minsUntil <= offset) {
      return { shouldRemind: true, offsetMinutes: offset, minutesUntilDeadline: Math.round(minsUntil) };
    }
  }

  return { shouldRemind: false, offsetMinutes: null, minutesUntilDeadline: Math.round(minsUntil) };
};

export const formatReminderLabel = (offsetMinutes: ReminderOffset): string => {
  const label = REMINDER_LABELS.find((l) => l.offset === offsetMinutes);
  return label ? label.label : `${offsetMinutes} minutes`;
};
