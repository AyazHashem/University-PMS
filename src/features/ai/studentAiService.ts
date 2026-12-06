/* ------------------------------------------------------------------ */
/*  AI insight generators for students                                */
/*  Combines rule-based analytics with OpenRouter for AI-powered      */
/*  falling-behind detection and catch-up plans.                      */
/* ------------------------------------------------------------------ */

import { openRouter } from './openRouterService';
import type { StudentAnalytics } from '../analytics/types';
import type { AiInsightRequest, AiInsightResponse } from './types';

/**
 * Build context + data for a "falling behind" AI insight.
 */
export const buildFallingBehindRequest = (
  analytics: StudentAnalytics
): AiInsightRequest => {
  return {
    context:
      'The student wants to know if they are falling behind in this course and why.',
    data: {
      classroom: analytics.classroomName,
      courseCode: analytics.courseCode,
      sectionCode: analytics.sectionCode,
      totalAssignments: analytics.totalAssignments,
      submittedAssignments: analytics.submittedAssignments,
      missedAssignments: analytics.missedAssignments,
      lateAssignments: analytics.lateAssignments,
      gradedAssignments: analytics.gradedAssignments,
      averagePercentage: analytics.averagePercentage,
      riskLevel: analytics.riskLevel,
      riskReasons: analytics.riskReasons,
      gradeTrend: analytics.gradeTrend,
      upcomingDeadlines: analytics.upcomingDeadlines.map((d) => ({
        title: d.assignmentTitle,
        dueDate: d.dueDate,
        submitted: d.submitted,
        isLate: d.isLate,
        minutesUntil: d.minutesUntilDeadline,
      })),
      recentGrades: analytics.recentGrades.map((g) => ({
        title: g.assignmentTitle,
        score: g.score,
        maxPoints: g.maxPoints,
        percentage: g.percentage,
        released: g.released,
        isLate: g.isLate,
      })),
    },
    role: 'student',
    insightType: 'falling-behind',
  };
};

/**
 * Build context + data for a "catch-up plan" AI insight.
 */
export const buildCatchUpPlanRequest = (
  analytics: StudentAnalytics
): AiInsightRequest => {
  return {
    context:
      'The student is falling behind and needs a concrete, prioritized catch-up plan.',
    data: {
      classroom: analytics.classroomName,
      courseCode: analytics.courseCode,
      sectionCode: analytics.sectionCode,
      missedAssignments: analytics.missedAssignments,
      lateAssignments: analytics.lateAssignments,
      averagePercentage: analytics.averagePercentage,
      riskLevel: analytics.riskLevel,
      riskReasons: analytics.riskReasons,
      upcomingDeadlines: analytics.upcomingDeadlines.map((d) => ({
        title: d.assignmentTitle,
        dueDate: d.dueDate,
        minutesUntil: d.minutesUntilDeadline,
        submitted: d.submitted,
      })),
      recentGrades: analytics.recentGrades.map((g) => ({
        title: g.assignmentTitle,
        score: g.score,
        maxPoints: g.maxPoints,
        percentage: g.percentage,
      })),
    },
    role: 'student',
    insightType: 'catch-up-plan',
  };
};

/**
 * Build context + data for a personalized reminder message.
 */
export const buildReminderRequest = (
  assignmentTitle: string,
  dueDate: Date,
  minutesUntil: number,
  classroomName: string,
  isLate: boolean
): AiInsightRequest => {
  const label = minutesUntil > 60
    ? `${Math.floor(minutesUntil / 60)} hours`
    : `${minutesUntil} minutes`;

  return {
    context:
      'Write a short, friendly, personalized reminder for a student about an upcoming assignment deadline.',
    data: {
      assignmentTitle,
      classroom: classroomName,
      dueDate: dueDate.toISOString(),
      timeUntil: label,
      isLate,
    },
    role: 'student',
    insightType: 'reminder',
  };
};

/**
 * Generate a falling-behind insight via OpenRouter.
 * Returns null if OpenRouter is not configured (caller should fall back to rule-based).
 */
export const generateFallingBehindInsight = async (
  analytics: StudentAnalytics
): Promise<AiInsightResponse | null> => {
  if (!openRouter.isConfigured()) return null;
  return openRouter.generateInsight(buildFallingBehindRequest(analytics));
};

export const generateCatchUpPlan = async (
  analytics: StudentAnalytics
): Promise<AiInsightResponse | null> => {
  if (!openRouter.isConfigured()) return null;
  return openRouter.generateInsight(buildCatchUpPlanRequest(analytics));
};

export const generateReminderMessage = async (
  assignmentTitle: string,
  dueDate: Date,
  minutesUntil: number,
  classroomName: string,
  isLate: boolean
): Promise<AiInsightResponse | null> => {
  if (!openRouter.isConfigured()) return null;
  return openRouter.generateInsight(
    buildReminderRequest(assignmentTitle, dueDate, minutesUntil, classroomName, isLate)
  );
};
