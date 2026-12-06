import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import type { ChipProps } from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import InsightsIcon from '@mui/icons-material/Insights';
import WarningIcon from '@mui/icons-material/Warning';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import RemoveIcon from '@mui/icons-material/Remove';
import { useAuth } from '../../../shared/hooks/useAuth';
import { useToast } from '../../../shared/hooks/useToast';
import { toJsDate } from '../../../shared/utils/date';
import type { UserEnrollment } from '../../../shared/types';
import { enrollmentService } from '../../enrollment/enrollmentService';
import { assignmentService } from '../../assignment/assignmentService';
import { submissionService } from '../../submission/submissionService';
import { useStudentAnalytics } from '../hooks/useStudentAnalytics';
import { useDeadlineReminders } from '../hooks/useDeadlineReminders';
import { DeadlineCountdown } from './DeadlineCountdown';
import { AiInsightCard } from '../../ai/components/AiInsightCard';
import { useAiInsights } from '../../ai/hooks/useAiInsights';
import {
  generateFallingBehindInsight,
  generateCatchUpPlan,
} from '../../ai/studentAiService';
import type { AiInsightResponse } from '../../ai/types';
import type {
  ComputeStudentAnalyticsInput,
  StudentAnalytics,
  StudentReminderPreference,
} from '../types';

interface StudentAnalyticsPageProps {
  classroomId?: string;
}

