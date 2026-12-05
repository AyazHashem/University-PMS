import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  IconButton,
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
  Paper,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ViewListIcon from '@mui/icons-material/ViewList';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { Course } from '../../shared/types';
import { courseService } from './services/courseService';
import { Button, Dialog, EmptyState, LoadingButton, Skeleton } from '../../shared/components/ui';

export const CourseManagementPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    department: '',
    credits: '',
    description: '',
  });

  const loadCourses = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const list = await courseService.getCoursesByTeacher(user.uid);
      setCourses(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, toast]);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const openCreate = () => {
    setEditingCourse(null);
    setForm({ code: '', name: '', department: '', credits: '', description: '' });
    setDialogOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditingCourse(course);
    setForm({
      code: course.code,
      name: course.name,
      department: course.department || '',
      credits: course.credits !== undefined ? String(course.credits) : '',
      description: course.description || '',
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    if (!form.code.trim() || !form.name.trim()) {
      toast.error('Course code and name are required');
      return;
    }

    setSaving(true);
    try {
      const creditsNum = form.credits ? Number(form.credits) : undefined;
      if (editingCourse) {
        await courseService.updateCourse(editingCourse.id, {
          code: form.code.trim().toUpperCase(),
          name: form.name.trim(),
          department: form.department.trim() || undefined,
          credits: creditsNum,
          description: form.description.trim() || undefined,
        });
        toast.success('Course updated');
      } else {
        await courseService.createCourse(user.uid, {
          code: form.code,
          name: form.name,
          department: form.department || undefined,
          credits: creditsNum,
          description: form.description || undefined,
        });
        toast.success('Course created');
      }
      setDialogOpen(false);
      await loadCourses();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save course');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (course: Course) => {
    if (!window.confirm(`Delete course ${course.code} - ${course.name}?`)) return;
    try {
      await courseService.deleteCourse(course.id);
      setCourses((prev) => prev.filter((c) => c.id !== course.id));
      toast.success('Course deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete course');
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
            Courses
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage academic subjects and their course sections.
          </Typography>
        </Box>
        <Button startIcon={<AddIcon />} onClick={openCreate}>
          Create Course
        </Button>
      </Stack>

      {loading ? (
        <Card>
          <CardContent>
            <Skeleton height={40} />
            <Skeleton height={40} />
            <Skeleton height={40} />
          </CardContent>
        </Card>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<MenuBookIcon sx={{ fontSize: 48 }} />}
          title="No courses yet"
          description="Create your first course (e.g., CSE220 - Data Structures) to start adding sections and classrooms."
          action={{ label: 'Create Course', onClick: openCreate }}
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Code</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Course Name</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Department</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Credits</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {courses.map((course) => (
                <TableRow key={course.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{course.code}</TableCell>
                  <TableCell>{course.name}</TableCell>
                  <TableCell>{course.department || '—'}</TableCell>
                  <TableCell>{course.credits ?? '—'}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<ViewListIcon />}
                        onClick={() => navigate(`/teacher/courses/${course.id}/sections`)}
                      >
                        Sections
                      </Button>
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEdit(course)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => { void handleDelete(course); }}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editingCourse ? 'Edit Course' : 'Create Course'}
        actions={
          <>
            <Button variant="text" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <LoadingButton variant="contained" loading={saving} onClick={(e) => { void handleSave(e); }}>
              {editingCourse ? 'Save Changes' : 'Create Course'}
            </LoadingButton>
          </>
        }
      >
        <Box component="form" onSubmit={(e) => { void handleSave(e); }}>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <TextField
              label="Course Code"
              placeholder="e.g., CSE220"
              size="small"
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
            <TextField
              label="Course Name"
              placeholder="e.g., Data Structures"
              size="small"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <TextField
              label="Department"
              placeholder="e.g., Computer Science"
              size="small"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
            <TextField
              label="Credits"
              type="number"
              size="small"
              value={form.credits}
              onChange={(e) => setForm({ ...form, credits: e.target.value })}
            />
            <TextField
              label="Description"
              multiline
              rows={3}
              size="small"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Stack>
        </Box>
      </Dialog>
    </Box>
  );
};
