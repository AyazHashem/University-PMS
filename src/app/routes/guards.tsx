import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from '../../shared/hooks/useAuth';

const FullPageSpinner = () => (
  <Box
    sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <CircularProgress />
  </Box>
);

export const RequireAuth: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!user.role) return <Navigate to="/role-select" replace />;

  return <>{children ?? <Outlet />}</>;
};

export const RequireTeacher: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!user.role) return <Navigate to="/role-select" replace />;
  if (user.role !== 'teacher') return <Navigate to="/student/dashboard" replace />;

  return <>{children ?? <Outlet />}</>;
};

export const RequireStudent: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!user.role) return <Navigate to="/role-select" replace />;
  if (user.role !== 'student') return <Navigate to="/teacher/dashboard" replace />;

  return <>{children ?? <Outlet />}</>;
};
