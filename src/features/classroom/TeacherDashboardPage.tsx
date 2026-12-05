import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  Chip,
  Grid,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import ClassIcon from '@mui/icons-material/Class';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { Classroom, Course } from '../../shared/types';
import { courseService } from '../course/services/courseService';
import { ClassroomForm } from './ClassroomForm';
import { Button, Dialog, EmptyState, Skeleton } from '../../shared/components/ui';

export const TeacherDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [classroomList, courseList] = await Promise.all([
        courseService.getClassroomsByTeacher(user.uid),
        courseService.getCoursesByTeacher(user.uid),
      ]);
      setClassrooms(classroomList);
      setCourses(courseList);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, toast]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const copyCode = async (e: React.MouseEvent, code: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Copied code: ${code}`);
    } catch {
      toast.info(`Join code: ${code}`);
    }
  };

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Welcome back, {user?.displayName || 'Instructor'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your courses, classrooms, assignments, and student grading.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<MenuBookIcon />}
            onClick={() => navigate('/teacher/courses')}
          >
            Manage Courses
          </Button>
          <Button startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
            Create Classroom
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                Active Classrooms
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {classrooms.filter((c) => c.isActive).length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                Total Classrooms
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {classrooms.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                Courses Taught
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {courses.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Your Classrooms
      </Typography>

      {loading ? (
        <Grid container spacing={2}>
          {[1, 2, 3].map((i) => (
            <Grid item xs={12} sm={6} md={4} key={i}>
              <Skeleton height={160} variant="rounded" />
            </Grid>
          ))}
        </Grid>
      ) : classrooms.length === 0 ? (
        <EmptyState
          icon={<ClassIcon sx={{ fontSize: 48 }} />}
          title="No classrooms created yet"
          description={
            courses.length === 0
              ? 'Start by creating a Course and Section, then launch a Classroom.'
              : 'Create a classroom from one of your course sections.'
          }
          action={{
            label: courses.length === 0 ? 'Go to Courses' : 'Create Classroom',
            onClick: () =>
              courses.length === 0 ? navigate('/teacher/courses') : setCreateOpen(true),
          }}
        />
      ) : (
        <Grid container spacing={2.5}>
          {classrooms.map((classroom) => (
            <Grid item xs={12} sm={6} md={4} key={classroom.id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', p: 0 }}>
                <CardActionArea
                  onClick={() => navigate(`/teacher/classroom/${classroom.id}`)}
                  sx={{ flexGrow: 1, alignItems: 'flex-start' }}
                >
                  <Box
                    sx={{
                      bgcolor: classroom.isActive ? 'primary.main' : 'grey.600',
                      color: 'primary.contrastText',
                      p: 2.5,
                    }}
                  >
                    <Typography variant="h6" fontWeight={700} noWrap>
                      {classroom.name}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      {classroom.semester || 'Active Term'}
                    </Typography>
                  </Box>
                  <CardContent>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <Chip
                        label={`Code: ${classroom.joinCode}`}
                        size="small"
                        variant="outlined"
                      />
                      <Tooltip title="Copy join code">
                        <IconButton
                          size="small"
                          onClick={(e) => { void copyCode(e, classroom.joinCode); }}
                        >
                          <ContentCopyIcon fontSize="inherit" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {classroom.description || 'Stream, classwork, people & grading'}
                    </Typography>
                  </CardContent>
                </CardActionArea>
                <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 1.5 }}>
                  <Chip
                    label={classroom.isActive ? 'Active' : 'Inactive'}
                    color={classroom.isActive ? 'success' : 'default'}
                    size="small"
                  />
                  <Button
                    size="small"
                    variant="text"
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => navigate(`/teacher/classroom/${classroom.id}`)}
                  >
                    Enter
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Classroom">
        <ClassroomForm
          onSave={(created) => setClassrooms((prev) => [...prev, created])}
          onClose={() => setCreateOpen(false)}
        />
      </Dialog>
    </Box>
  );
};
