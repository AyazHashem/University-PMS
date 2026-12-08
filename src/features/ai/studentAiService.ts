/* ------------------------------------------------------------------ */
/*  AI insight generators for students                                */
/*  Combines rule-based analytics with OpenRouter for AI-powered      */
/*  falling-behind detection and catch-up plans.                      */
/* ------------------------------------------------------------------ */

import { openRouter } from './openRouterService';
import type { StudentAnalytics } from '../analytics/types';
import type {
  AiInsightRequest,
  AiInsightResponse,
  CourseWeeklyCheckIn,
  CrossCourseMetrics,
  SmartQueryCheckResult,
  WeeklyStudyPlanResult,
} from './types';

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

interface RawSmartQueryResponse {
  alreadyAnswered?: boolean;
  summaryAnswer?: string;
  matches?: Array<{
    postId?: string;
    postTitle?: string;
    postType?: string;
    excerpt?: string;
  }>;
}

/**
 * Check whether a student's draft query is already answered by existing
 * announcements, materials, resolved queries, or instructor replies in the stream.
 */
export const checkExistingAnswersForQuery = async (
  draftTitle: string,
  draftDescription: string,
  streamContext: Array<{
    postId: string;
    postTitle: string;
    postType: string;
    description: string;
    isResolved?: boolean;
    teacherReplies: string[];
  }>
): Promise<SmartQueryCheckResult> => {
  if (!openRouter.isConfigured()) {
    throw new Error('OpenRouter API key not configured. Set VITE_OPENROUTER_API_KEY in .env.local');
  }

  if (streamContext.length === 0) {
    return {
      alreadyAnswered: false,
      summaryAnswer: 'No prior posts exist in this classroom yet. Go ahead and post your question!',
      matches: [],
      model: openRouter.getModel(),
    };
  }

  const systemPrompt = `You are a Smart Query Assistant in a university classroom stream.
A student is about to post a question. Review the existing classroom announcements, materials, queries, and instructor replies to determine if their question (or part of it) is ALREADY answered.
Rules:
1. Only set "alreadyAnswered": true if the existing posts or instructor replies genuinely answer or directly address the student's question.
2. Quote or summarize the answer clearly in "summaryAnswer" (max 120 words).
3. Reference ONLY exact "postId", "postTitle", and "postType" values from the provided streamContext in "matches".
4. If the question is NOT answered in the stream, set "alreadyAnswered": false, "matches": [], and give a short encouraging note in "summaryAnswer".
5. Return ONLY valid JSON:
{
  "alreadyAnswered": true,
  "summaryAnswer": "Clear synthesized answer based on existing classroom posts",
  "matches": [
    { "postId": "id", "postTitle": "Title", "postType": "announcement", "excerpt": "Short relevant snippet" }
  ]
}`;

  const userPrompt = JSON.stringify(
    {
      studentDraftQuery: {
        title: draftTitle,
        description: draftDescription,
      },
      streamContext,
    },
    null,
    2
  );

  const raw = await openRouter.generateJson<RawSmartQueryResponse>(systemPrompt, userPrompt, {
    temperature: 0.2,
    maxTokens: 900,
  });

  const postById = new Map(streamContext.map((p) => [p.postId, p]));
  const matches = (raw.matches || [])
    .filter((m) => Boolean(m.postId && postById.has(m.postId)))
    .map((m) => {
      const orig = postById.get(m.postId!)!;
      return {
        postId: orig.postId,
        postTitle: orig.postTitle,
        postType: orig.postType,
        excerpt: m.excerpt?.trim() || orig.description.slice(0, 140),
      };
    });

  return {
    alreadyAnswered: Boolean(raw.alreadyAnswered && matches.length > 0),
    summaryAnswer:
      raw.summaryAnswer?.trim() ||
      (matches.length > 0
        ? 'Related information was found in existing classroom posts.'
        : 'No existing answer was found in the stream. Feel free to post your question!'),
    matches,
    model: openRouter.getModel(),
  };
};

