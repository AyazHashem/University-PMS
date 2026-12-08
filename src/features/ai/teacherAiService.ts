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
import type {
  AiInsightRequest,
  AiInsightResponse,
  OutreachDraftResponse,
  PostQuestionClustersResult,
  QuestionCluster,
} from './types';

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

interface RawQuestionClusterResponse {
  clusters?: Array<{
    title?: string;
    tag?: string;
    items?: Array<{
      commentId?: string;
      extraContext?: string;
    }>;
  }>;
}

/**
 * Group student comments on a teacher's post into generalized common questions,
 * tagged by topic, with exact counts and verbatim original student comments.
 */
export const clusterPostQuestions = async (
  postTitle: string,
  postDescription: string,
  studentComments: Array<{ id: string; authorName: string; content: string }>
): Promise<PostQuestionClustersResult> => {
  if (!openRouter.isConfigured()) {
    throw new Error('OpenRouter API key not configured. Set VITE_OPENROUTER_API_KEY in .env.local');
  }

  if (studentComments.length === 0) {
    return {
      clusters: [],
      analyzedCommentCount: 0,
      analyzedAt: new Date().toISOString(),
      model: openRouter.getModel(),
    };
  }

  const systemPrompt = `You are an academic assistant helping a university instructor analyze student comments on a classroom post.
Your job is to group similar student questions into generalized question clusters.
Rules:
1. Identify the core question behind each student comment. Comments asking the same thing in different words (e.g. "Sir when will you be holding the exam" and "Sir on which date will the exam be taken") MUST be placed in the same cluster with a clear generalized title like "When is the exam?".
2. If a student comment asks the core question PLUS an extra detail (e.g. "When is the exam and what's the syllabus?" or "When's the exam and will it be in a different room?"), still include it in the matching core cluster AND set "extraContext" to a short note describing the extra part (e.g. "Also asks about the syllabus").
3. Give each cluster a short kebab-case topic tag (e.g. "exam-related", "deadline", "syllabus", "logistics", "grading", "submission", "clarification").
4. Ignore comments that are purely acknowledgements with no question (like "Thanks sir" or "Noted") unless every comment is non-question.
5. Every "commentId" MUST match one of the exact "id" values from the input list. Do not invent comments.
6. Return ONLY valid JSON matching this schema:
{
  "clusters": [
    {
      "title": "Generalized question?",
      "tag": "exam-related",
      "items": [
        { "commentId": "exact-id", "extraContext": "optional short note if comment asks something extra, otherwise omit" }
      ]
    }
  ]
}`;

  const userPrompt = JSON.stringify(
    {
      postTitle,
      postDescription,
      studentComments,
    },
    null,
    2
  );

  const raw = await openRouter.generateJson<RawQuestionClusterResponse>(systemPrompt, userPrompt, {
    temperature: 0.2,
    maxTokens: 1600,
  });

  const commentById = new Map(studentComments.map((c) => [c.id, c]));
  const clusters: QuestionCluster[] = [];

  (raw.clusters || []).forEach((cluster, idx) => {
    const matchedComments: QuestionCluster['comments'] = [];
    const seen = new Set<string>();

    for (const item of cluster.items || []) {
      const cid = item.commentId?.trim();
      if (!cid || seen.has(cid)) continue;
      const original = commentById.get(cid);
      if (!original) continue;
      seen.add(cid);
      matchedComments.push({
        commentId: original.id,
        authorName: original.authorName,
        content: original.content,
        ...(item.extraContext?.trim() ? { extraContext: item.extraContext.trim() } : {}),
      });
    }

    if (matchedComments.length > 0) {
      clusters.push({
        id: `cluster-${idx + 1}`,
        title: cluster.title?.trim() || 'General Question',
        tag: (cluster.tag?.trim() || 'general').toLowerCase().replace(/\s+/g, '-'),
        count: matchedComments.length,
        comments: matchedComments,
      });
    }
  });

  clusters.sort((a, b) => b.count - a.count);

  return {
    clusters,
    analyzedCommentCount: studentComments.length,
    analyzedAt: new Date().toISOString(),
    model: openRouter.getModel(),
  };
};

interface RawOutreachResponse {
  subject?: string;
  message?: string;
}

/**
 * Draft a supportive, personalized outreach message for an instructor to send to an at-risk student.
 */
export const generateAtRiskOutreachMessage = async (
  performance: TeacherStudentPerformance,
  instructorName: string
): Promise<OutreachDraftResponse> => {
  if (!openRouter.isConfigured()) {
    throw new Error('OpenRouter API key not configured. Set VITE_OPENROUTER_API_KEY in .env.local');
  }

  const systemPrompt = `You are helping a university instructor write a brief, empathetic, constructive check-in message to a student who may be falling behind.
Guidelines:
- Keep it warm, non-judgmental, and specific to their actual performance data.
- Invite them to office hours or to reply with what's blocking them.
- Keep the message under 140 words.
- Return ONLY valid JSON:
{
  "subject": "Short email/message subject line",
  "message": "Full message body ready to copy and send"
}`;

  const userPrompt = JSON.stringify(
    {
      instructorName,
      studentName: performance.studentName,
      classroom: performance.classroomName,
      averagePercentage: performance.averagePercentage,
      trend: performance.trend,
      gradedCount: performance.gradedCount,
      assignmentCount: performance.assignmentCount,
      recentScores: performance.scores.slice(-5).map((s) => ({
        title: s.assignmentTitle,
        score: s.score,
        maxPoints: s.maxPoints,
        percentage: s.percentage,
      })),
    },
    null,
    2
  );

  const raw = await openRouter.generateJson<RawOutreachResponse>(systemPrompt, userPrompt, {
    temperature: 0.4,
    maxTokens: 600,
  });

  return {
    subject:
      raw.subject?.trim() || `Checking in — ${performance.classroomName}`,
    message:
      raw.message?.trim() ||
      `Hi ${performance.studentName},\n\nI noticed you might be having a tough time keeping up in ${performance.classroomName}. Please feel free to reach out or stop by office hours so we can work out a plan together.\n\nBest,\n${instructorName}`,
    generatedAt: new Date(),
    model: openRouter.getModel(),
  };
};
