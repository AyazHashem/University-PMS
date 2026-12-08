import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import InsightsIcon from '@mui/icons-material/Insights';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { useAuth } from '../../../shared/hooks/useAuth';
import { useToast } from '../../../shared/hooks/useToast';
import { Dialog } from '../../../shared/components/ui';
import { toJsDate } from '../../../shared/utils/date';
import { courseService } from '../../course/services/courseService';
import { enrollmentService } from '../../enrollment/enrollmentService';
import { assignmentService } from '../../assignment/assignmentService';
import { submissionService } from '../../submission/submissionService';
import { useTeacherAnalytics } from '../hooks/useTeacherAnalytics';
import { AiInsightCard } from '../../ai/components/AiInsightCard';
import { useAiInsights } from '../../ai/hooks/useAiInsights';
import {
  generateScoreDistributionInsight,
  generateStudentPerformanceInsight,
  generateClassroomSummaryInsight,
  generateAtRiskOutreachMessage,
} from '../../ai/teacherAiService';
import { ScoreDistributionChart } from './ScoreDistributionChart';
import { StudentPerformanceTrend } from './StudentPerformanceTrend';
import type {
  TeacherAssignmentAnalytics,
  TeacherStudentPerformance,
  TeacherClassroomSummary,
} from '../types';
import type {
  AiInsightResponse as AiInsightResponseType,
  OutreachDraftResponse,
} from '../../ai/types';

interface TeacherAnalyticsPageProps {
  classroomId?: string;
}

