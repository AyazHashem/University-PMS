import type { RouteObject } from 'react-router-dom';
import { LandingPage } from '../../features/auth/LandingPage';
import { LoginPage } from '../../features/auth/LoginPage';
import { SignupPage } from '../../features/auth/SignupPage';
import { RoleSelectPage } from '../../features/auth/RoleSelectPage';
import { JoinClassroomPage } from '../../features/enrollment/JoinClassroomPage';
import { RequireAuth } from './guards';

export const publicRoutes: RouteObject[] = [
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/signup',
    element: <SignupPage />,
  },
  {
    path: '/role-select',
    element: <RoleSelectPage />,
  },
  {
    path: '/join/:code',
    element: (
      <RequireAuth>
        <JoinClassroomPage />
      </RequireAuth>
    ),
  },
];
