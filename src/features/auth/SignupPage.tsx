import React, { useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Container,
  FormControl,
  FormControlLabel,
  FormLabel,
  Link,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { SignupInput } from '../../shared/utils/validation';
import { signupSchema } from '../../shared/utils/validation';
import { authService } from './authService';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import { LoadingButton } from '../../shared/components/ui';

export const SignupPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
      role: 'student',
    },
  });

  if (!authLoading && user) {
    if (user.role === 'teacher') return <Navigate to="/teacher/dashboard" replace />;
    if (user.role === 'student') return <Navigate to="/student/dashboard" replace />;
    return <Navigate to="/role-select" replace />;
  }

  const onSubmit = async (data: SignupInput) => {
    setErrorMsg(null);
    try {
      await authService.signup(data.email, data.password, data.displayName, data.role);
      toast.success('Account created successfully');
      navigate(data.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create account';
      setErrorMsg(message);
      toast.error(message);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="xs">
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h4" fontWeight={700} gutterBottom>
              Create Account
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Choose your role to get started with University PMS.
            </Typography>

            {errorMsg && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {errorMsg}
              </Alert>
            )}

            <Box component="form" onSubmit={(e) => { void handleSubmit(onSubmit)(e); }} noValidate>
              <Stack spacing={2}>
                <TextField
                  label="Full Name"
                  fullWidth
                  size="small"
                  {...register('displayName')}
                  error={Boolean(errors.displayName)}
                  helperText={errors.displayName?.message}
                />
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
                  helperText={errors.password?.message || 'At least 8 characters'}
                />

                <FormControl>
                  <FormLabel>I am a</FormLabel>
                  <Controller
                    name="role"
                    control={control}
                    render={({ field }) => (
                      <RadioGroup row {...field}>
                        <FormControlLabel value="student" control={<Radio />} label="Student" />
                        <FormControlLabel value="teacher" control={<Radio />} label="Teacher / Instructor" />
                      </RadioGroup>
                    )}
                  />
                </FormControl>

                <LoadingButton type="submit" variant="contained" fullWidth loading={isSubmitting}>
                  Sign Up
                </LoadingButton>
              </Stack>
            </Box>

            <Typography variant="body2" textAlign="center" sx={{ mt: 2 }}>
              Already have an account?{' '}
              <Link component={RouterLink} to="/login">
                Sign In
              </Link>
            </Typography>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};