export const TeacherAnalyticsPage: React.FC<TeacherAnalyticsPageProps> = ({
  classroomId: classroomIdProp,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { classroomId: classroomIdFromParams } = useParams<{ classroomId: string }>();
  const { isConfigured: aiConfigured } = useAiInsights('teacher');
  const { computeAssignmentAnalytics, computeStudentPerformance } = useTeacherAnalytics();

  const classroomId = classroomIdProp || classroomIdFromParams || '';

  const [classroomName, setClassroomName] = useState<string>('Classroom');
  const [courseCode, setCourseCode] = useState<string>('');
  const [sectionCode, setSectionCode] = useState<string>('');

  const [assignments, setAssignments] = useState<
    Array<{
      id: string;
      title: string;
      dueDate: Date | null;
      maxPoints: number | null;
      status: string;
    }>
  >([]);
  const [enrollments, setEnrollments] = useState<
    Array<{
      userId: string;
      userName: string;
    }>
  >([]);
  const [allSubmissions, setAllSubmissions] = useState<
    Map<
      string,
      Array<{
        studentId: string;
        studentName: string;
        grade?: number;
        maxPoints?: number;
        status: string;
        isReleased: boolean;
      }>
    >
  >(new Map());

  const [loading, setLoading] = useState(true);
  const [scoreDistResponses, setScoreDistResponses] = useState<
    Map<string, AiInsightResponseType>
  >(new Map());
  const [studentPerfResponses, setStudentPerfResponses] = useState<
    Map<string, AiInsightResponseType>
  >(new Map());
  const [classroomSummaryResponse, setClassroomSummaryResponse] =
    useState<AiInsightResponseType | null>(null);
  const [aiLoadingMap, setAiLoadingMap] = useState<Record<string, boolean>>({});
  const [aiErrorMap, setAiErrorMap] = useState<Record<string, string | null>>({});
  const [outreachStudent, setOutreachStudent] = useState<TeacherStudentPerformance | null>(null);
  const [outreachDraft, setOutreachDraft] = useState<OutreachDraftResponse | null>(null);
  const [outreachLoading, setOutreachLoading] = useState(false);
  const [outreachError, setOutreachError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!classroomId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [classroom, asgList, enrList] = await Promise.all([
        courseService.getClassroom(classroomId),
        assignmentService.getAssignments(classroomId, false),
        enrollmentService.getClassroomEnrollments(classroomId),
      ]);

      if (classroom) {
        setClassroomName(classroom.name);
        setCourseCode(classroom.courseCode || '');
        setSectionCode(classroom.sectionCode || '');
      }

      setEnrollments(
        (enrList || []).map((e) => ({
          userId: e.userId,
          userName: e.userName,
        }))
      );

      setAssignments(
        (asgList || []).map((a) => ({
          id: a.id,
          title: a.title,
          dueDate: toJsDate(a.dueDate),
          maxPoints: a.maxPoints ?? null,
          status: a.status,
        }))
      );

      const submissionsMap = new Map<
        string,
        Array<{
          studentId: string;
          studentName: string;
          grade?: number;
          maxPoints?: number;
          status: string;
          isReleased: boolean;
        }>
      >();

      const enrollmentMap = new Map((enrList || []).map((e) => [e.userId, e.userName]));

      await Promise.all(
        (asgList || []).map(async (a) => {
          const subs = await submissionService.getClassroomSubmissions(classroomId, a.id);
          submissionsMap.set(
            a.id,
            (subs || []).map((s) => ({
              studentId: s.studentId,
              studentName: s.studentName || enrollmentMap.get(s.studentId) || 'Student',
              grade: s.grade,
              maxPoints: s.maxPoints ?? a.maxPoints,
              status: s.status,
              isReleased: s.isReleased,
            }))
          );
        })
      );

      setAllSubmissions(submissionsMap);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [classroomId, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const assignmentAnalyticsList = useMemo(
    () =>
      assignments.map((a) => {
        const subs = allSubmissions.get(a.id) || [];
        return computeAssignmentAnalytics({
          assignmentId: a.id,
          assignmentTitle: a.title,
          classroomId,
          classroomName,
          dueDate: a.dueDate ?? null,
          maxPoints: a.maxPoints ?? null,
          submissions: subs,
          totalEnrolledStudents: enrollments.length,
        });
      }),
    [
      assignments,
      allSubmissions,
      enrollments.length,
      classroomId,
      classroomName,
      computeAssignmentAnalytics,
    ]
  );

  const studentPerformanceList = useMemo(
    () =>
      enrollments.map((e) => {
        const studentSubmissions = assignments.flatMap((a) => {
          const subs = allSubmissions.get(a.id) || [];
          return subs
            .filter((s) => s.studentId === e.userId)
            .map((s) => ({
              assignmentId: a.id,
              grade: s.grade,
              maxPoints: s.maxPoints,
              isReleased: s.isReleased,
            }));
        });
        return computeStudentPerformance({
          studentId: e.userId,
          studentName: e.userName,
          classroomId,
          classroomName,
          assignments: assignments.map((a) => ({
            id: a.id,
            title: a.title,
            dueDate: a.dueDate ?? undefined,
            maxPoints: a.maxPoints ?? undefined,
          })),
          submissions: studentSubmissions,
        });
      }),
    [enrollments, assignments, allSubmissions, classroomId, classroomName, computeStudentPerformance]
  );

  const allGradedPoints = useMemo(
    () => studentPerformanceList.flatMap((p) => p.scores.filter((s) => s.percentage != null)),
    [studentPerformanceList]
  );

  const averageClassPercentage = useMemo(
    () =>
      allGradedPoints.length > 0
        ? allGradedPoints.reduce((sum, s) => sum + (s.percentage ?? 0), 0) /
          allGradedPoints.length
        : null,
    [allGradedPoints]
  );

  const classroomSummary: TeacherClassroomSummary = useMemo(
    () => ({
      classroomId,
      classroomName,
      courseCode,
      sectionCode,
      totalStudents: enrollments.length,
      totalAssignments: assignments.length,
      averageClassScore: averageClassPercentage,
      atRiskStudents: studentPerformanceList
        .filter((p) => p.averagePercentage !== null && p.averagePercentage < 60)
        .map((p) => p.studentId),
      upcomingDeadlines: assignmentAnalyticsList
        .filter((a) => a.dueDate && new Date() < new Date(a.dueDate))
        .map((a) => ({
          assignmentId: a.assignmentId,
          assignmentTitle: a.assignmentTitle,
          classroomId,
          classroomName,
          dueDate: a.dueDate!,
          minutesUntilDeadline: Math.round(
            (new Date(a.dueDate!).getTime() - Date.now()) / (1000 * 60)
          ),
          status: 'upcoming' as const,
          submitted: false,
          isLate: false,
        })),
    }),
    [
      classroomId,
      classroomName,
      courseCode,
      sectionCode,
      enrollments.length,
      assignments.length,
      averageClassPercentage,
      studentPerformanceList,
      assignmentAnalyticsList,
    ]
  );

  const generateScoreDistInsight = useCallback(async (analytics: TeacherAssignmentAnalytics) => {
    setAiLoadingMap((prev) => ({ ...prev, [analytics.assignmentId]: true }));
    setAiErrorMap((prev) => ({ ...prev, [analytics.assignmentId]: null }));
    try {
      const res = await generateScoreDistributionInsight(analytics);
      if (res) setScoreDistResponses((prev) => new Map(prev).set(analytics.assignmentId, res));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate AI insight';
      setAiErrorMap((prev) => ({ ...prev, [analytics.assignmentId]: msg }));
    } finally {
      setAiLoadingMap((prev) => {
        const next = { ...prev };
        delete next[analytics.assignmentId];
        return next;
      });
    }
  }, []);

  const generateStudentPerfInsight = useCallback(async (perf: TeacherStudentPerformance) => {
    setAiLoadingMap((prev) => ({ ...prev, [perf.studentId]: true }));
    setAiErrorMap((prev) => ({ ...prev, [perf.studentId]: null }));
    try {
      const res = await generateStudentPerformanceInsight(perf);
      if (res) setStudentPerfResponses((prev) => new Map(prev).set(perf.studentId, res));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate AI insight';
      setAiErrorMap((prev) => ({ ...prev, [perf.studentId]: msg }));
    } finally {
      setAiLoadingMap((prev) => {
        const next = { ...prev };
        delete next[perf.studentId];
        return next;
      });
    }
  }, []);

  const generateClassroomSummaryInsightFn = useCallback(async () => {
    setAiLoadingMap((prev) => ({ ...prev, classroom: true }));
    setAiErrorMap((prev) => ({ ...prev, classroom: null }));
    try {
      const res = await generateClassroomSummaryInsight(classroomSummary);
      if (res) setClassroomSummaryResponse(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate classroom summary';
      setAiErrorMap((prev) => ({ ...prev, classroom: msg }));
    } finally {
      setAiLoadingMap((prev) => {
        const next = { ...prev };
        delete next.classroom;
        return next;
      });
    }
  }, [classroomSummary]);

  const handleDraftOutreach = useCallback(
    async (perf: TeacherStudentPerformance) => {
      setOutreachStudent(perf);
      setOutreachDraft(null);
      setOutreachError(null);
      setOutreachLoading(true);
      try {
        const draft = await generateAtRiskOutreachMessage(
          perf,
          user?.displayName || 'Instructor'
        );
        setOutreachDraft(draft);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to draft outreach message';
        setOutreachError(msg);
      } finally {
        setOutreachLoading(false);
      }
    },
    [user?.displayName]
  );

  const handleCopyOutreach = useCallback(async () => {
    if (!outreachDraft) return;
    const text = `Subject: ${outreachDraft.subject}\n\n${outreachDraft.message}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Outreach message copied to clipboard');
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  }, [outreachDraft, toast]);

  if (!classroomId) {
    return (
      <Alert severity="error" sx={{ mx: 2, my: 4 }}>
        Classroom context not available.
      </Alert>
    );
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ my: 1 }}>
      <Stack
        sx={{ mb: 3 }}
        spacing={2}
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ sm: 'center' }}
        justifyContent="space-between"
      >
        <Box>
          <Typography variant="h4" fontWeight={700} component="h1">
            Classroom Analytics
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {classroomName}
            {courseCode || sectionCode ? ` | ${courseCode} – Section ${sectionCode}` : ''}
          </Typography>
        </Box>
        <Button
          startIcon={<AssignmentIcon />}
          variant="outlined"
          onClick={() => navigate(`/teacher/classroom/${classroomId}?tab=classwork`)}
        >
          Go to Classwork
        </Button>
      </Stack>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={3}>
              <Typography variant="overline" color="text.secondary">
                Total Students
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {enrollments.length}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography variant="overline" color="text.secondary">
                Total Assignments
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {assignments.length}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography variant="overline" color="text.secondary">
                Class Average
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {averageClassPercentage !== null ? `${averageClassPercentage.toFixed(0)}%` : 'N/A'}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography variant="overline" color="text.secondary">
                At-Risk Students
              </Typography>
              <Typography variant="h4" fontWeight={700} color="error.main">
                {classroomSummary.atRiskStudents.length}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Box sx={{ mb: 3 }}>
        <AiInsightCard
          title="Classroom Summary"
          response={classroomSummaryResponse}
          loading={Boolean(aiLoadingMap.classroom)}
          error={aiErrorMap.classroom ?? null}
          isConfigured={aiConfigured}
          onRetry={() => {
            void generateClassroomSummaryInsightFn();
          }}
        />
        {aiConfigured && !classroomSummaryResponse && !aiLoadingMap.classroom && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<InsightsIcon />}
            onClick={() => {
              void generateClassroomSummaryInsightFn();
            }}
            sx={{ mt: 1 }}
          >
            Generate Classroom Summary
          </Button>
        )}
      </Box>

      <Typography variant="h6" fontWeight={600} sx={{ mb: 2, mt: 2 }}>
        Assignment Score Distribution
      </Typography>
      {assignmentAnalyticsList.length === 0 ? (
        <Box sx={{ py: 2, textAlign: 'center', color: 'text.secondary' }}>
          No published assignments yet.
        </Box>
      ) : (
        <Grid container spacing={3}>
          {assignmentAnalyticsList.map((analytics) => {
            const matchedAsg = assignments.find((a) => a.id === analytics.assignmentId);
            return (
              <Grid key={analytics.assignmentId} item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                      {analytics.assignmentTitle}
                    </Typography>
                    <ScoreDistributionChart
                      distribution={analytics.scoreDistribution}
                      maxPoints={matchedAsg?.maxPoints ?? analytics.maxScore ?? 100}
                      assignmentTitle={analytics.assignmentTitle}
                    />
                    <Stack spacing={1} sx={{ mt: 2 }}>
                      <Typography variant="body2" color="text.secondary">
                        Avg:{' '}
                        {analytics.averageScore !== null
                          ? analytics.averageScore.toFixed(1)
                          : 'N/A'}{' '}
                        &nbsp;|&nbsp; Median:{' '}
                        {analytics.medianScore !== null
                          ? analytics.medianScore.toFixed(1)
                          : 'N/A'}{' '}
                        &nbsp;|&nbsp; Pass rate:{' '}
                        {analytics.passRate !== null ? `${analytics.passRate.toFixed(0)}%` : 'N/A'}
                      </Typography>
                      {aiConfigured && (
                        <>
                          <AiInsightCard
                            title={`Score Distribution — ${analytics.assignmentTitle}`}
                            response={scoreDistResponses.get(analytics.assignmentId) ?? null}
                            loading={Boolean(aiLoadingMap[analytics.assignmentId])}
                            error={aiErrorMap[analytics.assignmentId] ?? null}
                            isConfigured={aiConfigured}
                            onRetry={() => {
                              void generateScoreDistInsight(analytics);
                            }}
                          />
                          {!scoreDistResponses.has(analytics.assignmentId) &&
                            !aiLoadingMap[analytics.assignmentId] && (
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<InsightsIcon />}
                                onClick={() => {
                                  void generateScoreDistInsight(analytics);
                                }}
                                sx={{ mt: 1, alignSelf: 'flex-start' }}
                              >
                                AI Interpret
                              </Button>
                            )}
                        </>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      <Typography variant="h6" fontWeight={600} sx={{ mb: 2, mt: 4 }}>
        Student Performance
      </Typography>
      {studentPerformanceList.length === 0 ? (
        <Box sx={{ py: 2, textAlign: 'center', color: 'text.secondary' }}>
          No enrolled students yet.
        </Box>
      ) : (
        <Grid container spacing={3}>
          {studentPerformanceList.map((perf) => (
            <Grid key={perf.studentId} item xs={12} md={6}>
              <Card>
                <CardContent>
                  <StudentPerformanceTrend
                    studentName={perf.studentName}
                    scores={perf.scores}
                    averagePercentage={perf.averagePercentage}
                    trend={perf.trend}
                    includeUnreleased
                  />
                  <Stack spacing={1} sx={{ mt: 2 }}>
                    {aiConfigured && (
                      <>
                        <AiInsightCard
                          title={`Performance — ${perf.studentName}`}
                          response={studentPerfResponses.get(perf.studentId) ?? null}
                          loading={Boolean(aiLoadingMap[perf.studentId])}
                          error={aiErrorMap[perf.studentId] ?? null}
                          isConfigured={aiConfigured}
                          onRetry={() => {
                            void generateStudentPerfInsight(perf);
                          }}
                        />
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                          {!studentPerfResponses.has(perf.studentId) &&
                            !aiLoadingMap[perf.studentId] && (
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<InsightsIcon />}
                                onClick={() => {
                                  void generateStudentPerfInsight(perf);
                                }}
                              >
                                AI Analyze
                              </Button>
                            )}
                          <Button
                            size="small"
                            variant="outlined"
                            color={
                              (perf.averagePercentage !== null && perf.averagePercentage < 60) ||
                              perf.trend === 'declining'
                                ? 'warning'
                                : 'primary'
                            }
                            startIcon={<MailOutlineIcon />}
                            onClick={() => {
                              void handleDraftOutreach(perf);
                            }}
                          >
                            Draft Outreach
                          </Button>
                        </Stack>
                      </>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog
        open={Boolean(outreachStudent)}
        onClose={() => setOutreachStudent(null)}
        title={`Check-In Message — ${outreachStudent?.studentName ?? ''}`}
        actions={
          <>
            <Button variant="text" onClick={() => setOutreachStudent(null)}>
              Close
            </Button>
            {outreachStudent && (
              <Button
                variant="outlined"
                disabled={outreachLoading}
                onClick={() => {
                  void handleDraftOutreach(outreachStudent);
                }}
              >
                Regenerate
              </Button>
            )}
            <Button
              variant="contained"
              startIcon={<ContentCopyIcon />}
              disabled={!outreachDraft || outreachLoading}
              onClick={() => {
                void handleCopyOutreach();
              }}
            >
              Copy Message
            </Button>
          </>
        }
      >
        {outreachLoading ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 3 }}>
            <CircularProgress size={22} />
            <Typography variant="body2">Drafting personalized check-in message...</Typography>
          </Box>
        ) : outreachError ? (
          <Alert severity="error">{outreachError}</Alert>
        ) : outreachDraft ? (
          <Stack spacing={2}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Subject
              </Typography>
              <Typography variant="subtitle2" fontWeight={700}>
                {outreachDraft.subject}
              </Typography>
            </Box>
            <Box
              sx={{
                p: 2,
                borderRadius: 1.5,
                bgcolor: 'action.hover',
                whiteSpace: 'pre-wrap',
              }}
            >
              <Typography variant="body2">{outreachDraft.message}</Typography>
            </Box>
            <Typography variant="caption" color="text.secondary">
              Drafted by {outreachDraft.model} • Copy and paste into email or private comments.
            </Typography>
          </Stack>
        ) : null}
      </Dialog>
    </Box>
  );
};
