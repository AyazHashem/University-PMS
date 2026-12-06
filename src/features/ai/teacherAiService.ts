/* ------------------------------------------------------------------ */
/*  AI insight generators for teachers                                */
/*  Combines rule-based analytics with OpenRouter for AI-powered      */
/*  score distribution interpretation and student performance analysis. */
/* ------------------------------------------------------------------ */

import { openRouter } from './openRouterService';
import type {
  TeacherAssignmentAnalytics,
  TeacherStudentPerformance,
  TeacherClassroomSummary,
} from '../analytics/types';
import type { AiInsightRequest, AiInsightResponse } from './types';

/**
 * Build context + data for interpreting an assignment's score distribution.
 */
export const buildScoreDistributionRequest = (
  analytics: TeacherAssignmentAnalytics
): AiInsightRequest => {
  return {
    context:
      'The instructor wants to understand what the assignment score distribution means and whether any action is needed.',
    data: {
      assignmentTitle: analytics.assignmentTitle,
      classroom: analytics.classroomName,
      dueDate: analytics.dueDate,
      totalStudents: analytics.totalStudents,
      submittedCount: analytics.submittedCount,
      gradedCount: analytics.gradedCount,
      pendingCount: analytics.pendingCount,
      averageScore: analytics.averageScore,
      medianScore: analytics.medianScore,
      minScore: analytics.minScore,
      maxScore: analytics.maxScore,
      passRate: analytics.passRate,
      scoreDistribution: analytics.scoreDistribution.map((b) => ({
        range: b.range,
        count: b.count,
        percentage: b.percentage,
      })),
    },
    role: 'teacher',
    insightType: 'score-distribution',
  };
};

/**
 * Build context + data for analyzing a student's performance across assignments.
 */
export const buildStudentPerformanceRequest = (
  performance: TeacherStudentPerformance
): AiInsightRequest => {
  return {
    context:
      'The instructor wants to understand this student\'s performance trajectory across multiple assignments and whether intervention is needed.',
    data: {
      studentName: performance.studentName,
      classroom: performance.classroomName,
      assignmentCount: performance.assignmentCount,
      gradedCount: performance.gradedCount,
      averageScore: performance.averageScore,
      averagePercentage: performance.averagePercentage,
      trend: performance.trend,
      scores: performance.scores.map((s) => ({
        title: s.assignmentTitle,
        dueDate: s.dueDate,
        score: s.score,
        maxPoints: s.maxPoints,
        percentage: s.percentage,
        released: s.released,
      })),
    },
    role: 'teacher',
    insightType: 'student-performance',
  };
};

/**
 * Build context + data for a classroom-level summary.
 */
export const buildClassroomSummaryRequest = (
  summary: TeacherClassroomSummary
): AiInsightRequest => {
  return {
    context:
      'The instructor wants a quick AI summary of their classroom: overall health, at-risk students, and upcoming deadlines.',
    data: {
      classroom: summary.classroomName,
      courseCode: summary.courseCode,
      sectionCode: summary.sectionCode,
      totalStudents: summary.totalStudents,
      totalAssignments: summary.totalAssignments,
      averageClassScore: summary.averageClassScore,
      atRiskStudentCount: summary.atRiskStudents.length,
      upcomingDeadlines: summary.upcomingDeadlines.map((d) => ({
        title: d.assignmentTitle,
        dueDate: d.dueDate,
        minutesUntil: d.minutesUntilDeadline,
        submitted: d.submitted,
      })),
    },
    role: 'teacher',
    insightType: 'general',
  };
};

/**
 * Generate score distribution insight via OpenRouter.
 */
export const generateScoreDistributionInsight = async (
  analytics: TeacherAssignmentAnalytics
): Promise<AiInsightResponse | null> => {
  if (!openRouter.isConfigured()) return null;
  return openRouter.generateInsight(buildScoreDistributionRequest(analytics));
};

/**
 * Generate student performance insight via OpenRouter.
 */
export const generateStudentPerformanceInsight = async (
  performance: TeacherStudentPerformance
): Promise<AiInsightResponse | null> => {
  if (!openRouter.isConfigured()) return null;
  return openRouter.generateInsight(buildStudentPerformanceRequest(performance));
};

/**
 * Generate classroom summary insight via OpenRouter.
 */
export const generateClassroomSummaryInsight = async (
  summary: TeacherClassroomSummary
): Promise<AiInsightResponse | null> => {
  if (!openRouter.isConfigured()) return null;
  return openRouter.generateInsight(buildClassroomSummaryRequest(summary));
};
