import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import GradingIcon from '@mui/icons-material/Grading';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { Assignment, Submission } from '../../shared/types';
import { assignmentService } from '../assignment/assignmentService';
import { submissionService } from '../submission/submissionService';
import { formatDate } from '../../shared/utils/date';
import { marksToGrade } from '../../shared/utils/formatting';
import { Button, EmptyState, Skeleton } from '../../shared/components/ui';

interface GradeRow {
  assignment: Assignment;
  submission: Submission | null;
}

export const StudentGradesPage: React.FC<{ classroomId?: string }> = ({
  classroomId: propClassroomId,
}) => {
  const params = useParams<{ classroomId: string }>();
  const classroomId = propClassroomId || params.classroomId;
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [rows, setRows] = useState<GradeRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!classroomId || !user?.uid) return;
    setLoading(true);
    assignmentService
      .getAssignments(classroomId, false)
      .then(async (assignments) => {
        const gradedAssignments = assignments.filter((a) => a.isGraded);
        const results = await Promise.all(
          gradedAssignments.map(async (assignment) => {
            const submission = await submissionService
              .getStudentSubmission(classroomId, assignment.id, user.uid)
              .catch(() => null);
            return { assignment, submission };
          })
        );
        setRows(results);
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load grades'))
      .finally(() => setLoading(false));
  }, [classroomId, user?.uid, toast]);

  if (!classroomId) return null;

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        My Grades
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
        Only grades released by your instructor are displayed here.
      </Typography>

      {loading ? (
        <Card>
          <CardContent>
            <Skeleton height={45} />
            <Skeleton height={45} />
          </CardContent>
        </Card>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<GradingIcon sx={{ fontSize: 48 }} />}
          title="No graded assignments yet"
          description="Published assignments that carry grades will appear here."
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Assignment</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Due Date</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Score</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Letter</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Feedback</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  Details
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map(({ assignment, submission }) => {
                const released = Boolean(submission?.isReleased && submission.grade !== undefined);
                const maxPts = submission?.maxPoints ?? assignment.maxPoints ?? 100;
                const score = submission?.grade ?? 0;

                return (
                  <TableRow key={assignment.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{assignment.title}</TableCell>
                    <TableCell>
                      {assignment.dueDate ? formatDate(assignment.dueDate) : 'No deadline'}
                    </TableCell>
                    <TableCell>
                      {released ? (
                        <Chip label="Released" size="small" color="success" />
                      ) : submission ? (
                        <Chip label="Pending Release" size="small" color="info" variant="outlined" />
                      ) : (
                        <Chip label="Not Submitted" size="small" variant="outlined" />
                      )}
                    </TableCell>
                    <TableCell>
                      {released
                        ? `${score} / ${maxPts} (${((score / maxPts) * 100).toFixed(1)}%)`
                        : '—'}
                    </TableCell>
                    <TableCell>{released ? marksToGrade(score, maxPts) : '—'}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1}>
                        <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 220 }}>
                          {released && submission?.feedback ? submission.feedback : '—'}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() =>
                          navigate(`/student/classroom/${classroomId}/assignments/${assignment.id}`)
                        }
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};
