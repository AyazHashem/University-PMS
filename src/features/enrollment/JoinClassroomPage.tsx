import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Card, CardContent, Container, Stack, TextField, Typography } from '@mui/material';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import { enrollmentService } from './enrollmentService';
import { LoadingButton } from '../../shared/components/ui';

export const JoinClassroomPage: React.FC = () => {
  const { user } = useAuth();
  const { code } = useParams<{ code: string }>();
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (code) {
      setJoinCode(code.toUpperCase());
    }
  }, [code]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (user.role !== 'student') {
      setError('Only student accounts can join classrooms using a code.');
      return;
    }

    setError(null);
    setJoining(true);
    try {
      const enrollment = await enrollmentService.joinClassroomByCode(joinCode, {
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
      });
      toast.success(`Joined ${enrollment.classroomName}`);
      navigate(`/student/classroom/${enrollment.classroomId}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to join classroom';
      setError(msg);
      toast.error(msg);
    } finally {
      setJoining(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
            <GroupAddIcon color="primary" />
            <Typography variant="h5" fontWeight={700}>
              Join Classroom
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Ask your instructor for the 8-character classroom code, then enter it below. You can be
            enrolled in only one section per course.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={(e) => { void handleJoin(e); }}>
            <Stack spacing={2}>
              <TextField
                label="Classroom Code"
                placeholder="e.g., AB12CD34"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                inputProps={{ maxLength: 12, style: { letterSpacing: '0.12em', fontWeight: 600 } }}
                fullWidth
                required
              />
              <LoadingButton
                type="submit"
                variant="contained"
                loading={joining}
                disabled={!joinCode.trim()}
              >
                Join Classroom
              </LoadingButton>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};
