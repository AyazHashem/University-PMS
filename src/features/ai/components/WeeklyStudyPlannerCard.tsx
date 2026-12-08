import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import type { ChipProps } from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import EditNoteIcon from '@mui/icons-material/EditNote';
import type { UserEnrollment } from '../../../shared/types';
import { assignmentService } from '../../assignment/assignmentService';
import { submissionService } from '../../submission/submissionService';
import { toJsDate } from '../../../shared/utils/date';
import { useToast } from '../../../shared/hooks/useToast';
import { openRouter } from '../openRouterService';
import { generateCrossCourseWeeklyPlan } from '../studentAiService';
import type {
  CourseFeeling,
  CourseWeeklyCheckIn,
  CrossCourseMetrics,
  WeeklyStudyPlanResult,
} from '../types';
import { Button, LoadingButton } from '../../../shared/components/ui';

function getCurrentWeekKey(): string {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const days = Math.floor((now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24));
  const week = Math.ceil((days + startOfYear.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

interface StoredWeeklyState {
  checkIns: Record<string, { feeling: CourseFeeling; notes: string }>;
  weeklyHours: number;
  plan: WeeklyStudyPlanResult | null;
}

interface WeeklyStudyPlannerCardProps {
  uid: string;
  enrollments: UserEnrollment[];
}

export const WeeklyStudyPlannerCard: React.FC<WeeklyStudyPlannerCardProps> = ({
  uid,
  enrollments,
}) => {
  const { toast } = useToast();
  const isConfigured = openRouter.isConfigured();
  const weekKey = useMemo(() => getCurrentWeekKey(), []);
  const storageKey = `weekly-study-plan:${uid}:${weekKey}`;

  const [checkInsMap, setCheckInsMap] = useState<
    Record<string, { feeling: CourseFeeling; notes: string }>
  >({});
  const [weeklyHours, setWeeklyHours] = useState<number>(12);
  const [plan, setPlan] = useState<WeeklyStudyPlanResult | null>(null);
  const [showCheckInForm, setShowCheckInForm] = useState<boolean>(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem(storageKey);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw) as StoredWeeklyState;
        if (saved.checkIns) setCheckInsMap(saved.checkIns);
        if (typeof saved.weeklyHours === 'number') setWeeklyHours(saved.weeklyHours);
        if (saved.plan) {
          setPlan(saved.plan);
          setShowCheckInForm(false);
        }
      }
    } catch {
      // Ignore malformed localStorage entries
    }
  }, [storageKey]);

  const persistState = (
    nextCheckIns: Record<string, { feeling: CourseFeeling; notes: string }>,
    nextHours: number,
    nextPlan: WeeklyStudyPlanResult | null
  ) => {
    try {
      const payload: StoredWeeklyState = {
        checkIns: nextCheckIns,
        weeklyHours: nextHours,
        plan: nextPlan,
      };
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  };

  const updateFeeling = (classroomId: string, feeling: CourseFeeling) => {
    setCheckInsMap((prev) => {
      const current = prev[classroomId] || { feeling: 'on-track', notes: '' };
      return { ...prev, [classroomId]: { ...current, feeling } };
    });
  };

  const updateNotes = (classroomId: string, notes: string) => {
    setCheckInsMap((prev) => {
      const current = prev[classroomId] || { feeling: 'on-track', notes: '' };
      return { ...prev, [classroomId]: { ...current, notes } };
    });
  };

  const handleGeneratePlan = async () => {
    if (enrollments.length === 0) return;
    setGenerating(true);
    setError(null);

    try {
      const now = new Date();
      const metrics: CrossCourseMetrics[] = await Promise.all(
        enrollments.map(async (enr) => {
          const assignments = await assignmentService
            .getAssignments(enr.classroomId, false)
            .catch(() => []);
          const subResults = await Promise.all(
            assignments.map((a) =>
              submissionService
                .getStudentSubmission(enr.classroomId, a.id, uid)
                .catch(() => null)
            )
          );
          const submissions = subResults.filter(
            (s): s is NonNullable<typeof s> => s !== null
          );
          const subByAsg = new Map(submissions.map((s) => [s.assignmentId, s]));

          const submittedAssignments = submissions.filter(
            (s) => s.status === 'submitted' || s.status === 'graded' || s.status === 'returned'
          ).length;
          const lateAssignments = submissions.filter((s) => Boolean(s.isLate)).length;
          const missedAssignments = Math.max(0, assignments.length - submittedAssignments);

          const releasedGraded = submissions.filter(
            (s) => s.isReleased && typeof s.grade === 'number' && (s.maxPoints ?? 0) > 0
          );
          const averagePercentage =
            releasedGraded.length > 0
              ? releasedGraded.reduce(
                  (sum, s) => sum + ((s.grade ?? 0) / (s.maxPoints ?? 100)) * 100,
                  0
                ) / releasedGraded.length
              : null;

          const upcomingDeadlines = assignments
            .map((a) => {
              const due = toJsDate(a.dueDate);
              if (!due || due < now) return null;
              return {
                title: a.title,
                dueDate: due.toISOString(),
                submitted: subByAsg.has(a.id),
              };
            })
            .filter((d): d is NonNullable<typeof d> => d !== null);

          return {
            classroomId: enr.classroomId,
            classroomName: enr.classroomName,
            courseCode: enr.courseCode,
            sectionCode: enr.sectionCode,
            totalAssignments: assignments.length,
            submittedAssignments,
            missedAssignments,
            lateAssignments,
            averagePercentage,
            upcomingDeadlines,
          };
        })
      );

      const checkIns: CourseWeeklyCheckIn[] = enrollments.map((enr) => ({
        classroomId: enr.classroomId,
        classroomName: enr.classroomName,
        courseCode: enr.courseCode,
        feeling: checkInsMap[enr.classroomId]?.feeling ?? 'on-track',
        notes: checkInsMap[enr.classroomId]?.notes ?? '',
      }));

      const generated = await generateCrossCourseWeeklyPlan(metrics, checkIns, weeklyHours);
      setPlan(generated);
      setShowCheckInForm(false);
      persistState(checkInsMap, weeklyHours, generated);
      toast.success('Weekly study plan generated!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate weekly study plan';
      setError(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyPlan = async () => {
    if (!plan) return;
    const text = [
      `Weekly Study Plan (${weekKey})`,
      plan.summary,
      '',
      'Priority Courses:',
      ...plan.priorityCourses.map(
        (p) => `- [${p.priority.toUpperCase()}] ${p.classroomName}: ${p.reason}`
      ),
      '',
      'Schedule:',
      ...plan.schedule.map(
        (d) =>
          `${d.day} (${d.estimatedHours}h) — ${d.focus}\n${d.tasks.map((t) => `  • ${t}`).join('\n')}`
      ),
      ...(plan.tips.length > 0 ? ['', 'Tips:', ...plan.tips.map((t) => `- ${t}`)] : []),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      toast.success('Weekly study plan copied to clipboard');
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

  if (enrollments.length === 0) {
    return null;
  }

  const priorityColor = (priority: 'high' | 'medium' | 'low'): ChipProps['color'] => {
    if (priority === 'high') return 'error';
    if (priority === 'medium') return 'warning';
    return 'success';
  };

  return (
    <Card sx={{ mb: 4 }}>
      <CardContent>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ sm: 'center' }}
          spacing={1.5}
          sx={{ mb: 2 }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <CalendarMonthIcon color="primary" />
            <Box>
              <Typography variant="h6" fontWeight={700}>
                Weekly Check-In &amp; AI Study Planner ({weekKey})
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Tell us where you feel ahead or behind across your courses to build a realistic weekly plan.
              </Typography>
            </Box>
          </Stack>

          {plan && (
            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<EditNoteIcon />}
                onClick={() => setShowCheckInForm((prev) => !prev)}
              >
                {showCheckInForm ? 'View Plan' : 'Update Check-In'}
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<ContentCopyIcon />}
                onClick={() => {
                  void handleCopyPlan();
                }}
              >
                Copy Plan
              </Button>
            </Stack>
          )}
        </Stack>

        {!isConfigured && (
          <Alert severity="info">
            Add <code>VITE_OPENROUTER_API_KEY</code> to <code>.env.local</code> to enable the AI Weekly Study Planner.
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {isConfigured && showCheckInForm && (
          <Stack spacing={2}>
            {enrollments.map((enr) => {
              const current = checkInsMap[enr.classroomId] || {
                feeling: 'on-track' as CourseFeeling,
                notes: '',
              };
              return (
                <Box
                  key={enr.classroomId}
                  sx={{
                    p: 1.5,
                    borderRadius: 1.5,
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    spacing={1.5}
                    alignItems={{ md: 'center' }}
                    justifyContent="space-between"
                  >
                    <Box sx={{ minWidth: 200 }}>
                      <Typography variant="subtitle2" fontWeight={700}>
                        {enr.classroomName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {enr.teacherName}
                      </Typography>
                    </Box>

                    <ToggleButtonGroup
                      size="small"
                      exclusive
                      value={current.feeling}
                      onChange={(_, val: CourseFeeling | null) => {
                        if (val) updateFeeling(enr.classroomId, val);
                      }}
                    >
                      <ToggleButton value="behind" color="error">
                        Behind
                      </ToggleButton>
                      <ToggleButton value="on-track" color="primary">
                        On Track
                      </ToggleButton>
                      <ToggleButton value="ahead" color="success">
                        Ahead
                      </ToggleButton>
                    </ToggleButtonGroup>

                    <TextField
                      size="small"
                      placeholder="Optional note (e.g. exam Friday, stuck on lab 3)"
                      value={current.notes}
                      onChange={(e) => updateNotes(enr.classroomId, e.target.value)}
                      sx={{ flexGrow: 1, maxWidth: { md: 340 } }}
                    />
                  </Stack>
                </Box>
              );
            })}

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              alignItems={{ sm: 'center' }}
              justifyContent="space-between"
            >
              <TextField
                label="Available Study Hours This Week"
                type="number"
                size="small"
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: 2, max: 70 }}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Math.max(1, Number(e.target.value) || 1))}
                sx={{ minWidth: 260, width: { xs: '100%', sm: 260 } }}
              />
              <LoadingButton
                variant="contained"
                startIcon={<AutoAwesomeIcon />}
                loading={generating}
                onClick={() => {
                  void handleGeneratePlan();
                }}
              >
                {plan ? 'Regenerate Weekly Plan' : 'Generate Weekly Study Plan'}
              </LoadingButton>
            </Stack>
          </Stack>
        )}

        {plan && !showCheckInForm && (
          <Stack spacing={2.5}>
            <Typography variant="body1">{plan.summary}</Typography>

            {plan.priorityCourses.length > 0 && (
              <Box>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                  Course Priorities
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {plan.priorityCourses.map((pc, idx) => (
                    <Chip
                      key={`${pc.classroomName}-${idx}`}
                      color={priorityColor(pc.priority)}
                      variant="outlined"
                      label={`${pc.classroomName} (${pc.priority.toUpperCase()}): ${pc.reason}`}
                    />
                  ))}
                </Stack>
              </Box>
            )}

            <Divider />

            <Box>
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                7-Day Study Schedule
              </Typography>
              <Grid container spacing={1.5}>
                {plan.schedule.map((day, idx) => (
                  <Grid key={`${day.day}-${idx}`} item xs={12} sm={6} md={4}>
                    <Box
                      sx={{
                        p: 1.5,
                        height: '100%',
                        borderRadius: 1.5,
                        border: '1px solid',
                        borderColor: 'divider',
                        bgcolor: 'background.default',
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
                        <Typography variant="subtitle2" fontWeight={700}>
                          {day.day}
                        </Typography>
                        <Chip label={`${day.estimatedHours}h`} size="small" />
                      </Stack>
                      <Typography variant="caption" color="primary.main" fontWeight={600} display="block" sx={{ mb: 0.75 }}>
                        {day.focus}
                      </Typography>
                      <Stack spacing={0.5}>
                        {day.tasks.map((task, tIdx) => (
                          <Typography key={tIdx} variant="body2">
                            • {task}
                          </Typography>
                        ))}
                      </Stack>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Box>

            {plan.tips.length > 0 && (
              <Box>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                  Coach Tips
                </Typography>
                <Stack spacing={0.5}>
                  {plan.tips.map((tip, idx) => (
                    <Typography key={idx} variant="body2" color="text.secondary">
                      • {tip}
                    </Typography>
                  ))}
                </Stack>
              </Box>
            )}

            <Typography variant="caption" color="text.secondary">
              Generated by {plan.model}
            </Typography>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};
