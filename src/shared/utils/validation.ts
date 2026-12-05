import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const signupSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  displayName: z.string().min(2, 'Name must be at least 2 characters').max(50),
  role: z.enum(['teacher', 'student']),
});

export const courseCreateSchema = z.object({
  code: z.string().trim().min(2, 'Course code is required').max(20),
  name: z.string().trim().min(2, 'Course name is required').max(100),
  description: z.string().max(1000).optional(),
  department: z.string().max(100).optional(),
  credits: z.coerce.number().min(0).max(20).optional(),
});

export const sectionCreateSchema = z.object({
  courseId: z.string().min(1, 'Course is required'),
  code: z.string().trim().min(1, 'Section code is required').max(15),
  name: z.string().max(100).optional(),
  semester: z.string().trim().min(2, 'Semester is required').max(50),
  year: z.coerce.number().int().min(2000).max(2100),
  maxStudents: z.coerce.number().int().min(1).max(1000).optional(),
});

export const assignmentCreateSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(100),
    description: z.string().trim().min(1, 'Description is required').max(5000),
    type: z.enum(['homework', 'project', 'quiz', 'exam']),
    dueDate: z.date().optional().nullable(),
    isGraded: z.boolean(),
    allowLateSubmission: z.boolean(),
    latePenaltyPercent: z.number().min(0).max(100).optional(),
    questions: z
      .array(
        z.object({
          id: z.string(),
          type: z.enum(['mcq', 'written']),
          text: z.string().min(1, 'Question text is required'),
          marks: z.number().positive('Marks must be greater than 0'),
          options: z.array(z.string()).optional(),
          correctOptionIndex: z.number().optional(),
          expectedAnswer: z.string().optional(),
          order: z.number(),
        })
      )
      .optional(),
  })
  .refine(
    (data) => {
      if (data.type === 'quiz' || data.type === 'exam') {
        return Boolean(data.questions && data.questions.length > 0);
      }
      return true;
    },
    { message: 'Quizzes and exams require at least one question', path: ['questions'] }
  );

export const submissionSchema = z.object({
  content: z.string().max(10000).optional(),
  attachments: z.array(z.any()).max(10),
});

export const gradeSchema = z.object({
  questionGrades: z.array(
    z.object({
      questionId: z.string(),
      marksAwarded: z.number().min(0),
      maxMarks: z.number().positive(),
      feedback: z.string().optional(),
    })
  ),
  feedback: z.string().max(5000).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type CourseCreateInput = z.infer<typeof courseCreateSchema>;
export type SectionCreateInput = z.infer<typeof sectionCreateSchema>;
export type AssignmentCreateInput = z.infer<typeof assignmentCreateSchema>;
export type SubmissionInput = z.infer<typeof submissionSchema>;
export type GradeInput = z.infer<typeof gradeSchema>;
