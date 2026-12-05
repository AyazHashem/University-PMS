export const PATHS = {
  PUBLIC: {
    LANDING: '/',
    LOGIN: '/login',
    SIGNUP: '/signup',
    ROLE_SELECT: '/role-select',
    JOIN: '/join/:code',
  },
  TEACHER: {
    DASHBOARD: '/teacher/dashboard',
    CLASSROOM: '/teacher/classroom/:classroomId',
    COURSES: '/teacher/courses',
    COURSE_SECTIONS: '/teacher/courses/:courseId/sections',
    PROFILE: '/teacher/profile',
  },
  STUDENT: {
    DASHBOARD: '/student/dashboard',
    CLASSROOM: '/student/classroom/:classroomId',
    JOIN: '/student/join',
    PROFILE: '/student/profile',
  },
  SHARED: {
    PROFILE: '/profile',
  },
} as const;

export const ROLES = {
  TEACHER: 'teacher',
  STUDENT: 'student',
} as const;

export const POST_TYPES = {
  ANNOUNCEMENT: 'announcement',
  MATERIAL: 'material',
  QUERY: 'query',
} as const;

export const ASSIGNMENT_TYPES = {
  HOMEWORK: 'homework',
  PROJECT: 'project',
  QUIZ: 'quiz',
  EXAM: 'exam',
} as const;

export const SUBMISSION_STATUS = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  GRADED: 'graded',
  RETURNED: 'returned',
} as const;

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/*',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/*',
  'application/zip',
  'application/x-zip-compressed',
];

export const JOIN_CODE_LENGTH = 8;
