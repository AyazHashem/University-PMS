import type { Timestamp } from 'firebase/firestore';
import {
  UserRole,
  PostType,
  AssignmentType,
  SubmissionStatus,
  QuestionType,
} from '../constants/enums';

export { UserRole, PostType, AssignmentType, SubmissionStatus, QuestionType };

export type RoleType = 'teacher' | 'student';
export type PostTypeValue = 'announcement' | 'material' | 'query';
export type AssignmentTypeValue = 'homework' | 'project' | 'quiz' | 'exam';
export type AssignmentStatusValue = 'draft' | 'published' | 'closed';
export type SubmissionStatusValue = 'draft' | 'submitted' | 'graded' | 'returned';
export type AssignmentQuestionType = 'mcq' | 'written';

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  url: string;
  storagePath: string;
  uploadedAt: Timestamp | Date;
  uploadedBy: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: RoleType;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
  taughtCourseIds?: string[];
  taughtSectionIds?: string[];
  enrolledSectionIds?: string[];
}

export interface Course {
  id: string;
  code: string;
  name: string;
  description?: string;
  department?: string;
  credits?: number;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
  createdBy: string;
}

export interface SectionSchedule {
  days: string[];
  startTime: string;
  endTime: string;
  location?: string;
}

export interface Section {
  id: string;
  courseId: string;
  courseCode?: string;
  code: string;
  name?: string;
  semester: string;
  year: number;
  teacherIds: string[];
  schedule?: SectionSchedule;
  maxStudents?: number;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface ClassroomSettings {
  allowStudentPosts: boolean;
  allowStudentComments: boolean;
}

export interface Classroom {
  id: string;
  sectionId: string;
  courseId: string;
  courseCode?: string;
  sectionCode?: string;
  semester?: string;
  teacherIds: string[];
  teacherName?: string;
  name: string;
  description?: string;
  joinCode: string;
  isActive: boolean;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
  settings: ClassroomSettings;
}

export interface JoinCodeRecord {
  code: string;
  classroomId: string;
  sectionId: string;
  courseId: string;
  courseCode: string;
  sectionCode: string;
  classroomName: string;
  teacherName: string;
  teacherIds: string[];
  isActive: boolean;
}

export interface ClassroomPost {
  id: string;
  classroomId: string;
  type: PostTypeValue;
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  authorRole: RoleType;
  attachments: Attachment[];
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
  isResolved?: boolean;
  aiQuestionClusters?: {
    clusters: Array<{
      id: string;
      title: string;
      tag: string;
      count: number;
      comments: Array<{
        commentId: string;
        authorName: string;
        content: string;
        extraContext?: string;
      }>;
    }>;
    analyzedCommentCount: number;
    analyzedAt: string;
    model: string;
  };
}

export interface Comment {
  id: string;
  postId: string;
  classroomId: string;
  authorId: string;
  authorName: string;
  authorRole: RoleType;
  content: string;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface AssignmentQuestion {
  id: string;
  type: AssignmentQuestionType;
  text: string;
  marks: number;
  order: number;
  options?: string[];
  correctOptionIndex?: number;
  expectedAnswer?: string;
}

export interface Assignment {
  id: string;
  classroomId: string;
  sectionId: string;
  title: string;
  description: string;
  type: AssignmentTypeValue;
  authorId: string;
  authorName: string;
  attachments: Attachment[];
  dueDate?: Timestamp | Date | null;
  isGraded: boolean;
  maxPoints?: number;
  allowLateSubmission: boolean;
  latePenaltyPercent?: number;
  status: AssignmentStatusValue;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
  questions?: AssignmentQuestion[];
}

export interface QuestionAnswer {
  questionId: string;
  selectedOptionIndex?: number;
  writtenAnswer?: string;
}

export interface QuestionGrade {
  questionId: string;
  marksAwarded: number;
  maxMarks: number;
  feedback?: string;
}

export interface GradeEntry {
  grade: number;
  maxPoints: number;
  feedback: string;
  questionGrades?: QuestionGrade[];
  gradedBy: string;
  gradedAt: Timestamp | Date;
  isCurrent: boolean;
}

export interface GradeHistoryEntry {
  id: string;
  submissionId: string;
  assignmentId: string;
  classroomId: string;
  studentId: string;
  grade: number;
  maxPoints: number;
  feedback: string;
  questionGrades?: QuestionGrade[];
  gradedBy: string;
  gradedAt: Timestamp | Date;
}

export interface Submission {
  id: string;
  assignmentId: string;
  classroomId: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  content: string;
  answers?: QuestionAnswer[];
  attachments: Attachment[];
  status: SubmissionStatusValue;
  attemptNumber: number;
  previousSubmissionIds: string[];
  isLate?: boolean;
  createdAt?: Timestamp | Date;
  submittedAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
  gradedAt?: Timestamp | Date;
  grade?: number;
  maxPoints?: number;
  feedback?: string;
  gradedBy?: string;
  isReleased: boolean;
  questionGrades?: QuestionGrade[];
  gradeHistory: GradeEntry[];
}

export interface SubmissionAttemptRecord {
  id: string;
  attemptNumber: number;
  content: string;
  answers?: QuestionAnswer[];
  attachments: Attachment[];
  submittedAt: Timestamp | Date;
  isLate?: boolean;
  grade?: number;
  maxPoints?: number;
  feedback?: string;
  questionGrades?: QuestionGrade[];
}

export interface PrivateComment {
  id: string;
  submissionId: string;
  assignmentId: string;
  classroomId: string;
  authorId: string;
  authorName: string;
  authorRole: RoleType;
  content: string;
  createdAt: Timestamp | Date;
}

export interface ClassroomEnrollment {
  id: string;
  classroomId: string;
  sectionId: string;
  courseId: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: 'student';
  enrolledAt: Timestamp | Date;
  status: 'active' | 'dropped';
  droppedAt?: Timestamp | Date;
  droppedBy?: string;
}

export interface UserEnrollment {
  id: string;
  classroomId: string;
  sectionId: string;
  courseId: string;
  classroomName: string;
  courseCode: string;
  sectionCode: string;
  teacherName: string;
  enrolledAt: Timestamp | Date;
  status: 'active' | 'dropped';
}
