import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControlLabel,
  Link,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type {
  Assignment,
  QuestionAnswer,
  Submission,
  SubmissionAttemptRecord,
} from '../../shared/types';
import { assignmentService } from '../assignment/assignmentService';
import { submissionService } from './submissionService';
import { PrivateCommentThread } from '../comments/PrivateCommentThread';
import { formatDateTime, isOverdue } from '../../shared/utils/date';
import { formatFileSize, marksToGrade } from '../../shared/utils/formatting';
import { Button, LoadingButton, Skeleton } from '../../shared/components/ui';
import { FileUploader } from '../../shared/components/forms/FileUploader';

export const StudentAssignmentPage: React.FC = () => {
  const { user } = useAuth();
  const { classroomId, assignmentId } = useParams<{
    classroomId: string;
    assignmentId: string;
  }>();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [attempts, setAttempts] = useState<SubmissionAttemptRecord[]>([]);
  const [content, setContent] = useState('');
  const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!classroomId || !assignmentId || !user?.uid) return;
    setLoading(true);

    assignmentService
      .getAssignment(classroomId, assignmentId)
      .then(setAssignment)
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load assignment'))
      .finally(() => setLoading(false));

    const unsub = submissionService.subscribeStudentSubmission(
      classroomId,
      assignmentId,
      user.uid,
      (sub) => {
        setSubmission(sub);
        if (sub) {
          setContent(sub.content || '');
          const map: Record<string, QuestionAnswer> = {};
          for (const ans of sub.answers || []) {
            map[ans.questionId] = ans;
          }
          setAnswers(map);
          submissionService
            .getSubmissionAttempts(classroomId, assignmentId, user.uid)
            .then(setAttempts)
            .catch(() => {});
        }
      }
    );

    return () => unsub();
  }, [classroomId, assignmentId, user?.uid, toast]);

  if (!classroomId || !assignmentId || !user) return null;

  const deadlinePassed = isOverdue(assignment?.dueDate);
  const submissionBlocked =
    assignment?.status === 'closed' ||
    (deadlinePassed && !assignment?.allowLateSubmission);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignment) return;

    const answerList = Object.values(answers);
    if (!content.trim() && files.length === 0 && answerList.length === 0) {
      toast.error('Please enter your response, answer questions, or attach files before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      await submissionService.submitAssignment(
        classroomId,
        assignmentId,
        {
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
        },
        {
          content,
          answers: answerList,
          files,
          existingAttachments: submission?.attachments || [],
        }
      );
      setFiles([]);
      toast.success(submission ? 'Resubmission recorded!' : 'Assignment submitted!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Stack spacing={2}>
        <Skeleton height={160} variant="rounded" />
        <Skeleton height={220} variant="rounded" />
      </Stack>
    );
  }

  if (!assignment) {
    return <Alert severity="error">Assignment not found.</Alert>;
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Button
          variant="text"
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/student/classroom/${classroomId}?tab=classwork`)}
        >
          Back to Classwork
        </Button>
      </Box>

      <Card>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ sm: 'flex-start' }}
            spacing={2}
          >
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <Chip label={assignment.type.toUpperCase()} size="small" color="primary" />
                <Chip
                  label={
                    assignment.isGraded ? `${assignment.maxPoints ?? 100} pts` : 'Ungraded'
                  }
                  size="small"
                  variant="outlined"
                />
                {submission && (
                  <Chip
                    icon={<CheckCircleIcon />}
                    label={`Attempt #${submission.attemptNumber} • ${submission.status}`}
                    size="small"
                    color="success"
                  />
                )}
              </Stack>
              <Typography variant="h4" fontWeight={700} gutterBottom>
                {assignment.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {assignment.dueDate
                  ? `Due: ${formatDateTime(assignment.dueDate)}`
                  : 'No deadline'}
                {assignment.allowLateSubmission
                  ? ` • Late submissions allowed${
                      assignment.latePenaltyPercent
                        ? ` (${assignment.latePenaltyPercent}% penalty)`
                        : ''
                    }`
                  : ''}
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
            {assignment.description}
          </Typography>

          {assignment.attachments && assignment.attachments.length > 0 && (
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
              {assignment.attachments.map((att) => (
                <Chip
                  key={att.id}
                  icon={<AttachFileIcon />}
                  label={`${att.name} (${formatFileSize(att.size)})`}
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

      {submission && submission.isReleased && submission.grade !== undefined ? (
        <Alert severity="success">
          <strong>
            Grade Released: {submission.grade} / {submission.maxPoints ?? assignment.maxPoints ?? 100} (
            {marksToGrade(
              submission.grade,
              submission.maxPoints ?? assignment.maxPoints ?? 100
            )}
            )
          </strong>
          {submission.feedback && (
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              Instructor Feedback: {submission.feedback}
            </Typography>
          )}
        </Alert>
      ) : submission && submission.status === 'graded' ? (
        <Alert severity="info">
          Your submission has been graded. The instructor has not released grades yet.
        </Alert>
      ) : null}

      {submissionBlocked && (
        <Alert severity="warning">
          {assignment.status === 'closed'
            ? 'This assignment is closed and no longer accepting submissions.'
            : 'The submission deadline has passed and late submissions are not permitted.'}
        </Alert>
      )}

      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={700} gutterBottom>
            {submission ? 'Your Submission (Resubmit before deadline)' : 'Submit Your Work'}
          </Typography>

          <Box component="form" onSubmit={(e) => { void handleSubmit(e); }}>
            <Stack spacing={2.5}>
              {assignment.questions && assignment.questions.length > 0 && (
                <Stack spacing={2}>
                  {assignment.questions.map((q, idx) => {
                    const currentAns = answers[q.id] || { questionId: q.id };
                    return (
                      <Card key={q.id} variant="outlined">
                        <CardContent>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                            sx={{ mb: 1 }}
                          >
                            <Typography variant="subtitle2" fontWeight={700}>
                              Q{idx + 1}. {q.text}
                            </Typography>
                            <Chip label={`${q.marks} pts`} size="small" />
                          </Stack>

                          {q.type === 'mcq' ? (
                            <RadioGroup
                              value={
                                currentAns.selectedOptionIndex !== undefined
                                  ? String(currentAns.selectedOptionIndex)
                                  : ''
                              }
                              onChange={(e) =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: {
                                    questionId: q.id,
                                    selectedOptionIndex: Number(e.target.value),
                                  },
                                }))
                              }
                            >
                              {(q.options || []).map((opt, optIdx) => (
                                <FormControlLabel
                                  key={optIdx}
                                  value={String(optIdx)}
                                  disabled={submissionBlocked}
                                  control={<Radio size="small" />}
                                  label={opt}
                                />
                              ))}
                            </RadioGroup>
                          ) : (
                            <TextField
                              label="Your Answer"
                              multiline
                              rows={3}
                              size="small"
                              fullWidth
                              disabled={submissionBlocked}
                              value={currentAns.writtenAnswer || ''}
                              onChange={(e) =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: {
                                    questionId: q.id,
                                    writtenAnswer: e.target.value,
                                  },
                                }))
                              }
                            />
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </Stack>
              )}

              <TextField
                label="Submission Notes / Written Response"
                multiline
                rows={4}
                size="small"
                fullWidth
                disabled={submissionBlocked}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />

              {submission?.attachments && submission.attachments.length > 0 && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                    Previously uploaded files:
                  </Typography>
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
                        size="small"
                      />
                    ))}
                  </Stack>
                </Box>
              )}

              <FileUploader
                selectedFiles={files}
                onFilesSelected={(newFiles) => setFiles((prev) => [...prev, ...newFiles])}
                onRemoveFile={(idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                onError={(msg) => toast.error(msg)}
                disabled={submissionBlocked}
                label="Attach Submission Files"
              />

              <Box display="flex" justifyContent="flex-end">
                <LoadingButton
                  type="submit"
                  variant="contained"
                  loading={submitting}
                  disabled={submissionBlocked}
                >
                  {submission ? 'Resubmit Assignment' : 'Submit Assignment'}
                </LoadingButton>
              </Box>
            </Stack>
          </Box>
        </CardContent>
      </Card>

      {attempts.length > 0 && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Previous Attempts ({attempts.length})
            </Typography>
            <Stack spacing={1}>
              {attempts.map((att) => (
                <Box
                  key={att.id}
                  sx={{ p: 1.5, borderRadius: 1.5, bgcolor: 'action.hover' }}
                >
                  <Typography variant="caption" fontWeight={600}>
                    Attempt #{att.attemptNumber} • {formatDateTime(att.submittedAt)}
                    {att.isLate ? ' (Late)' : ''}
                  </Typography>
                  {att.content && (
                    <Typography variant="body2" sx={{ mt: 0.5 }}>
                      {att.content}
                    </Typography>
                  )}
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}

      {submission && (
        <PrivateCommentThread
          classroomId={classroomId}
          assignmentId={assignmentId}
          submissionId={user.uid}
        />
      )}
    </Stack>
  );
};
