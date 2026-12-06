import type { RouteObject } from 'react-router-dom';
import { StudentDashboardPage } from '../../features/classroom/StudentDashboardPage';
import { ClassroomDetailPage } from '../../features/classroom/ClassroomDetailPage';
import { StudentAssignmentPage } from '../../features/submission/StudentAssignmentPage';
import { StudentGradesPage } from '../../features/grading/StudentGradesPage';
import { JoinClassroomPage } from '../../features/enrollment/JoinClassroomPage';
import { ProfilePage } from '../../features/profile/ProfilePage';
import { StudentAnalyticsPage } from '../../features/analytics/components/StudentAnalyticsPage';

export const studentRoutes: RouteObject[] = [
  {
    path: '/student/dashboard',
    element: <StudentDashboardPage />,
  },
  {
    path: '/student/join',
    element: <JoinClassroomPage />,
  },
  {
    path: '/student/classroom/:classroomId',
    element: <ClassroomDetailPage />,
  },
  {
    path: '/student/classroom/:classroomId/analytics',
    element: <StudentAnalyticsPage />,
  },
  {
    path: '/student/classroom/:classroomId/assignments/:assignmentId',
    element: <StudentAssignmentPage />,
  },
  {
    path: '/student/classroom/:classroomId/grades',
    element: <StudentGradesPage />,
  },
  {
    path: '/student/profile',
    element: <ProfilePage />,
  },
];
