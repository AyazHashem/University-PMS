import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import PeopleIcon from '@mui/icons-material/People';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { Classroom, ClassroomEnrollment } from '../../shared/types';
import { courseService } from '../course/services/courseService';
import { enrollmentService } from './enrollmentService';
import { formatDate } from '../../shared/utils/date';
import { Button, Dialog, EmptyState, LoadingButton, Skeleton } from '../../shared/components/ui';

export const EnrollmentManagementPage: React.FC<{ classroomId?: string }> = ({
  classroomId: propClassroomId,
}) => {
  const params = useParams<{ classroomId: string }>();
  const classroomId = propClassroomId || params.classroomId;
  const { user } = useAuth();
  const { toast } = useToast();

  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [enrollments, setEnrollments] = useState<ClassroomEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [studentEmail, setStudentEmail] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!classroomId) return;
    setLoading(true);
    courseService.getClassroom(classroomId).then(setClassroom).catch(() => {});
    const unsub = enrollmentService.subscribeClassroomEnrollments(classroomId, (list) => {
      setEnrollments(list);
      setLoading(false);
    });
    return () => unsub();
  }, [classroomId]);

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classroom || !studentEmail.trim()) return;
    setAdding(true);
    try {
      await enrollmentService.manualAddStudentByEmail(classroom, studentEmail);
      toast.success('Student enrolled successfully');
      setStudentEmail('');
      setAddOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to enroll student');
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveStudent = async (studentId: string, studentName: string) => {
    if (!classroomId || !user?.uid) return;
    if (!window.confirm(`Remove ${studentName} from this classroom?`)) return;
    try {
      await enrollmentService.removeStudent(classroomId, studentId, user.uid);
      toast.success('Student removed from classroom');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove student');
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
            People ({enrollments.length} {enrollments.length === 1 ? 'Student' : 'Students'})
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage enrolled students or add a student manually by their account email.
          </Typography>
        </Box>
        <Button startIcon={<PersonAddIcon />} onClick={() => setAddOpen(true)}>
          Add Student
        </Button>
      </Stack>

      {loading ? (
        <Card>
          <CardContent>
            <Skeleton height={40} />
            <Skeleton height={40} />
          </CardContent>
        </Card>
      ) : enrollments.length === 0 ? (
        <EmptyState
          icon={<PeopleIcon sx={{ fontSize: 48 }} />}
          title="No students enrolled yet"
          description={
            classroom?.joinCode
              ? `Share the join code ${classroom.joinCode} with your students, or add them manually.`
              : 'Share the classroom join code or add students manually.'
          }
          action={{ label: 'Add Student by Email', onClick: () => setAddOpen(true) }}
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Student Name</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Joined</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {enrollments.map((enrollment) => (
                <TableRow key={enrollment.id} hover>
                  <TableCell sx={{ fontWeight: 500 }}>{enrollment.userName || 'Student'}</TableCell>
                  <TableCell>{enrollment.userEmail}</TableCell>
                  <TableCell>{formatDate(enrollment.enrolledAt)}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Remove student">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => {
                          void handleRemoveStudent(
                            enrollment.userId,
                            enrollment.userName || 'this student'
                          );
                        }}
                      >
                        <PersonRemoveIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Manually Add Student"
        actions={
          <>
            <Button variant="text" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <LoadingButton variant="contained" loading={adding} onClick={(e) => { void handleManualAdd(e); }}>
              Enroll Student
            </LoadingButton>
          </>
        }
      >
        <Box component="form" onSubmit={(e) => { void handleManualAdd(e); }}>
          <TextField
            label="Student Email"
            type="email"
            placeholder="student@university.edu"
            fullWidth
            size="small"
            required
            value={studentEmail}
            onChange={(e) => setStudentEmail(e.target.value)}
            sx={{ mt: 0.5 }}
          />
        </Box>
      </Dialog>
    </Box>
  );
};
