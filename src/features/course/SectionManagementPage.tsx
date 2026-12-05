import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Breadcrumbs,
  Card,
  CardContent,
  Chip,
  IconButton,
  Link,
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
import ClassIcon from '@mui/icons-material/Class';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { Classroom, Course, Section } from '../../shared/types';
import { courseService } from './services/courseService';
import { SectionForm } from './SectionForm';
import { Button, Dialog, EmptyState, Skeleton } from '../../shared/components/ui';

export const SectionManagementPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!courseId || !user?.uid) return;
    setLoading(true);
    try {
      const [courseData, sectionList, classroomList] = await Promise.all([
        courseService.getCourse(courseId),
        courseService.getSectionsByCourse(courseId),
        courseService.getClassroomsByTeacher(user.uid),
      ]);
      setCourse(courseData);
      setSections(sectionList);
      setClassrooms(classroomList);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load sections');
    } finally {
      setLoading(false);
    }
  }, [courseId, user?.uid, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateClassroom = async (section: Section) => {
    if (!course || !user) return;
    try {
      const created = await courseService.createClassroomFromSection({
        section,
        course,
        teacherId: user.uid,
        teacherName: user.displayName || 'Instructor',
      });
      toast.success(`Classroom "${created.name}" created (Code: ${created.joinCode})`);
      setClassrooms((prev) => [...prev, created]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create classroom');
    }
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (!window.confirm('Delete this section?')) return;
    try {
      await courseService.deleteSection(sectionId);
      setSections((prev) => prev.filter((s) => s.id !== sectionId));
      toast.success('Section deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete section');
    }
  };

  if (!courseId) return null;

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 1.5 }}>
        <Link component="button" underline="hover" onClick={() => navigate('/teacher/courses')}>
          Courses
        </Link>
        <Typography color="text.primary">{course ? `${course.code}` : 'Sections'}</Typography>
      </Breadcrumbs>

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <IconButton size="small" onClick={() => navigate('/teacher/courses')}>
              <ArrowBackIcon />
            </IconButton>
            <Typography variant="h4" fontWeight={700}>
              {course ? `${course.code}: ${course.name}` : 'Course Sections'}
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ ml: 5 }}>
            Create sections and launch a dedicated classroom for each section.
          </Typography>
        </Box>
        <Button startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
          Create Section
        </Button>
      </Stack>

      {loading ? (
        <Card>
          <CardContent>
            <Skeleton height={40} />
            <Skeleton height={40} />
          </CardContent>
        </Card>
      ) : sections.length === 0 ? (
        <EmptyState
          title="No sections yet"
          description="Add a section (e.g., Section A - Fall 2026) for this course."
          action={{ label: 'Create Section', onClick: () => setCreateOpen(true) }}
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Section Code</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Semester</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Classroom</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sections.map((section) => {
                const classroom = classrooms.find((c) => c.sectionId === section.id);
                return (
                  <TableRow key={section.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{section.code}</TableCell>
                    <TableCell>{section.name || '—'}</TableCell>
                    <TableCell>{section.semester}</TableCell>
                    <TableCell>
                      {classroom ? (
                        <Chip
                          label={`${classroom.name} (${classroom.joinCode})`}
                          color="primary"
                          size="small"
                          onClick={() => navigate(`/teacher/classroom/${classroom.id}`)}
                          clickable
                        />
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          No classroom yet
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        {classroom ? (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<ClassIcon />}
                            onClick={() => navigate(`/teacher/classroom/${classroom.id}`)}
                          >
                            Open Classroom
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<ClassIcon />}
                            onClick={() => { void handleCreateClassroom(section); }}
                          >
                            Create Classroom
                          </Button>
                        )}
                        <Tooltip title="Delete Section">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => { void handleDeleteSection(section.id); }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Section">
        <SectionForm
          courseId={courseId}
          courseCode={course?.code}
          onSave={(newSection) => {
            setSections((prev) => [...prev, newSection]);
            setCreateOpen(false);
          }}
          onCancel={() => setCreateOpen(false)}
        />
      </Dialog>
    </Box>
  );
};