interface RawWeeklyPlanResponse {
  summary?: string;
  priorityCourses?: Array<{
    classroomName?: string;
    priority?: 'high' | 'medium' | 'low';
    reason?: string;
  }>;
  schedule?: Array<{
    day?: string;
    focus?: string;
    tasks?: string[];
    estimatedHours?: number;
  }>;
  tips?: string[];
}

/**
 * Generate a cross-course weekly study plan combining objective deadlines/grades
 * across all enrolled classrooms with the student's self-reported weekly check-in.
 */
export const generateCrossCourseWeeklyPlan = async (
  metrics: CrossCourseMetrics[],
  checkIns: CourseWeeklyCheckIn[],
  weeklyStudyHours: number
): Promise<WeeklyStudyPlanResult> => {
  if (!openRouter.isConfigured()) {
    throw new Error('OpenRouter API key not configured. Set VITE_OPENROUTER_API_KEY in .env.local');
  }

  const systemPrompt = `You are an academic study coach for a university student.
Combine the student's objective course data (upcoming deadlines, missed/late assignments, grade averages) WITH their self-reported weekly check-in ("ahead", "on-track", or "behind", plus personal notes and total available study hours for the week).
Produce a realistic, motivating, prioritized 7-day study plan.
Rules:
1. Rank every enrolled course in "priorityCourses" with "priority": "high" | "medium" | "low" and a brief "reason".
2. Courses where the student feels "behind" OR has imminent deadlines / missed work / low averages must be prioritized first.
3. Distribute study time sensibly across the week in "schedule" (Monday through Sunday) so total hours roughly fit "weeklyStudyHours" (allow 1 lighter/rest day if appropriate).
4. Keep tasks concrete and actionable.
5. Return ONLY valid JSON:
{
  "summary": "2-3 sentence overview of where the student stands this week",
  "priorityCourses": [
    { "classroomName": "CSE220-A Fall 2026", "priority": "high", "reason": "Behind + 2 upcoming deadlines" }
  ],
  "schedule": [
    { "day": "Monday", "focus": "CSE220 Catch-up", "tasks": ["Review lecture notes", "Start Lab 3"], "estimatedHours": 2 }
  ],
  "tips": ["Short actionable tip 1", "Short actionable tip 2"]
}`;

  const userPrompt = JSON.stringify(
    {
      weeklyStudyHours,
      today: new Date().toISOString().split('T')[0],
      courses: metrics.map((m) => {
        const ci = checkIns.find((c) => c.classroomId === m.classroomId);
        return {
          ...m,
          studentFeeling: ci?.feeling ?? 'on-track',
          studentNotes: ci?.notes || '',
        };
      }),
    },
    null,
    2
  );

  const raw = await openRouter.generateJson<RawWeeklyPlanResponse>(systemPrompt, userPrompt, {
    temperature: 0.35,
    maxTokens: 1800,
  });

  return {
    summary:
      raw.summary?.trim() ||
      'Here is your personalized weekly study plan based on your courses and check-in.',
    priorityCourses: (raw.priorityCourses || []).map((p) => ({
      classroomName: p.classroomName?.trim() || 'Course',
      priority: p.priority === 'high' || p.priority === 'medium' || p.priority === 'low' ? p.priority : 'medium',
      reason: p.reason?.trim() || '',
    })),
    schedule: (raw.schedule || []).map((d) => ({
      day: d.day?.trim() || 'Day',
      focus: d.focus?.trim() || 'Study Session',
      tasks: Array.isArray(d.tasks) ? d.tasks.map((t) => String(t)) : [],
      estimatedHours: typeof d.estimatedHours === 'number' ? d.estimatedHours : 1,
    })),
    tips: Array.isArray(raw.tips) ? raw.tips.map((t) => String(t)) : [],
    generatedAt: new Date().toISOString(),
    model: openRouter.getModel(),
  };
};
