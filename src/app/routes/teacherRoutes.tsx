import type { RouteObject } from 'react-router-dom';
import { TeacherDashboardPage } from '../../features/classroom/TeacherDashboardPage';
import { CourseManagementPage } from '../../features/course/CourseManagementPage';
import { SectionManagementPage } from '../../features/course/SectionManagementPage';
import { ClassroomManagementPage } from '../../features/classroom/ClassroomManagementPage';
import { ClassroomDetailPage } from '../../features/classroom/ClassroomDetailPage';
import { AssignmentManagementPage } from '../../features/assignment/AssignmentManagementPage';
import { TeacherSubmissionsPage } from '../../features/submission/TeacherSubmissionsPage';
import { GradingPanel } from '../../features/grading/GradingPanel';
import { EnrollmentManagementPage } from '../../features/enrollment/EnrollmentManagementPage';
import { ProfilePage } from '../../features/profile/ProfilePage';
import { TeacherAnalyticsPage } from '../../features/analytics/components/TeacherAnalyticsPage';

export const teacherRoutes: RouteObject[] = [
  {
    path: '/teacher/dashboard',
    element: <TeacherDashboardPage />,
  },
  {
    path: '/teacher/courses',
    element: <CourseManagementPage />,
  },
  {
    path: '/teacher/courses/:courseId/sections',
    element: <SectionManagementPage />,
  },
  {
    path: '/teacher/classrooms',
    element: <ClassroomManagementPage />,
  },
  {
    path: '/teacher/classroom/:classroomId',
    element: <ClassroomDetailPage />,
  },
  {
    path: '/teacher/classroom/:classroomId/assignments',
    element: <AssignmentManagementPage />,
  },
  {
    path: '/teacher/classroom/:classroomId/assignments/:assignmentId/submissions',
    element: <TeacherSubmissionsPage />,
  },
  {
    path: '/teacher/classroom/:classroomId/assignments/:assignmentId/submissions/:submissionId',
    element: <GradingPanel />,
  },
  {
    path: '/teacher/classroom/:classroomId/people',
    element: <EnrollmentManagementPage />,
  },
  {
    path: '/teacher/classroom/:classroomId/analytics',
    element: <TeacherAnalyticsPage />,
  },
  {
    path: '/teacher/profile',
    element: <ProfilePage />,
  },
];
