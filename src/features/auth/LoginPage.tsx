import React, { useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { LoginInput } from '../../shared/utils/validation';
import { loginSchema } from '../../shared/utils/validation';
import { authService } from './authService';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import { LoadingButton } from '../../shared/components/ui';

export const LoginPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetting, setResetting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (!authLoading && user) {
    if (user.role === 'teacher') return <Navigate to="/teacher/dashboard" replace />;
    if (user.role === 'student') return <Navigate to="/student/dashboard" replace />;
    return <Navigate to="/role-select" replace />;
  }

  const onSubmit = async (data: LoginInput) => {
    setErrorMsg(null);
    try {
      await authService.login(data.email, data.password);
      toast.success('Signed in successfully');
      navigate('/');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid email or password';
      setErrorMsg(message);
      toast.error(message);
    }
  };

  const handlePasswordReset = async () => {
    if (!resetEmail.trim()) return;
    setResetting(true);
    try {
      await authService.sendPasswordReset(resetEmail.trim());
      toast.success('Password reset email sent');
      setResetOpen(false);
      setResetEmail('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send reset email');
    } finally {
      setResetting(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="xs">
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h4" fontWeight={700} gutterBottom>
              Sign In
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Access your courses, classrooms, and assignments.
            </Typography>

            {errorMsg && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {errorMsg}
              </Alert>
            )}

            <Box component="form" onSubmit={(e) => { void handleSubmit(onSubmit)(e); }} noValidate>
              <Stack spacing={2}>
                <TextField
                  label="Email"
                  type="email"
                  fullWidth
                  size="small"
                  {...register('email')}
                  error={Boolean(errors.email)}
                  helperText={errors.email?.message}
                />
                <TextField
                  label="Password"
                  type="password"
                  fullWidth
                  size="small"
                  {...register('password')}
                  error={Boolean(errors.password)}
                  helperText={errors.password?.message}
                />
                <LoadingButton type="submit" variant="contained" fullWidth loading={isSubmitting}>
                  Sign In
                </LoadingButton>
              </Stack>
            </Box>

            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2 }}>
              <Link component="button" type="button" variant="body2" onClick={() => setResetOpen(true)}>
                Forgot password?
              </Link>
              <Link component={RouterLink} to="/signup" variant="body2">
                Create account
              </Link>
            </Stack>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={resetOpen} onClose={() => setResetOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Reset Password</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Account Email"
            type="email"
            fullWidth
            size="small"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResetOpen(false)}>Cancel</Button>
          <LoadingButton onClick={() => { void handlePasswordReset(); }} loading={resetting} variant="contained">
            Send Link
          </LoadingButton>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
