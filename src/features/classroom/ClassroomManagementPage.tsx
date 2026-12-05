import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/Delete';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import RefreshIcon from '@mui/icons-material/Refresh';
import ClassIcon from '@mui/icons-material/Class';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { Classroom } from '../../shared/types';
import { courseService } from '../course/services/courseService';
import { ClassroomForm } from './ClassroomForm';
import { Button, Dialog, EmptyState, Skeleton } from '../../shared/components/ui';

export const ClassroomManagementPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const loadClassrooms = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const list = await courseService.getClassroomsByTeacher(user.uid);
      setClassrooms(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load classrooms');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, toast]);

  useEffect(() => {
    void loadClassrooms();
  }, [loadClassrooms]);

  const handleToggle = async (classroom: Classroom) => {
    const nextActive = !classroom.isActive;
    try {
      await courseService.updateClassroom(classroom.id, { isActive: nextActive });
      setClassrooms((prev) =>
        prev.map((c) => (c.id === classroom.id ? { ...c, isActive: nextActive } : c))
      );
      toast.success(`Classroom ${nextActive ? 'activated' : 'deactivated'}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update classroom');
    }
  };

  const handleRegenerateCode = async (classroomId: string) => {
    try {
      const newCode = await courseService.regenerateJoinCode(classroomId);
      setClassrooms((prev) =>
        prev.map((c) => (c.id === classroomId ? { ...c, joinCode: newCode } : c))
      );
      toast.success(`Join code regenerated: ${newCode}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to regenerate code');
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Copied join code ${code}`);
    } catch {
      toast.info(`Join code: ${code}`);
    }
  };

  const handleDelete = async (classroomId: string) => {
    if (!window.confirm('Are you sure you want to delete this classroom?')) return;
    try {
      await courseService.deleteClassroom(classroomId);
      setClassrooms((prev) => prev.filter((c) => c.id !== classroomId));
      toast.success('Classroom deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete classroom');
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
            My Classrooms
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage section classrooms, access codes, and enrollment status.
          </Typography>
        </Box>
        <Button startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
          Create Classroom
        </Button>
      </Stack>

      {loading ? (
        <Card>
          <CardContent>
            <Skeleton height={40} />
            <Skeleton height={40} />
          </CardContent>
        </Card>
      ) : classrooms.length === 0 ? (
        <EmptyState
          icon={<ClassIcon sx={{ fontSize: 48 }} />}
          title="No classrooms yet"
          description="Create a classroom from one of your course sections to get a shareable join code."
          action={{ label: 'Create Classroom', onClick: () => setCreateOpen(true) }}
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Join Code</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {classrooms.map((classroom) => (
                <TableRow key={classroom.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{classroom.name}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <Chip label={classroom.joinCode} size="small" variant="outlined" />
                      <Tooltip title="Copy code">
                        <IconButton size="small" onClick={() => { void handleCopyCode(classroom.joinCode); }}>
                          <ContentCopyIcon fontSize="inherit" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Regenerate code">
                        <IconButton
                          size="small"
                          onClick={() => { void handleRegenerateCode(classroom.id); }}
                        >
                          <RefreshIcon fontSize="inherit" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={classroom.isActive ? 'Active' : 'Inactive'}
                      color={classroom.isActive ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<OpenInNewIcon />}
                        onClick={() => navigate(`/teacher/classroom/${classroom.id}`)}
                      >
                        Open
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => { void handleToggle(classroom); }}
                      >
                        {classroom.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => { void handleDelete(classroom.id); }}
                        >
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

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Classroom">
        <ClassroomForm
          onSave={(created) => setClassrooms((prev) => [...prev, created])}
          onClose={() => setCreateOpen(false)}
        />
      </Dialog>
    </Box>
  );
};
