import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import HistoryIcon from '@mui/icons-material/History';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type {
  Assignment,
  GradeHistoryEntry,
  QuestionGrade,
  Submission,
} from '../../shared/types';
import { assignmentService } from '../assignment/assignmentService';
import { submissionService } from '../submission/submissionService';
import { gradingService } from './gradingService';
import { PrivateCommentThread } from '../comments/PrivateCommentThread';
import { formatDateTime } from '../../shared/utils/date';
import { Button, Dialog, LoadingButton, Skeleton } from '../../shared/components/ui';

export const GradingPanel: React.FC = () => {
  const { user } = useAuth();
  const { classroomId, assignmentId, submissionId } = useParams<{
    classroomId: string;
    assignmentId: string;
    submissionId: string;
  }>();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [questionGrades, setQuestionGrades] = useState<QuestionGrade[]>([]);
  const [directGrade, setDirectGrade] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<GradeHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!classroomId || !assignmentId || !submissionId) return;
    setLoading(true);
    Promise.all([
      assignmentService.getAssignment(classroomId, assignmentId),
      submissionService.getStudentSubmission(classroomId, assignmentId, submissionId),
    ])
      .then(([asg, sub]) => {
        setAssignment(asg);
        setSubmission(sub);
        if (sub) {
          setFeedback(sub.feedback || '');
          setDirectGrade(sub.grade ?? 0);

          if (asg?.questions && asg.questions.length > 0) {
            const existingMap = new Map(
              (sub.questionGrades || []).map((qg) => [qg.questionId, qg])
            );
            const answerMap = new Map((sub.answers || []).map((a) => [a.questionId, a]));

            const initialQGs: QuestionGrade[] = asg.questions.map((q) => {
              const prev = existingMap.get(q.id);
              if (prev) return prev;
              if (q.type === 'mcq') {
                const ans = answerMap.get(q.id);
                const isCorrect =
                  ans?.selectedOptionIndex !== undefined &&
                  ans.selectedOptionIndex === q.correctOptionIndex;
                return {
                  questionId: q.id,
                  marksAwarded: isCorrect ? q.marks : 0,
                  maxMarks: q.marks,
                  feedback: '',
                };
              }
              return {
                questionId: q.id,
                marksAwarded: 0,
                maxMarks: q.marks,
                feedback: '',
              };
            });
            setQuestionGrades(initialQGs);
          }
        }
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load submission'))
      .finally(() => setLoading(false));
  }, [classroomId, assignmentId, submissionId, toast]);

  const maxPoints = useMemo(() => {
    if (assignment?.questions && assignment.questions.length > 0) {
      return questionGrades.reduce((sum, q) => sum + Number(q.maxMarks || 0), 0);
    }
    return assignment?.maxPoints ?? 100;
  }, [assignment, questionGrades]);

  const totalGrade = useMemo(() => {
    if (assignment?.questions && assignment.questions.length > 0) {
      return questionGrades.reduce((sum, q) => sum + Number(q.marksAwarded || 0), 0);
    }
    return Number(directGrade || 0);
  }, [assignment, questionGrades, directGrade]);

  const handleSaveGrade = async () => {
    if (!classroomId || !assignmentId || !submissionId || !user?.uid) return;
    setSaving(true);
    try {
      const result = await gradingService.gradeSubmission(
        classroomId,
        assignmentId,
        submissionId,
        user.uid,
        {
          questionGrades,
          directGrade,
          feedback,
        }
      );
      setSubmission((prev) =>
        prev
          ? {
              ...prev,
              grade: result.totalGrade,
              maxPoints: result.maxPoints,
              feedback,
              status: 'graded',
            }
          : prev
      );
      toast.success('Grade saved and recorded in history');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save grade');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRelease = async () => {
    if (!classroomId || !assignmentId || !submissionId || !submission) return;
    const nextReleased = !submission.isReleased;
    try {
      await gradingService.toggleGradeRelease(
        classroomId,
        assignmentId,
        submissionId,
        nextReleased
      );
      setSubmission((prev) => (prev ? { ...prev, isReleased: nextReleased } : prev));
      toast.success(nextReleased ? 'Grade released to student' : 'Grade hidden from student');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to toggle release');
    }
  };

  const openHistory = async () => {
    if (!classroomId || !assignmentId || !submissionId) return;
    setHistoryOpen(true);
    try {
      const list = await gradingService.getGradeHistory(classroomId, assignmentId, submissionId);
      setHistory(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load grade history');
    }
  };

  if (!classroomId || !assignmentId || !submissionId) return null;

  if (loading) {
    return (
      <Stack spacing={2}>
        <Skeleton height={140} variant="rounded" />
        <Skeleton height={240} variant="rounded" />
      </Stack>
    );
  }

  if (!assignment || !submission) {
    return <Alert severity="error">Submission or assignment not found.</Alert>;
  }

  const answerMap = new Map((submission.answers || []).map((a) => [a.questionId, a]));

  return (
    <Stack spacing={3}>
      <Box>
        <Button
          variant="text"
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={() =>
            navigate(`/teacher/classroom/${classroomId}/assignments/${assignmentId}/submissions`)
          }
        >
          Back to Submissions
        </Button>
      </Box>

      <Card>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
            spacing={2}
          >
            <Box>
              <Typography variant="h4" fontWeight={700}>
                {assignment.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Student: <strong>{submission.studentName}</strong> • Attempt #{submission.attemptNumber}{' '}
                • Submitted {formatDateTime(submission.submittedAt)}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" startIcon={<HistoryIcon />} onClick={() => { void openHistory(); }}>
                Grade History
              </Button>
              <Button
                variant={submission.isReleased ? 'outlined' : 'contained'}
                color={submission.isReleased ? 'warning' : 'success'}
                startIcon={submission.isReleased ? <VisibilityOffIcon /> : <VisibilityIcon />}
                onClick={() => { void handleToggleRelease(); }}
              >
                {submission.isReleased ? 'Unrelease Grade' : 'Release Grade'}
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Stack spacing={2.5}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>
                  Student Submission
                </Typography>
                {submission.content ? (
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>
                    {submission.content}
                  </Typography>
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    No written text notes provided.
                  </Typography>
                )}

                {submission.attachments && submission.attachments.length > 0 && (
                  <Stack direction="row" flexWrap="wrap" gap={1}>
                    {submission.attachments.map((att) => (
                      <Chip
                        key={att.id}
                        icon={<AttachFileIcon />}
                        label={att.name}
                        component={Link}
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        clickable
                        variant="outlined"
                      />
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>

            {assignment.questions && assignment.questions.length > 0 && (
              <Stack spacing={2}>
                {assignment.questions.map((q, i) => {
                  const ans = answerMap.get(q.id);
                  const qgIndex = questionGrades.findIndex((item) => item.questionId === q.id);
                  const qg = questionGrades[qgIndex];
                  const isMcqCorrect =
                    q.type === 'mcq' &&
                    ans?.selectedOptionIndex !== undefined &&
                    ans.selectedOptionIndex === q.correctOptionIndex;

                  return (
                    <Card key={q.id} variant="outlined">
                      <CardContent>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          sx={{ mb: 1 }}
                        >
                          <Typography variant="subtitle1" fontWeight={700}>
                            Q{i + 1}. {q.text}
                          </Typography>
                          {q.type === 'mcq' && (
                            <Chip
                              icon={isMcqCorrect ? <CheckCircleIcon /> : <CancelIcon />}
                              label={isMcqCorrect ? 'Auto-check: Correct' : 'Auto-check: Incorrect'}
                              color={isMcqCorrect ? 'success' : 'error'}
                              size="small"
                            />
                          )}
                        </Stack>

                        {q.type === 'mcq' ? (
                          <Box sx={{ mb: 1.5 }}>
                            <Typography variant="body2">
                              Student Answer:{' '}
                              <strong>
                                {ans?.selectedOptionIndex !== undefined
                                  ? q.options?.[ans.selectedOptionIndex] || 'N/A'
                                  : 'Not answered'}
                              </strong>
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Correct Answer:{' '}
                              {q.correctOptionIndex !== undefined
                                ? q.options?.[q.correctOptionIndex]
                                : '—'}
                            </Typography>
                          </Box>
                        ) : (
                          <Box sx={{ mb: 1.5 }}>
                            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                              <strong>Student Answer:</strong>{' '}
                              {ans?.writtenAnswer || 'Not answered'}
                            </Typography>
                            {q.expectedAnswer && (
                              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                                Expected Reference: {q.expectedAnswer}
                              </Typography>
                            )}
                          </Box>
                        )}

                        {qg && (
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                            <TextField
                              label={`Marks (max ${qg.maxMarks})`}
                              type="number"
                              size="small"
                              sx={{ maxWidth: 160 }}
                              inputProps={{ min: 0, max: qg.maxMarks, step: 0.5 }}
                              value={qg.marksAwarded}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setQuestionGrades((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qgIndex ? { ...item, marksAwarded: val } : item
                                  )
                                );
                              }}
                            />
                            <TextField
                              label="Question Feedback"
                              size="small"
                              fullWidth
                              value={qg.feedback || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setQuestionGrades((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qgIndex ? { ...item, feedback: val } : item
                                  )
                                );
                              }}
                            />
                          </Stack>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </Stack>
            )}
          </Stack>
        </Grid>

        <Grid item xs={12} md={5}>
          <Stack spacing={2.5}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                  Grade Summary
                </Typography>
                <Typography variant="h3" fontWeight={700} color="primary.main" sx={{ mb: 2 }}>
                  {totalGrade} / {maxPoints}
                </Typography>

                {(!assignment.questions || assignment.questions.length === 0) && (
                  <TextField
                    label={`Score (out of ${maxPoints})`}
                    type="number"
                    size="small"
                    fullWidth
                    inputProps={{ min: 0, max: maxPoints, step: 0.5 }}
                    value={directGrade}
                    onChange={(e) => setDirectGrade(Number(e.target.value))}
                    sx={{ mb: 2 }}
                  />
                )}

                <TextField
                  label="Overall Feedback"
                  multiline
                  rows={3}
                  size="small"
                  fullWidth
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  sx={{ mb: 2 }}
                />

                <LoadingButton
                  variant="contained"
                  fullWidth
                  loading={saving}
                  onClick={() => { void handleSaveGrade(); }}
                >
                  Save Grade
                </LoadingButton>
              </CardContent>
            </Card>

            <PrivateCommentThread
              classroomId={classroomId}
              assignmentId={assignmentId}
              submissionId={submissionId}
            />
          </Stack>
        </Grid>
      </Grid>

      <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} title="Grade Modification History">
        {history.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No grade changes recorded yet.
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {history.map((entry) => (
              <Box key={entry.id} sx={{ p: 1.5, borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="subtitle2" fontWeight={700}>
                    {entry.grade} / {entry.maxPoints}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatDateTime(entry.gradedAt)}
                  </Typography>
                </Stack>
                {entry.feedback && (
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {entry.feedback}
                  </Typography>
                )}
                <Divider sx={{ mt: 1 }} />
              </Box>
            ))}
          </Stack>
        )}
      </Dialog>
    </Stack>
  );
};