export const StudentAnalyticsPage: React.FC<StudentAnalyticsPageProps> = ({
  classroomId: classroomIdProp,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { computeStudentAnalytics } = useStudentAnalytics();
  const { classroomId: classroomIdFromParams } = useParams<{ classroomId: string }>();
  const { isConfigured: aiConfigured } = useAiInsights('student');

  const classroomId = classroomIdProp || classroomIdFromParams || '';
  const uid = user?.uid || '';

  const [enrollment, setEnrollment] = useState<UserEnrollment | null>(null);
  const [assignments, setAssignments] = useState<
    Array<{
      id: string;
      title: string;
      dueDate: Date | null;
      maxPoints: number | undefined;
      status: string;
      allowLateSubmission: boolean;
    }>
  >([]);
  const [submissions, setSubmissions] = useState<
    Array<{
      id: string;
      assignmentId: string;
      studentId: string;
      status: string;
      grade?: number;
      maxPoints?: number;
      submittedAt?: Date | null;
      isLate?: boolean;
      isReleased: boolean;
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [fallingBehindResponse, setFallingBehindResponse] = useState<AiInsightResponse | null>(
    null
  );
  const [catchUpResponse, setCatchUpResponse] = useState<AiInsightResponse | null>(null);
  const [aiFallingBehindLoading, setAiFallingBehindLoading] = useState(false);
  const [aiCatchUpLoading, setAiCatchUpLoading] = useState(false);
  const [fallingBehindError, setFallingBehindError] = useState<string | null>(null);
  const [catchUpError, setCatchUpError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!classroomId || !uid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [enrList, asg] = await Promise.all([
        enrollmentService.getStudentEnrollments(uid),
        assignmentService.getAssignments(classroomId, false),
      ]);

      const myEnrollment = (enrList || []).find((e) => e.classroomId === classroomId);
      setEnrollment(myEnrollment ?? null);

      const normalizedAsg = (asg || []).map((a) => ({
        id: a.id,
        title: a.title,
        dueDate: toJsDate(a.dueDate),
        maxPoints: a.maxPoints ?? undefined,
        status: a.status,
        allowLateSubmission: a.allowLateSubmission,
      }));
      setAssignments(normalizedAsg);

      const subResults = await Promise.all(
        normalizedAsg.map((a) =>
          submissionService.getStudentSubmission(classroomId, a.id, uid).catch(() => null)
        )
      );

      setSubmissions(
        subResults
          .filter((s): s is NonNullable<typeof s> => s !== null)
          .map((s) => ({
            id: s.id,
            assignmentId: s.assignmentId,
            studentId: s.studentId,
            status: s.status,
            grade: s.grade,
            maxPoints: s.maxPoints,
            submittedAt: toJsDate(s.submittedAt),
            isLate: s.isLate,
            isReleased: s.isReleased,
          }))
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [classroomId, uid, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const input: ComputeStudentAnalyticsInput = useMemo(
    () => ({
      classroomId,
      classroomName: enrollment?.classroomName ?? '',
      courseCode: enrollment?.courseCode ?? '',
      sectionCode: enrollment?.sectionCode ?? '',
      assignments,
      submissions,
    }),
    [classroomId, enrollment, assignments, submissions]
  );

  const analytics: StudentAnalytics = useMemo(
    () => computeStudentAnalytics(input),
    [computeStudentAnalytics, input]
  );

  const reminderAssignments = useMemo(() => {
    if (!enrollment || !classroomId) return [];
    return assignments
      .filter((a) => Boolean(a.dueDate))
      .map((a) => ({
        id: a.id,
        title: a.title,
        dueDate: a.dueDate!,
        classroomId,
        classroomName: enrollment.classroomName,
      }));
  }, [enrollment, assignments, classroomId]);

  const preferences = useMemo(() => {
    const map: Record<string, StudentReminderPreference> = {};
    if (!uid || !classroomId) return map;
    reminderAssignments.forEach((a) => {
      const id = `${classroomId}_${a.id}_${uid}`;
      map[id] = {
        id,
        classroomId,
        assignmentId: a.id,
        studentId: uid,
        enabled: true,
        offsets: [10080, 1440, 60, 30, 10],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    });
    return map;
  }, [reminderAssignments, classroomId, uid]);

  const sentReminders = useMemo(() => ({}), []);

  const handleReminder = useCallback(
    (_assignmentId: string, offsetMinutes: number) => {
      toast.info(`Reminder logged: ${offsetMinutes} minutes before deadline`);
    },
    [toast]
  );

  useDeadlineReminders({
    assignments: reminderAssignments,
    sentReminders,
    preferences,
    onReminder: handleReminder,
  });

  const generateFallingBehind = useCallback(async () => {
    setAiFallingBehindLoading(true);
    setFallingBehindError(null);
    try {
      const res = await generateFallingBehindInsight(analytics);
      if (res) setFallingBehindResponse(res);
    } catch (err) {
      setFallingBehindError(err instanceof Error ? err.message : 'Failed to generate AI insight');
    } finally {
      setAiFallingBehindLoading(false);
    }
  }, [analytics]);

  const generateCatchUp = useCallback(async () => {
    setAiCatchUpLoading(true);
    setCatchUpError(null);
    try {
      const res = await generateCatchUpPlan(analytics);
      if (res) setCatchUpResponse(res);
    } catch (err) {
      setCatchUpError(err instanceof Error ? err.message : 'Failed to generate catch-up plan');
    } finally {
      setAiCatchUpLoading(false);
    }
  }, [analytics]);

  if (!classroomId || !user || !uid) {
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

  if (!enrollment) {
    return (
      <Alert severity="error" sx={{ mx: 2, my: 4 }}>
        Not enrolled in this classroom.
      </Alert>
    );
  }

  const riskChipColor = (level: StudentAnalytics['riskLevel']): ChipProps['color'] => {
    switch (level) {
      case 'high':
        return 'error';
      case 'medium':
        return 'warning';
      case 'low':
        return 'info';
      default:
        return 'success';
    }
  };

  const trendIcon = (trend: StudentAnalytics['gradeTrend']) => {
    switch (trend) {
      case 'improving':
        return <TrendingUpIcon sx={{ color: 'success.main' }} fontSize="small" />;
      case 'declining':
        return <TrendingDownIcon sx={{ color: 'error.main' }} fontSize="small" />;
      default:
        return <RemoveIcon sx={{ color: 'text.secondary' }} fontSize="small" />;
    }
  };

  const stats = [
    { label: 'Total Assignments', value: analytics.totalAssignments, icon: <AssignmentIcon /> },
    { label: 'Submitted', value: analytics.submittedAssignments, icon: <AssignmentIcon /> },
    { label: 'Missed', value: analytics.missedAssignments, icon: <WarningIcon /> },
    { label: 'Late', value: analytics.lateAssignments, icon: <WarningIcon /> },
  ];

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
            Course Analytics
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {enrollment.classroomName}
            {enrollment.courseCode || enrollment.sectionCode
              ? ` | ${enrollment.courseCode} – Section ${enrollment.sectionCode}`
              : ''}
          </Typography>
        </Box>
        <Button
          startIcon={<AssignmentIcon />}
          variant="outlined"
          onClick={() => navigate(`/student/classroom/${classroomId}?tab=classwork`)}
        >
          Go to Classwork
        </Button>
      </Stack>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            alignItems={{ sm: 'center' }}
            justifyContent="space-between"
          >
            <Box>
              <Typography variant="overline" color="text.secondary">
                Risk Level
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  label={analytics.riskLevel.charAt(0).toUpperCase() + analytics.riskLevel.slice(1)}
                  color={riskChipColor(analytics.riskLevel)}
                  size="medium"
                />
                {analytics.riskLevel !== 'none' && (
                  <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                    {analytics.riskReasons.join('; ')}
                  </Typography>
                )}
              </Stack>
            </Box>
            <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
              <Typography variant="h4" fontWeight={700}>
                {analytics.averagePercentage !== null
                  ? `${analytics.averagePercentage.toFixed(0)}%`
                  : 'N/A'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Average across {analytics.gradedAssignments} released assignment(s)
              </Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Box sx={{ mb: 3 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
          <InsightsIcon color="primary" />
          <Typography variant="h6" fontWeight={600}>
            AI Insights
          </Typography>
        </Stack>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <AiInsightCard
              title="Am I falling behind?"
              response={fallingBehindResponse}
              loading={aiFallingBehindLoading}
              error={fallingBehindError}
              isConfigured={aiConfigured}
              onRetry={() => {
                void generateFallingBehind();
              }}
            />
            {aiConfigured && !aiFallingBehindLoading && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<InsightsIcon />}
                onClick={() => {
                  void generateFallingBehind();
                }}
                sx={{ mt: 1 }}
              >
                {fallingBehindResponse ? 'Regenerate' : 'Generate AI Insight'}
              </Button>
            )}
          </Grid>
          <Grid item xs={12}>
            <AiInsightCard
              title="Catch-up plan"
              response={catchUpResponse}
              loading={aiCatchUpLoading}
              error={catchUpError}
              isConfigured={aiConfigured}
              onRetry={() => {
                void generateCatchUp();
              }}
            />
            {aiConfigured && !aiCatchUpLoading && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<InsightsIcon />}
                onClick={() => {
                  void generateCatchUp();
                }}
                sx={{ mt: 1 }}
              >
                {catchUpResponse ? 'Regenerate' : 'Generate Catch-Up Plan'}
              </Button>
            )}
          </Grid>
        </Grid>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {stats.map((s) => (
          <Grid key={s.label} item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="overline" color="text.secondary">
                  {s.label}
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="h4" fontWeight={700}>
                    {s.value}
                  </Typography>
                  {s.icon}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {analytics.gradeTrend && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Stack direction="row" spacing={2} alignItems="center">
              {trendIcon(analytics.gradeTrend)}
              <Typography variant="body1">
                Grade trend:{' '}
                <b>
                  {analytics.gradeTrend.charAt(0).toUpperCase() + analytics.gradeTrend.slice(1)}
                </b>
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      )}

      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Upcoming Deadlines &amp; Reminders
      </Typography>
      {analytics.upcomingDeadlines.length === 0 ? (
        <Box sx={{ py: 2, textAlign: 'center', color: 'text.secondary' }}>
          No upcoming deadlines with due dates.
        </Box>
      ) : (
        <Grid container spacing={2}>
          {analytics.upcomingDeadlines.map((deadline) => (
            <Grid key={deadline.assignmentId} item xs={12} sm={6} md={4}>
              <DeadlineCountdown
                assignmentTitle={deadline.assignmentTitle}
                dueDate={deadline.dueDate}
                submitted={deadline.submitted}
                classroomName={deadline.classroomName}
              />
            </Grid>
          ))}
        </Grid>
      )}

      <Typography variant="h6" fontWeight={600} sx={{ mb: 2, mt: 3 }}>
        Recent Grades
      </Typography>
      {analytics.recentGrades.length === 0 ? (
        <Box sx={{ py: 2, textAlign: 'center', color: 'text.secondary' }}>
          No released grades yet.
        </Box>
      ) : (
        <Grid container spacing={2}>
          {analytics.recentGrades.map((grade) => (
            <Grid key={grade.assignmentId} item xs={12} sm={6} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="subtitle2" fontWeight={600} noWrap>
                    {grade.assignmentTitle}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {grade.dueDate
                      ? `Due: ${new Date(grade.dueDate).toLocaleDateString()}`
                      : 'No due date'}
                    {grade.isLate ? ' · Late submission' : ''}
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="baseline" sx={{ mt: 1 }}>
                    {grade.score !== null && grade.maxPoints && grade.percentage !== null ? (
                      <>
                        <Typography variant="h6" fontWeight={700}>
                          {grade.score} / {grade.maxPoints}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          ({grade.percentage.toFixed(0)}%)
                        </Typography>
                      </>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Grade not released
                      </Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};
