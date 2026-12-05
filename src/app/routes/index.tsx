import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '../layout/AppShell';
import { RequireAuth, RequireStudent, RequireTeacher } from './guards';
import { publicRoutes } from './publicRoutes';
import { teacherRoutes } from './teacherRoutes';
import { studentRoutes } from './studentRoutes';
import { ProfilePage } from '../../features/profile/ProfilePage';

export const router = createBrowserRouter([
  ...publicRoutes,
  {
    element: (
      <RequireTeacher>
        <AppShell />
      </RequireTeacher>
    ),
    children: teacherRoutes,
  },
  {
    element: (
      <RequireStudent>
        <AppShell />
      </RequireStudent>
    ),
    children: studentRoutes,
  },
  {
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      {
        path: '/profile',
        element: <ProfilePage />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
