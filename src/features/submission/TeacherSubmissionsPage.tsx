import React, { useEffect, useMemo, useState } from 'react';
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
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GradingIcon from '@mui/icons-material/Grading';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { useToast } from '../../shared/hooks/useToast';
import type { Assignment, ClassroomEnrollment, Submission } from '../../shared/types';
import { assignmentService } from '../assignment/assignmentService';
import { enrollmentService } from '../enrollment/enrollmentService';
import { submissionService } from './submissionService';
import { gradingService } from '../grading/gradingService';
import { formatDateTime } from '../../shared/utils/date';
import { Button, EmptyState, Select, Skeleton } from '../../shared/components/ui';

type FilterStatus = 'all' | 'submitted' | 'graded' | 'missing';

export const TeacherSubmissionsPage: React.FC = () => {
  const { classroomId, assignmentId } = useParams<{
    classroomId: string;
    assignmentId: string;
  }>();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [enrollments, setEnrollments] = useState<ClassroomEnrollment[]>([]);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!classroomId || !assignmentId) return;
    setLoading(true);
    Promise.all([
      assignmentService.getAssignment(classroomId, assignmentId),
      enrollmentService.getClassroomEnrollments(classroomId),
    ])
      .then(([asg, enr]) => {
        setAssignment(asg);
        setEnrollments(enr);
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load data'))
      .finally(() => setLoading(false));

    const unsub = submissionService.subscribeClassroomSubmissions(
      classroomId,
      assignmentId,
      setSubmissions
    );
    return () => unsub();
  }, [classroomId, assignmentId, toast]);

  const rows = useMemo(() => {
    const subByStudent = new Map(submissions.map((s) => [s.studentId, s]));
    const studentIdsSeen = new Set<string>();
    const combined: Array<{
      studentId: string;
      studentName: string;
      studentEmail: string;
      submission?: Submission;
    }> = [];

    for (const enr of enrollments) {
      studentIdsSeen.add(enr.userId);
      combined.push({
        studentId: enr.userId,
        studentName: enr.userName,
        studentEmail: enr.userEmail,
        submission: subByStudent.get(enr.userId),
      });
    }

    for (const sub of submissions) {
      if (!studentIdsSeen.has(sub.studentId)) {
        combined.push({
          studentId: sub.studentId,
          studentName: sub.studentName,
          studentEmail: sub.studentEmail || '',
          submission: sub,
        });
      }
    }

    return combined.filter((row) => {
      const matchesSearch =
        !search.trim() ||
        row.studentName.toLowerCase().includes(search.toLowerCase()) ||
        row.studentEmail.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (filterStatus === 'submitted') return row.submission?.status === 'submitted';
      if (filterStatus === 'graded') return row.submission?.status === 'graded';
      if (filterStatus === 'missing') return !row.submission;
      return true;
    });
  }, [enrollments, submissions, filterStatus, search]);

  const handleToggleRelease = async (submission: Submission) => {
    if (!classroomId || !assignmentId) return;
    try {
      await gradingService.toggleGradeRelease(
        classroomId,
        assignmentId,
        submission.id,
        !submission.isReleased
      );
      toast.success(submission.isReleased ? 'Grade hidden from student' : 'Grade released to student');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update release status');
    }
  };

  const handleReleaseAllGraded = async () => {
    if (!classroomId || !assignmentId) return;
    const gradedUnreleased = submissions
      .filter((s) => s.status === 'graded' && !s.isReleased)
      .map((s) => s.id);
    if (gradedUnreleased.length === 0) {
      toast.info('All graded submissions are already released.');
      return;
    }
    try {
      await gradingService.bulkReleaseGrades(classroomId, assignmentId, gradedUnreleased, true);
      toast.success(`Released ${gradedUnreleased.length} grades`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to release grades');
    }
  };

  if (!classroomId || !assignmentId) return null;

  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <Button
          variant="text"
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/teacher/classroom/${classroomId}?tab=classwork`)}
        >
          Back to Classwork
        </Button>
      </Box>

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            {assignment ? `${assignment.title} — Submissions` : 'Submissions'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {submissions.length} submitted • {submissions.filter((s) => s.status === 'graded').length}{' '}
            graded
          </Typography>
        </Box>
        <Button variant="outlined" onClick={() => { void handleReleaseAllGraded(); }}>
          Release All Graded
        </Button>
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
        <TextField
          label="Search student"
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ maxWidth: 300 }}
        />
        <Select
          label="Filter Status"
          value={filterStatus}
          onChange={(v) => setFilterStatus(v as FilterStatus)}
          options={[
            { label: 'All Students', value: 'all' },
            { label: 'Submitted (Needs Grading)', value: 'submitted' },
            { label: 'Graded', value: 'graded' },
            { label: 'Not Submitted', value: 'missing' },
          ]}
          sx={{ maxWidth: 240 }}
        />
      </Stack>

      {loading ? (
        <Card>
          <CardContent>
            <Skeleton height={45} />
            <Skeleton height={45} />
          </CardContent>
        </Card>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No matching students or submissions"
          description="Try clearing the search or status filter."
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Student</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Attempt</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Submitted At</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Grade</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Released</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map(({ studentId, studentName, studentEmail, submission }) => (
                <TableRow key={studentId} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {studentName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {studentEmail}
                    </Typography>
                  </TableCell>
                  <TableCell>{submission ? `#${submission.attemptNumber}` : '—'}</TableCell>
                  <TableCell>
                    {submission?.submittedAt ? formatDateTime(submission.submittedAt) : '—'}
                  </TableCell>
                  <TableCell>
                    {submission ? (
                      <Stack direction="row" spacing={0.5}>
                        <Chip
                          label={submission.status}
                          size="small"
                          color={submission.status === 'graded' ? 'success' : 'info'}
                        />
                        {submission.isLate && (
                          <Chip label="Late" size="small" color="warning" variant="outlined" />
                        )}
                      </Stack>
                    ) : (
                      <Chip label="Not Submitted" size="small" variant="outlined" />
                    )}
                  </TableCell>
                  <TableCell>
                    {submission?.grade !== undefined
                      ? `${submission.grade} / ${submission.maxPoints ?? assignment?.maxPoints ?? 100}`
                      : 'Not graded'}
                  </TableCell>
                  <TableCell>
                    {submission ? (
                      <Chip
                        label={submission.isReleased ? 'Released' : 'Hidden'}
                        size="small"
                        color={submission.isReleased ? 'success' : 'default'}
                        variant="outlined"
                      />
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell align="right">
                    {submission && (
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<GradingIcon />}
                          onClick={() =>
                            navigate(
                              `/teacher/classroom/${classroomId}/assignments/${assignmentId}/submissions/${submission.id}`
                            )
                          }
                        >
                          Grade
                        </Button>
                        {submission.status === 'graded' && (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={
                              submission.isReleased ? <VisibilityOffIcon /> : <VisibilityIcon />
                            }
                            onClick={() => { void handleToggleRelease(submission); }}
                          >
                            {submission.isReleased ? 'Hide' : 'Release'}
                          </Button>
                        )}
                      </Stack>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};
