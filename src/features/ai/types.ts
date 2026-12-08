/* ------------------------------------------------------------------ */
/*  OpenRouter AI integration types                                   */
/* ------------------------------------------------------------------ */

export interface OpenRouterConfig {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface AiInsightRequest {
  context: string;
  data: Record<string, unknown>;
  role: 'student' | 'teacher';
  insightType:
    | 'falling-behind'
    | 'catch-up-plan'
    | 'reminder'
    | 'score-distribution'
    | 'student-performance'
    | 'general';
}

export interface AiInsightResponse {
  insight: string;
  recommendations: string[];
  confidence: 'low' | 'medium' | 'high';
  generatedAt: Date;
  model: string;
}

/* ------------------------------------------------------------------ */
/*  Teacher: Post Question Clustering                                 */
/* ------------------------------------------------------------------ */

export interface QuestionClusterComment {
  commentId: string;
  authorName: string;
  content: string;
  extraContext?: string;
}

export interface QuestionCluster {
  id: string;
  title: string;
  tag: string;
  count: number;
  comments: QuestionClusterComment[];
}

export interface PostQuestionClustersResult {
  clusters: QuestionCluster[];
  analyzedCommentCount: number;
  analyzedAt: string;
  model: string;
}

/* ------------------------------------------------------------------ */
/*  Teacher: At-Risk Student Outreach                                 */
/* ------------------------------------------------------------------ */

export interface OutreachDraftResponse {
  subject: string;
  message: string;
  generatedAt: Date;
  model: string;
}

/* ------------------------------------------------------------------ */
/*  Student: Smart Query Assistant                                    */
/* ------------------------------------------------------------------ */

export interface SmartQueryMatch {
  postId: string;
  postTitle: string;
  postType: string;
  excerpt: string;
}

export interface SmartQueryCheckResult {
  alreadyAnswered: boolean;
  summaryAnswer: string;
  matches: SmartQueryMatch[];
  model: string;
}

/* ------------------------------------------------------------------ */
/*  Student: Cross-Course Weekly Check-In & Study Planner             */
/* ------------------------------------------------------------------ */

export type CourseFeeling = 'ahead' | 'on-track' | 'behind';

export interface CourseWeeklyCheckIn {
  classroomId: string;
  classroomName: string;
  courseCode: string;
  feeling: CourseFeeling;
  notes: string;
}

export interface CrossCourseMetrics {
  classroomId: string;
  classroomName: string;
  courseCode: string;
  sectionCode: string;
  totalAssignments: number;
  submittedAssignments: number;
  missedAssignments: number;
  lateAssignments: number;
  averagePercentage: number | null;
  upcomingDeadlines: Array<{
    title: string;
    dueDate: string;
    submitted: boolean;
  }>;
}

export interface WeeklyPlanCoursePriority {
  classroomName: string;
  priority: 'high' | 'medium' | 'low';
  reason: string;
}

export interface WeeklyPlanDay {
  day: string;
  focus: string;
  tasks: string[];
  estimatedHours: number;
}

export interface WeeklyStudyPlanResult {
  summary: string;
  priorityCourses: WeeklyPlanCoursePriority[];
  schedule: WeeklyPlanDay[];
  tips: string[];
  generatedAt: string;
  model: string;
}

/* ------------------------------------------------------------------ */
/*  Default configuration                                             */
/* ------------------------------------------------------------------ */

export const DEFAULT_OPENROUTER_CONFIG: OpenRouterConfig = {
  apiKey: import.meta.env.VITE_OPENROUTER_API_KEY ?? '',
  model: import.meta.env.VITE_OPENROUTER_MODEL ?? 'openrouter/free',
  baseUrl: import.meta.env.VITE_OPENROUTER_BASE_URL ?? 'https://openrouter.ai/api/v1',
};

export const isOpenRouterConfigured = () => Boolean(import.meta.env.VITE_OPENROUTER_API_KEY);
