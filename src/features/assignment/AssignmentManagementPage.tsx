import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Chip,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AssignmentIcon from '@mui/icons-material/Assignment';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import GradingIcon from '@mui/icons-material/Grading';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { Assignment } from '../../shared/types';
import { assignmentService } from './assignmentService';
import { courseService } from '../course/services/courseService';
import { AssignmentForm } from './AssignmentForm';
import { formatDateTime, isOverdue } from '../../shared/utils/date';
import { Button, Dialog, EmptyState, Skeleton } from '../../shared/components/ui';

export const AssignmentManagementPage: React.FC<{ classroomId?: string }> = ({
  classroomId: propClassroomId,
}) => {
  const params = useParams<{ classroomId: string }>();
  const classroomId = propClassroomId || params.classroomId;
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const isTeacher = user?.role === 'teacher';
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [sectionId, setSectionId] = useState('');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | undefined>(undefined);

  useEffect(() => {
    if (!classroomId) return;
    setLoading(true);
    courseService
      .getClassroom(classroomId)
      .then((c) => {
        if (c) setSectionId(c.sectionId);
      })
      .catch(() => {});

    const unsub = assignmentService.subscribeAssignments(classroomId, isTeacher, (list) => {
      setAssignments(list);
      setLoading(false);
    });
    return () => unsub();
  }, [classroomId, isTeacher]);

  const handleDelete = async (assignmentId: string) => {
    if (!classroomId || !window.confirm('Delete this assignment?')) return;
    try {
      await assignmentService.deleteAssignment(classroomId, assignmentId);
      toast.success('Assignment deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete assignment');
    }
  };

  if (!classroomId) return null;

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
        sx={{ mb: 2.5 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Classwork & Assignments
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {isTeacher
              ? 'Create homework, projects, quizzes, and exams, and review student submissions.'
              : 'View assignments, submit your work before deadlines, and check quiz details.'}
          </Typography>
        </Box>
        {isTeacher && (
          <Button
            startIcon={<AddIcon />}
            onClick={() => {
              setEditing(undefined);
              setFormOpen(true);
            }}
          >
            Create Assignment
          </Button>
        )}
      </Stack>

      {loading ? (
        <Card>
          <CardContent>
            <Skeleton height={45} />
            <Skeleton height={45} />
          </CardContent>
        </Card>
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={<AssignmentIcon sx={{ fontSize: 48 }} />}
          title="No assignments yet"
          description={
            isTeacher
              ? 'Create homework, projects, quizzes, or exams for this classroom.'
              : 'Your instructor has not published any assignments yet.'
          }
          action={
            isTeacher
              ? {
                  label: 'Create Assignment',
                  onClick: () => {
                    setEditing(undefined);
                    setFormOpen(true);
                  },
                }
              : undefined
          }
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Title</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Due Date</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Points</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {assignments.map((assignment) => {
                const overdue = isOverdue(assignment.dueDate);
                return (
                  <TableRow key={assignment.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{assignment.title}</TableCell>
                    <TableCell>
                      <Chip
                        label={assignment.type.toUpperCase()}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      {assignment.dueDate ? (
                        <Typography
                          variant="body2"
                          color={overdue ? 'error.main' : 'text.primary'}
                        >
                          {formatDateTime(assignment.dueDate)}
                          {overdue ? ' (Past due)' : ''}
                        </Typography>
                      ) : (
                        'No deadline'
                      )}
                    </TableCell>
                    <TableCell>
                      {assignment.isGraded ? assignment.maxPoints ?? 100 : 'Ungraded'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={assignment.status}
                        size="small"
                        color={
                          assignment.status === 'published'
                            ? 'success'
                            : assignment.status === 'closed'
                            ? 'default'
                            : 'warning'
                        }
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        {isTeacher ? (
                          <>
                            <Button
                              size="small"
                              variant="contained"
                              startIcon={<GradingIcon />}
                              onClick={() =>
                                navigate(
                                  `/teacher/classroom/${classroomId}/assignments/${assignment.id}/submissions`
                                )
                              }
                            >
                              Submissions
                            </Button>
                            <Tooltip title="Edit / Deadline">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setEditing(assignment);
                                  setFormOpen(true);
                                }}
                              >
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => { void handleDelete(assignment.id); }}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        ) : (
                          <Button
                            size="small"
                            variant="contained"
                            endIcon={<OpenInNewIcon />}
                            onClick={() =>
                              navigate(
                                `/student/classroom/${classroomId}/assignments/${assignment.id}`
                              )
                            }
                          >
                            Open
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {isTeacher && (
        <Dialog
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? 'Edit Assignment' : 'Create Assignment'}
          maxWidth="md"
        >
          <AssignmentForm
            classroomId={classroomId}
            sectionId={sectionId}
            initialAssignment={editing}
            onSave={() => setFormOpen(false)}
            onCancel={() => setFormOpen(false)}
          />
        </Dialog>
      )}
    </Box>
  );
};
