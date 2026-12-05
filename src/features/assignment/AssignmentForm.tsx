import React, { useMemo, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Checkbox,
  Divider,
  FormControlLabel,
  IconButton,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type {
  Assignment,
  AssignmentQuestion,
  AssignmentStatusValue,
  AssignmentTypeValue,
} from '../../shared/types';
import { assignmentService } from './assignmentService';
import { toJsDate } from '../../shared/utils/date';
import { Button, LoadingButton, Select } from '../../shared/components/ui';
import { FileUploader } from '../../shared/components/forms/FileUploader';

function toLocalDatetimeInputValue(date: Date | null): string {
  if (!date) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export interface AssignmentFormProps {
  classroomId: string;
  sectionId: string;
  onSave: (assignment: Assignment) => void;
  onCancel?: () => void;
  initialAssignment?: Assignment;
}

export const AssignmentForm: React.FC<AssignmentFormProps> = ({
  classroomId,
  sectionId,
  onSave,
  onCancel,
  initialAssignment,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [title, setTitle] = useState(initialAssignment?.title || '');
  const [description, setDescription] = useState(initialAssignment?.description || '');
  const [type, setType] = useState<AssignmentTypeValue>(initialAssignment?.type || 'homework');
  const [dueDateStr, setDueDateStr] = useState(() =>
    toLocalDatetimeInputValue(toJsDate(initialAssignment?.dueDate))
  );
  const [isGraded, setIsGraded] = useState<boolean>(initialAssignment?.isGraded ?? true);
  const [maxPoints, setMaxPoints] = useState<number>(initialAssignment?.maxPoints ?? 100);
  const [allowLateSubmission, setAllowLateSubmission] = useState<boolean>(
    initialAssignment?.allowLateSubmission ?? false
  );
  const [latePenaltyPercent, setLatePenaltyPercent] = useState<number>(
    initialAssignment?.latePenaltyPercent ?? 10
  );
  const [status, setStatus] = useState<AssignmentStatusValue>(
    initialAssignment?.status || 'published'
  );
  const [questions, setQuestions] = useState<AssignmentQuestion[]>(
    initialAssignment?.questions || []
  );
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

  const isQuizOrExam = type === 'quiz' || type === 'exam';
  const totalQuestionMarks = useMemo(
    () => questions.reduce((sum, q) => sum + Number(q.marks || 0), 0),
    [questions]
  );

  const handleTypeChange = (nextType: string) => {
    const typed = nextType as AssignmentTypeValue;
    setType(typed);
    if (typed === 'quiz' || typed === 'exam') {
      setIsGraded(true);
    }
  };

  const addQuestion = (qType: 'mcq' | 'written') => {
    const next: AssignmentQuestion = {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: qType,
      text: '',
      marks: 5,
      order: questions.length + 1,
      ...(qType === 'mcq'
        ? { options: ['Option A', 'Option B'], correctOptionIndex: 0 }
        : { expectedAnswer: '' }),
    };
    setQuestions((prev) => [...prev, next]);
  };

  const updateQuestion = (index: number, patch: Partial<AssignmentQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const removeQuestion = (index: number) => {
    setQuestions((prev) =>
      prev.filter((_, i) => i !== index).map((q, i) => ({ ...q, order: i + 1 }))
    );
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    const copy = [...questions];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setQuestions(copy.map((q, i) => ({ ...q, order: i + 1 })));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim() || !description.trim()) {
      toast.error('Title and description are required');
      return;
    }
    if (isQuizOrExam && questions.length === 0) {
      toast.error('Quizzes and exams require at least one question');
      return;
    }
    for (const q of questions) {
      if (!q.text.trim()) {
        toast.error(`Question #${q.order} text cannot be empty`);
        return;
      }
      if (q.marks <= 0) {
        toast.error(`Question #${q.order} marks must be greater than 0`);
        return;
      }
      if (q.type === 'mcq' && (!q.options || q.options.length < 2)) {
        toast.error(`MCQ Question #${q.order} requires at least 2 options`);
        return;
      }
    }

    const parsedDueDate = dueDateStr ? new Date(dueDateStr) : null;
    setSaving(true);
    try {
      if (initialAssignment) {
        await assignmentService.updateAssignment(classroomId, initialAssignment.id, {
          title: title.trim(),
          description: description.trim(),
          type,
          dueDate: parsedDueDate,
          isGraded: isQuizOrExam ? true : isGraded,
          maxPoints: isQuizOrExam ? totalQuestionMarks : isGraded ? maxPoints : undefined,
          allowLateSubmission,
          latePenaltyPercent: allowLateSubmission ? latePenaltyPercent : undefined,
          status,
          questions: isQuizOrExam || questions.length > 0 ? questions : undefined,
        });
        toast.success('Assignment updated');
        onSave({
          ...initialAssignment,
          title: title.trim(),
          description: description.trim(),
          type,
          dueDate: parsedDueDate,
          isGraded: isQuizOrExam ? true : isGraded,
          maxPoints: isQuizOrExam ? totalQuestionMarks : isGraded ? maxPoints : undefined,
          allowLateSubmission,
          status,
          questions,
        });
      } else {
        const created = await assignmentService.createAssignment(classroomId, {
          sectionId,
          title,
          description,
          type,
          authorId: user.uid,
          authorName: user.displayName || 'Instructor',
          dueDate: parsedDueDate,
          isGraded: isQuizOrExam ? true : isGraded,
          maxPoints: isQuizOrExam ? totalQuestionMarks : isGraded ? maxPoints : undefined,
          allowLateSubmission,
          latePenaltyPercent,
          status,
          questions: questions.length > 0 ? questions : undefined,
          files,
        });
        toast.success('Assignment created');
        onSave(created);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save assignment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box component="form" onSubmit={(e) => { void handleSave(e); }}>
      <Stack spacing={2.5} sx={{ pt: 0.5 }}>
        <TextField
          label="Title"
          size="small"
          required
          fullWidth
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <TextField
          label="Instructions / Description"
          multiline
          rows={3}
          size="small"
          required
          fullWidth
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Select
            label="Assignment Type"
            value={type}
            onChange={handleTypeChange}
            options={[
              { label: 'Homework', value: 'homework' },
              { label: 'Project', value: 'project' },
              { label: 'Quiz', value: 'quiz' },
              { label: 'Exam', value: 'exam' },
            ]}
          />
          <Select
            label="Status"
            value={status}
            onChange={(v) => setStatus(v as AssignmentStatusValue)}
            options={[
              { label: 'Published', value: 'published' },
              { label: 'Draft', value: 'draft' },
              { label: 'Closed', value: 'closed' },
            ]}
          />
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
          <TextField
            label="Due Date & Time (optional)"
            type="datetime-local"
            size="small"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={dueDateStr}
            onChange={(e) => setDueDateStr(e.target.value)}
          />
          {dueDateStr && (
            <Button size="small" variant="text" onClick={() => setDueDateStr('')}>
              Remove Deadline
            </Button>
          )}
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
          <FormControlLabel
            control={
              <Checkbox
                checked={isQuizOrExam ? true : isGraded}
                disabled={isQuizOrExam}
                onChange={(e) => setIsGraded(e.target.checked)}
              />
            }
            label="Graded Assignment"
          />
          {!isQuizOrExam && isGraded && (
            <TextField
              label="Max Points"
              type="number"
              size="small"
              sx={{ maxWidth: 160 }}
              value={maxPoints}
              onChange={(e) => setMaxPoints(Number(e.target.value))}
            />
          )}
          <FormControlLabel
            control={
              <Checkbox
                checked={allowLateSubmission}
                onChange={(e) => setAllowLateSubmission(e.target.checked)}
              />
            }
            label="Allow Late Submissions"
          />
          {allowLateSubmission && (
            <TextField
              label="Late Penalty (%)"
              type="number"
              size="small"
              sx={{ maxWidth: 160 }}
              value={latePenaltyPercent}
              onChange={(e) => setLatePenaltyPercent(Number(e.target.value))}
            />
          )}
        </Stack>

        {!initialAssignment && (
          <FileUploader
            selectedFiles={files}
            onFilesSelected={(newFiles) => setFiles((prev) => [...prev, ...newFiles])}
            onRemoveFile={(idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))}
            onError={(msg) => toast.error(msg)}
            label="Attach Reference Files"
          />
        )}

        {(isQuizOrExam || questions.length > 0) && (
          <>
            <Divider />
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
              <Typography variant="subtitle1" fontWeight={700}>
                Questions (Total Marks: {totalQuestionMarks})
              </Typography>
              <Stack direction="row" spacing={1}>
                <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => addQuestion('mcq')}>
                  Add MCQ
                </Button>
                <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => addQuestion('written')}>
                  Add Written
                </Button>
              </Stack>
            </Stack>

            <Stack spacing={2}>
              {questions.map((q, index) => (
                <Card key={q.id} variant="outlined" sx={{ p: 0 }}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                      <Typography variant="subtitle2" fontWeight={700}>
                        Q{index + 1} • {q.type === 'mcq' ? 'Multiple Choice' : 'Written Response'}
                      </Typography>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <TextField
                          label="Marks"
                          type="number"
                          size="small"
                          sx={{ width: 90 }}
                          value={q.marks}
                          onChange={(e) => updateQuestion(index, { marks: Number(e.target.value) })}
                        />
                        <IconButton size="small" disabled={index === 0} onClick={() => moveQuestion(index, -1)}>
                          <ArrowUpwardIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          disabled={index === questions.length - 1}
                          onClick={() => moveQuestion(index, 1)}
                        >
                          <ArrowDownwardIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => removeQuestion(index)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>

                    <TextField
                      label="Question Prompt"
                      fullWidth
                      size="small"
                      required
                      value={q.text}
                      onChange={(e) => updateQuestion(index, { text: e.target.value })}
                      sx={{ mb: 1.5 }}
                    />

                    {q.type === 'mcq' ? (
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Select the correct answer option:
                        </Typography>
                        <RadioGroup
                          value={String(q.correctOptionIndex ?? 0)}
                          onChange={(e) =>
                            updateQuestion(index, { correctOptionIndex: Number(e.target.value) })
                          }
                        >
                          {(q.options || []).map((opt, optIdx) => (
                            <Stack key={optIdx} direction="row" spacing={1} alignItems="center" sx={{ mt: 0.75 }}>
                              <Radio value={String(optIdx)} size="small" />
                              <TextField
                                size="small"
                                fullWidth
                                placeholder={`Option ${optIdx + 1}`}
                                value={opt}
                                onChange={(e) => {
                                  const nextOpts = [...(q.options || [])];
                                  nextOpts[optIdx] = e.target.value;
                                  updateQuestion(index, { options: nextOpts });
                                }}
                              />
                              {(q.options?.length || 0) > 2 && (
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    const nextOpts = (q.options || []).filter((_, i) => i !== optIdx);
                                    const nextCorrect =
                                      (q.correctOptionIndex ?? 0) >= nextOpts.length
                                        ? 0
                                        : q.correctOptionIndex;
                                    updateQuestion(index, {
                                      options: nextOpts,
                                      correctOptionIndex: nextCorrect,
                                    });
                                  }}
                                >
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              )}
                            </Stack>
                          ))}
                        </RadioGroup>
                        <Button
                          size="small"
                          variant="text"
                          sx={{ mt: 1 }}
                          onClick={() =>
                            updateQuestion(index, {
                              options: [...(q.options || []), `Option ${(q.options?.length || 0) + 1}`],
                            })
                          }
                        >
                          + Add Option
                        </Button>
                      </Box>
                    ) : (
                      <TextField
                        label="Expected Answer / Grading Rubric (instructor reference)"
                        multiline
                        rows={2}
                        size="small"
                        fullWidth
                        value={q.expectedAnswer || ''}
                        onChange={(e) => updateQuestion(index, { expectedAnswer: e.target.value })}
                      />
                    )}
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </>
        )}

        <Stack direction="row" spacing={1} justifyContent="flex-end">
          {onCancel && (
            <Button variant="text" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <LoadingButton type="submit" variant="contained" loading={saving}>
            {initialAssignment ? 'Update Assignment' : 'Create Assignment'}
          </LoadingButton>
        </Stack>
      </Stack>
    </Box>
  );
};
