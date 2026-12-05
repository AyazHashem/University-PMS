import type { Timestamp } from 'firebase/firestore';

export interface Course {
  id: string
  code: string
  name: string
  description?: string
  department?: string
  credits?: number
  createdAt: Timestamp
  updatedAt: Timestamp
  createdBy: string
}

export interface Section {
  id: string
  courseId: string
  code: string
  name?: string
  semester: string  // free text: "Fall 2026"
  year: number      // extracted: 2026
  teacherIds: string[]
  schedule?: {
    days: string[]
    startTime: string
    endTime: string
    location?: string
  }
  maxStudents?: number
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Classroom {
  id: string
  sectionId: string
  courseId: string
  teacherIds: string[]
  name: string      // generated: "CSE220-A Fall 2026"
  description?: string
  joinCode: string  // 8-char alphanumeric, unique
  isActive: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
  settings: {
    allowStudentPosts: boolean
    allowStudentComments: boolean
  }
}