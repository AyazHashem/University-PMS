import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { Classroom } from '../../shared/types';
import { courseService } from '../course/services/courseService';
import { enrollmentService } from '../enrollment/enrollmentService';
import { StreamPage } from '../stream/StreamPage';
import { AssignmentManagementPage } from '../assignment/AssignmentManagementPage';
import { EnrollmentManagementPage } from '../enrollment/EnrollmentManagementPage';
import { StudentGradesPage } from '../grading/StudentGradesPage';
import { TeacherAnalyticsPage } from '../analytics/components/TeacherAnalyticsPage';
import { StudentAnalyticsPage } from '../analytics/components/StudentAnalyticsPage';
import { Button, Skeleton } from '../../shared/components/ui';

type ClassroomTabKey = 'stream' | 'classwork' | 'people' | 'grades' | 'analytics';

export const ClassroomDetailPage: React.FC = () => {
  const { classroomId, id } = useParams<{ classroomId?: string; id?: string }>();
  const resolvedId = classroomId || id;
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const isTeacher = user?.role === 'teacher';
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [loading, setLoading] = useState(true);

  const activeTab = (searchParams.get('tab') as ClassroomTabKey) || 'stream';

  useEffect(() => {
    if (!resolvedId) return;
    setLoading(true);
    courseService
      .getClassroom(resolvedId)
      .then(setClassroom)
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load classroom'))
      .finally(() => setLoading(false));
  }, [resolvedId, toast]);

  const handleTabChange = (_: React.SyntheticEvent, next: ClassroomTabKey) => {
    setSearchParams({ tab: next });
  };

  const handleCopyCode = async () => {
    if (!classroom?.joinCode) return;
    try {
      await navigator.clipboard.writeText(classroom.joinCode);
      toast.success(`Copied join code: ${classroom.joinCode}`);
    } catch {
      toast.info(`Join code: ${classroom.joinCode}`);
    }
  };

  const handleLeaveClassroom = async () => {
    if (!resolvedId || !user?.uid) return;
    if (!window.confirm('Leave this classroom? You can join another section of this course afterwards.')) {
      return;
    }
    try {
      await enrollmentService.leaveClassroom(resolvedId, user.uid);
      toast.success('You have left the classroom');
      navigate('/student/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to leave classroom');
    }
  };

  if (!resolvedId) return null;

  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <Button
          variant="text"
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(isTeacher ? '/teacher/dashboard' : '/student/dashboard')}
        >
          Back to Dashboard
        </Button>
      </Box>

      {loading ? (
        <Skeleton height={120} variant="rounded" sx={{ mb: 3 }} />
      ) : classroom ? (
        <Card
          sx={{
            mb: 3,
            p: 0,
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              bgcolor: isTeacher ? 'primary.main' : 'secondary.main',
              color: 'primary.contrastText',
              p: 3,
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              alignItems={{ sm: 'center' }}
              spacing={2}
            >
              <Box>
                <Typography variant="h4" fontWeight={700}>
                  {classroom.name}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
                  Instructor: {classroom.teacherName || 'Teacher'}
                  {classroom.semester ? ` • ${classroom.semester}` : ''}
                </Typography>
              </Box>

              <Stack direction="row" spacing={1} alignItems="center">
                {isTeacher ? (
                  <Chip
                    label={`Join Code: ${classroom.joinCode}`}
                    sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'inherit', fontWeight: 600 }}
                    onDelete={() => { void handleCopyCode(); }}
                    deleteIcon={
                      <Tooltip title="Copy join code">
                        <IconButton size="small" sx={{ color: 'inherit' }}>
                          <ContentCopyIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    }
                  />
                ) : (
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<ExitToAppIcon />}
                    onClick={() => { void handleLeaveClassroom(); }}
                    sx={{ color: 'inherit', borderColor: 'rgba(255,255,255,0.5)' }}
                  >
                    Leave Classroom
                  </Button>
                )}
              </Stack>
            </Stack>
          </Box>
          {classroom.description && (
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="body2" color="text.secondary">
                {classroom.description}
              </Typography>
            </CardContent>
          )}
        </Card>
      ) : null}

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tab label="Stream" value="stream" />
          <Tab label="Classwork" value="classwork" />
          {isTeacher && <Tab label="People" value="people" />}
          {!isTeacher && <Tab label="My Grades" value="grades" />}
          {!isTeacher && <Tab label="Analytics" value="analytics" />}
          {isTeacher && <Tab label="Analytics" value="analytics" />}
        </Tabs>
      </Box>

      {activeTab === 'stream' && <StreamPage classroomId={resolvedId} />}
      {activeTab === 'classwork' && <AssignmentManagementPage classroomId={resolvedId} />}
      {activeTab === 'people' && isTeacher && <EnrollmentManagementPage classroomId={resolvedId} />}
      {activeTab === 'grades' && !isTeacher && <StudentGradesPage classroomId={resolvedId} />}
      {activeTab === 'analytics' && isTeacher && <TeacherAnalyticsPage classroomId={resolvedId} />}
      {activeTab === 'analytics' && !isTeacher && <StudentAnalyticsPage classroomId={resolvedId} />}
    </Box>
  );
};
