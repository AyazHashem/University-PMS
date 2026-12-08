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
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import ClassIcon from '@mui/icons-material/Class';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { UserEnrollment } from '../../shared/types';
import { enrollmentService } from '../enrollment/enrollmentService';
import { WeeklyStudyPlannerCard } from '../ai/components/WeeklyStudyPlannerCard';
import { Button, Dialog, EmptyState, LoadingButton, Skeleton } from '../../shared/components/ui';

export const StudentDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [enrollments, setEnrollments] = useState<UserEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);

  const loadEnrollments = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const list = await enrollmentService.getStudentEnrollments(user.uid);
      setEnrollments(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load classrooms');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, toast]);

  useEffect(() => {
    void loadEnrollments();
  }, [loadEnrollments]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !joinCode.trim()) return;
    setJoining(true);
    try {
      const enrollment = await enrollmentService.joinClassroomByCode(joinCode, {
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
      });
      toast.success(`Joined ${enrollment.classroomName}`);
      setJoinCode('');
      setJoinOpen(false);
      await loadEnrollments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to join classroom');
    } finally {
      setJoining(false);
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
            Welcome, {user?.displayName || 'Student'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Access your enrolled classrooms, coursework, submissions, and released grades.
          </Typography>
        </Box>
        <Button startIcon={<GroupAddIcon />} onClick={() => setJoinOpen(true)}>
          Join Classroom
        </Button>
      </Stack>

      {!loading && user?.uid && enrollments.length > 0 && (
        <WeeklyStudyPlannerCard uid={user.uid} enrollments={enrollments} />
      )}

      {loading ? (
        <Grid container spacing={2}>
          {[1, 2, 3].map((i) => (
            <Grid item xs={12} sm={6} md={4} key={i}>
              <Skeleton height={150} variant="rounded" />
            </Grid>
          ))}
        </Grid>
      ) : enrollments.length === 0 ? (
        <EmptyState
          icon={<ClassIcon sx={{ fontSize: 48 }} />}
          title="Not enrolled in any classroom"
          description="Join a classroom using the 8-character access code shared by your instructor."
          action={{ label: 'Join Classroom', onClick: () => setJoinOpen(true) }}
        />
      ) : (
        <Grid container spacing={2.5}>
          {enrollments.map((enrollment) => (
            <Grid item xs={12} sm={6} md={4} key={enrollment.id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', p: 0 }}>
                <CardActionArea
                  onClick={() => navigate(`/student/classroom/${enrollment.classroomId}`)}
                  sx={{ flexGrow: 1, alignItems: 'flex-start' }}
                >
                  <Box sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', p: 2.5 }}>
                    <Typography variant="h6" fontWeight={700} noWrap>
                      {enrollment.classroomName}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      {enrollment.teacherName || 'Instructor'}
                    </Typography>
                  </Box>
                  <CardContent>
                    <Stack direction="row" spacing={1}>
                      {enrollment.courseCode && (
                        <Chip label={enrollment.courseCode} size="small" variant="outlined" />
                      )}
                      {enrollment.sectionCode && (
                        <Chip
                          label={`Section ${enrollment.sectionCode}`}
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </Stack>
                  </CardContent>
                </CardActionArea>
                <CardActions sx={{ justifyContent: 'flex-end', px: 2, pb: 1.5 }}>
                  <Button
                    size="small"
                    variant="text"
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => navigate(`/student/classroom/${enrollment.classroomId}`)}
                  >
                    Open Classroom
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Join Classroom"
        actions={
          <>
            <Button variant="text" onClick={() => setJoinOpen(false)}>
              Cancel
            </Button>
            <LoadingButton
              variant="contained"
              loading={joining}
              disabled={!joinCode.trim()}
              onClick={(e) => { void handleJoin(e); }}
            >
              Join
            </LoadingButton>
          </>
        }
      >
        <Box component="form" onSubmit={(e) => { void handleJoin(e); }}>
          <TextField
            label="Classroom Join Code"
            placeholder="e.g., AB12CD34"
            fullWidth
            size="small"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            sx={{ mt: 0.5 }}
          />
        </Box>
      </Dialog>
    </Box>
  );
};
