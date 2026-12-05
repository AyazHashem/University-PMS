# University Project Management System — Technical Architecture

## 1. Overall System Architecture

### 1.1 High-Level Diagram
```
┌─────────────────────────────────────────────────────────────────┐
│                        React SPA (Vite)                         │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌───────────┐ │
│  │   Teacher   │ │  Student    │ │   Shared    │ │  Auth/    │ │
│  │  Dashboard  │ │  Dashboard  │ │  Components │ │  Routing  │ │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └─────┬─────┘ │
│         │               │               │             │       │
│         └───────────────┼───────────────┼─────────────┘       │
│                         ▼               ▼                     │
│              ┌─────────────────────────────────┐             │
│              │      TanStack Query +           │             │
│              │      React Hook Form + Zod      │             │
│              └───────────────┬─────────────────┘             │
│                              │                                │
│         ┌────────────────────┼────────────────────┐          │
│         ▼                    ▼                    ▼          │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐     │
│  │ Firebase    │    │ Cloud       │    │ Firebase    │     │
│  │ Auth        │    │ Firestore   │    │ Storage     │     │
│  │ (Custom     │    │ (Security   │    │ (Security   │     │
│  │  Claims)    │    │  Rules)     │    │  Rules)     │     │
│  └─────────────┘    └─────────────┘    └─────────────┘     │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 Architecture Principles
- **Security First**: All authorization enforced in Firebase Security Rules, not frontend
- **Type Safety**: End-to-end TypeScript with shared types between frontend and security rules logic
- **Modularity**: Feature-based folder structure (`src/features/`)
- **Real-time**: Firestore listeners for live updates (stream, grading, comments)
- **Offline-Capable**: Firestore offline persistence + React Query cache
- **Minimal Dependencies**: Only essential libraries; no Redux, no Saga, no heavy UI kits

---

## 2. Frontend Architecture

### 2.1 Technology Stack
| Layer | Technology | Version |
|-------|------------|---------|
| Build | Vite | 5.x |
| Framework | React | 18.x |
| Language | TypeScript | 5.x |
| UI Library | Material UI (MUI) | 5.x |
| Routing | React Router | 6.x |
| Server State | TanStack Query | 5.x |
| Forms | React Hook Form + Zod | 7.x / 3.x |
| Date/Time | date-fns | 3.x |
| Icons | MUI Icons + Lucide React | - |
| Notifications | MUI Snackbar (custom hook) | - |

### 2.2 Project Structure
```
src/
├── app/
│   ├── routes/
│   │   ├── index.tsx              # Route definitions + guards
│   │   ├── teacherRoutes.tsx      # Teacher-only routes
│   │   ├── studentRoutes.tsx      # Student-only routes
│   │   └── publicRoutes.tsx       # Login, join, landing
│   ├── providers/
│   │   ├── AuthProvider.tsx       # Firebase auth state + custom claims
│   │   ├── QueryProvider.tsx      # TanStack Query client
│   │   ├── ThemeProvider.tsx      # MUI theme (light/dark)
│   │   └── FirebaseProvider.tsx   # Firebase app initialization
│   ├── layout/
│   │   ├── AppShell.tsx           # Main layout with drawer
│   │   ├── TeacherSidebar.tsx     # Teacher navigation
│   │   ├── StudentSidebar.tsx     # Student navigation
│   │   ├── TopBar.tsx             # User menu, notifications
│   │   └── ClassroomHeader.tsx    # Classroom context bar
│   └── App.tsx                    # Root component
├── features/
│   ├── auth/
│   │   ├── components/            # LoginForm, SignupForm, RoleSelect
│   │   ├── hooks/                 # useAuth, useSignup, useLogin
│   │   ├── services/              # authService (Firebase Auth wrappers)
│   │   ├── types.ts               # UserRole, AuthUser, SignupData
│   │   └── index.ts
│   ├── classroom/
│   │   ├── components/            # ClassroomCard, ClassroomGrid, JoinDialog
│   │   ├── hooks/                 # useClassrooms, useClassroom, useJoinCode
│   │   ├── services/              # classroomService
│   │   ├── types.ts               # Classroom, JoinCode, ClassroomSettings
│   │   └── index.ts
│   ├── course/
│   │   ├── components/            # CourseForm, SectionForm, CourseList
│   │   ├── hooks/                 # useCourses, useSections
│   │   ├── services/              # courseService
│   │   ├── types.ts               # Course, Section, Semester
│   │   └── index.ts
│   ├── stream/
│   │   ├── components/            # StreamFeed, PostCard, CreatePostDialog
│   │   ├── hooks/                 # useStream, usePosts
│   │   ├── services/              # postService
│   │   ├── types.ts               # Post, PostType, Announcement, Material, Query
│   │   └── index.ts
│   ├── assignment/
│   │   ├── components/            # AssignmentForm, AssignmentCard, QuestionBuilder
│   │   ├── hooks/                 # useAssignments, useAssignment
│   │   ├── services/              # assignmentService
│   │   ├── types.ts               # Assignment, AssignmentQuestion, AssignmentType
│   │   └── index.ts
│   ├── submission/
│   │   ├── components/            # SubmissionForm, SubmissionCard, AttemptHistory
│   │   ├── hooks/                 # useSubmissions, useSubmission
│   │   ├── services/              # submissionService
│   │   ├── types.ts               # Submission, Attempt, Attachment
│   │   └── index.ts
│   ├── grading/
│   │   ├── components/            # GradingPanel, QuestionGrader, GradeHistory, ReleaseToggle
│   │   ├── hooks/                 # useGrading, useGradeHistory
│   │   ├── services/              # gradingService
│   │   ├── types.ts               # GradeEntry, GradeRelease
│   │   └── index.ts
│   ├── comments/
│   │   ├── components/            # CommentThread, CommentInput, PrivateCommentThread
│   │   ├── hooks/                 # useComments, usePrivateComments
│   │   ├── services/              # commentService
│   │   ├── types.ts               # Comment, PrivateComment
│   │   └── index.ts
│   ├── enrollment/
│   │   ├── components/            # EnrollmentManager, StudentList, RemoveStudentDialog
│   │   ├── hooks/                 # useEnrollments, useEnrollmentActions
│   │   ├── services/              # enrollmentService
│   │   ├── types.ts               # Enrollment, EnrollmentStatus
│   │   └── index.ts
│   └── profile/
│       ├── components/            # ProfileCard, AvatarUpload
│       ├── hooks/                 # useProfile
│       ├── services/              # profileService
│       ├── types.ts               # UserProfile
│       └── index.ts
├── shared/
│   ├── components/
│   │   ├── ui/                    # Button, Card, Input, Select, Avatar, Chip, etc.
│   │   ├── forms/                 # FormField, FileUploader, RichTextEditor
│   │   ├── feedback/              # LoadingSkeleton, EmptyState, ErrorAlert, Toast
│   │   ├── navigation/            # Breadcrumbs, Tabs, Pagination
│   │   └── layout/                # Container, Grid, Stack, Divider
│   ├── hooks/
│   │   ├── useAuth.ts             # Current user + role
│   │   ├── useFirestore.ts        # Typed Firestore helpers
│   │   ├── useStorage.ts          # Upload/delete files
│   │   ├── useRealtime.ts         # Subscription helpers
│   │   ├── useDebounce.ts
│   │   └── useMediaQuery.ts
│   ├── services/
│   │   ├── firebase.ts            # Firebase app, auth, firestore, storage exports
│   │   ├── firestore.ts           # Collection references, converters
│   │   ├── storage.ts             # Upload/download helpers
│   │   └── converters.ts          # Firestore data converters (TS ↔ Firestore)
│   ├── types/
│   │   ├── index.ts               # All shared interfaces
│   │   ├── firebase.ts            # Firestore Timestamp, DocumentReference types
│   │   └── enums.ts               # Role, PostType, AssignmentType, SubmissionStatus
│   ├── utils/
│   │   ├── date.ts                # Formatting, relative time
│   │   ├── validation.ts          # Zod schemas
│   │   ├── formatting.ts          # Truncate, slugify, initials
│   │   ├── classNames.ts          # clsx helper
│   │   └── constants.ts           # MAX_FILE_SIZE, ALLOWED_MIME_TYPES, JOIN_CODE_LENGTH
│   └── constants/
│       ├── roles.ts
│       ├── postTypes.ts
│       ├── assignmentTypes.ts
│       └── routes.ts
├── firebase/
│   ├── config.ts                  # Firebase initialization (client-side)
│   ├── firestore.rules            # Security rules (for reference/deploy)
│   └── storage.rules              # Storage rules (for reference/deploy)
└── main.tsx                       # Entry point
```

### 2.3 Routing Structure
```typescript
// Public Routes
/                          → LandingPage (role selection for new users)
/login                     → LoginPage
/signup                    → SignupPage (with role selection)
/join/:code                → JoinClassroomPage (code validation)

// Teacher Routes (require role: teacher)
/teacher/dashboard         → TeacherDashboard (classroom cards + create)
/teacher/classroom/:classroomId
  /stream                  → TeacherStream (all posts)
  /classwork               → TeacherClasswork (assignments + materials)
  /people                  → TeacherPeople (enrollments + manage)
  /grades                  → TeacherGrades (gradebook overview)
/teacher/classroom/:classroomId/assignments/:assignmentId
  /edit                    → AssignmentEditor (with QuestionBuilder)
  /submissions             → SubmissionsList (with grading)
  /submissions/:submissionId → GradingPanel (question-level + release)

// Student Routes (require role: student)
/student/dashboard         → StudentDashboard (enrolled classroom cards)
/student/classroom/:classroomId
  /stream                  → StudentStream (announcements, materials, queries)
  /classwork               → StudentClasswork (assignments + submissions)
  /grades                  → StudentGrades (released grades only)
/student/classroom/:classroomId/assignments/:assignmentId
  /view                    → AssignmentDetail (with submit/resubmit)
  /submission/:submissionId → SubmissionDetail (view grade + private comments)

// Shared
/profile                   → ProfilePage
/settings                  → SettingsPage (future)
```

### 2.4 State Management Strategy
| State Type | Solution | Scope |
|------------|----------|-------|
| Authentication | React Context + Firebase Auth listener | Global |
| User Profile | React Query (cached) + Context (current user) | Global |
| Server Data | TanStack Query (caching, deduping, invalidation) | Per feature |
| Form State | React Hook Form (local) | Per component |
| UI State (modals, drawers) | React useState / useReducer | Local |
| Real-time Listeners | Custom hooks (`useRealtime`) returning Query data | Per feature |

### 2.5 Theming & Responsive Design
- **MUI Theme**: Custom palette (primary: indigo, secondary: teal), typography (Inter), spacing scale
- **Dark Mode**: System preference + manual toggle (persisted in localStorage)
- **Breakpoints**: xs (<600), sm (600-960), md (960-1280), lg (1280-1920), xl (>1920)
- **Layout**: 
  - Desktop: Persistent left drawer (240px) + top bar (64px)
  - Tablet: Temporary drawer (hamburger menu)
  - Mobile: Temporary drawer + bottom navigation (future)
- **Components**: All custom components use MUI `styled` or `sx` prop; no raw CSS

---

## 3. Firebase Service Architecture

### 3.1 Firebase Project Structure
```
Firebase Project
├── Authentication
│   ├── Email/Password provider
│   ├── Google OAuth provider
│   └── Custom Claims: { role: "teacher" | "student" }
├── Cloud Firestore
│   ├── Database: (default)
│   ├── Security Rules: firestore.rules
│   └── Indexes: Composite indexes for queries
├── Firebase Storage
│   ├── Bucket: <project-id>.appspot.com
│   └── Security Rules: storage.rules
├── Firebase Hosting
│   ├── Site: <project-id>
│   └── Rewrites: SPA fallback to index.html
└── Cloud Functions (Optional - Phase 2+)
    ├── setUserRole (callable)
    ├── onUserCreate (trigger)
    ├── onGradeChange (audit log)
    └── cleanupOrphanedFiles (scheduled)
```

### 3.2 Service Responsibilities
| Service | Purpose | Key Operations |
|---------|---------|----------------|
| **Firebase Auth** | Identity management | signIn, signUp, signOut, sendPasswordReset, getIdTokenResult (claims) |
| **Firestore** | Primary data store | CRUD, real-time listeners, transactions, batch writes |
| **Firebase Storage** | File storage | upload (resumable), download (signed URLs), delete, metadata |
| **Cloud Functions** | Server-side logic | Role assignment, audit triggers, cleanup, notifications |

---

## 4. Firestore Data Model

### 4.1 Collection Hierarchy
```
users/{userId}
courses/{courseId}
sections/{sectionId}
classrooms/{classroomId}
  ├── posts/{postId}
  │   └── comments/{commentId}
  ├── assignments/{assignmentId}
  │   ├── submissions/{submissionId}
  │   │   ├── comments/{commentId}          (PRIVATE)
  │   │   └── gradeHistory/{historyId}
  │   └── questions/{questionId}            (Subcollection for quiz/exam)
  ├── enrollments/{enrollmentId}            (studentId = doc ID)
  └── settings/{settingsId}                 (Singleton)

users/{userId}/enrollments/{enrollmentId}   (Mirror for student dashboard)
```

### 4.2 Core TypeScript Interfaces

#### User Profile
```typescript
// users/{userId}
interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'teacher' | 'student';
  createdAt: Timestamp;
  updatedAt: Timestamp;
  // Teacher fields
  taughtCourseIds?: string[];
  taughtSectionIds?: string[];
  // Student fields
  enrolledSectionIds?: string[];  // Max 1 per course
}
```

#### Course
```typescript
// courses/{courseId}
interface Course {
  id: string;
  code: string;                    // e.g., "CSE220"
  name: string;                    // e.g., "Data Structures"
  description?: string;
  department?: string;
  credits?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;               // Teacher UID
}
```

#### Section
```typescript
// sections/{sectionId}
interface Section {
  id: string;
  courseId: string;
  code: string;                    // e.g., "A", "B", "1"
  name?: string;
  semester: string;                // Free text: "Fall 2026"
  year: number;                    // Extracted: 2026
  teacherIds: string[];            // Usually 1
  schedule?: {
    days: string[];
    startTime: string;
    endTime: string;
    location?: string;
  };
  maxStudents?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

#### Classroom (1:1 with Section)
```typescript
// classrooms/{classroomId}
interface Classroom {
  id: string;
  sectionId: string;
  courseId: string;                // Denormalized
  teacherIds: string[];            // Denormalized
  name: string;                    // Generated: "CSE220-A Fall 2026"
  description?: string;
  joinCode: string;                // 8-char alphanumeric, unique
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  settings: {
    allowStudentPosts: boolean;    // Queries
    allowStudentComments: boolean;
  };
}
```

#### Classroom Posts (Announcements, Materials, Queries)
```typescript
// classrooms/{classroomId}/posts/{postId}
type PostType = 'announcement' | 'material' | 'query';

interface ClassroomPost {
  id: string;
  classroomId: string;
  type: PostType;
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  authorRole: 'teacher' | 'student';
  attachments: Attachment[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  // Query-specific
  isResolved?: boolean;
}

// classrooms/{classroomId}/posts/{postId}/comments/{commentId}
interface Comment {
  id: string;
  postId: string;
  classroomId: string;
  authorId: string;
  authorName: string;
  authorRole: 'teacher' | 'student';
  content: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

#### Assignments
```typescript
// classrooms/{classroomId}/assignments/{assignmentId}
type AssignmentType = 'homework' | 'project' | 'quiz' | 'exam';

interface Assignment {
  id: string;
  classroomId: string;
  sectionId: string;
  title: string;
  description: string;
  type: AssignmentType;
  authorId: string;
  authorName: string;
  attachments: Attachment[];
  dueDate?: Timestamp;
  isGraded: boolean;               // Always true for quiz/exam
  maxPoints?: number;              // Sum of question marks
  allowLateSubmission: boolean;
  latePenaltyPercent?: number;
  status: 'draft' | 'published' | 'closed';
  createdAt: Timestamp;
  updatedAt: Timestamp;
  // Questions for quiz/exam (subcollection or embedded)
  questions?: AssignmentQuestion[];
}

interface AssignmentQuestion {
  id: string;
  type: 'mcq' | 'written';
  text: string;
  marks: number;
  order: number;
  // MCQ
  options?: string[];
  correctOptionIndex?: number;     // Instructor reference only
  // Written
  expectedAnswer?: string;
}
```

#### Submissions
```typescript
// classrooms/{classroomId}/assignments/{assignmentId}/submissions/{submissionId}
type SubmissionStatus = 'draft' | 'submitted' | 'graded' | 'returned';

interface Submission {
  id: string;                      // Student UID (one submission per student per attempt)
  assignmentId: string;
  classroomId: string;
  studentId: string;
  studentName: string;
  content: string;                 // Text response
  attachments: Attachment[];
  status: SubmissionStatus;
  attemptNumber: number;           // 1, 2, 3...
  previousSubmissionIds: string[]; // Chain of prior attempts
  submittedAt?: Timestamp;
  gradedAt?: Timestamp;
  grade?: number;                  // Current total grade
  maxPoints?: number;              // Denormalized
  feedback?: string;               // Overall feedback
  gradedBy?: string;
  isReleased: boolean;             // Teacher controls visibility
  // Per-question grades (for quiz/exam)
  questionGrades?: QuestionGrade[];
  gradeHistory: GradeEntry[];
}

interface QuestionGrade {
  questionId: string;
  marksAwarded: number;
  maxMarks: number;
  feedback?: string;
}

interface GradeEntry {
  grade: number;
  maxPoints: number;
  feedback: string;
  questionGrades?: QuestionGrade[];
  gradedBy: string;
  gradedAt: Timestamp;
  isCurrent: boolean;              // Only one true
}
```

#### Private Comments (Submission-Level)
```typescript
// classrooms/{classroomId}/assignments/{assignmentId}/submissions/{submissionId}/comments/{commentId}
interface PrivateComment {
  id: string;
  submissionId: string;
  assignmentId: string;
  classroomId: string;
  authorId: string;
  authorName: string;
  authorRole: 'teacher' | 'student';
  content: string;
  createdAt: Timestamp;
}
```

#### Grade History (Audit)
```typescript
// classrooms/{classroomId}/assignments/{assignmentId}/submissions/{submissionId}/gradeHistory/{historyId}
// Immutable append-only; mirrors Submission.gradeHistory for querying
interface GradeHistoryEntry {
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
  gradedAt: Timestamp;
}
```

#### Enrollments
```typescript
// classrooms/{classroomId}/enrollments/{enrollmentId}  (enrollmentId = studentId)
interface ClassroomEnrollment {
  id: string;                      // Student UID
  classroomId: string;
  sectionId: string;
  courseId: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: 'student';
  enrolledAt: Timestamp;
  status: 'active' | 'dropped';
  droppedAt?: Timestamp;
  droppedBy?: string;              // Teacher UID if removed
}

// users/{userId}/enrollments/{enrollmentId}  (enrollmentId = classroomId)
interface UserEnrollment {
  id: string;                      // Classroom ID
  classroomId: string;
  sectionId: string;
  courseId: string;
  classroomName: string;
  courseCode: string;
  sectionCode: string;
  teacherName: string;
  enrolledAt: Timestamp;
  status: 'active' | 'dropped';
}
```

#### Attachments (Shared)
```typescript
interface Attachment {
  id: string;                      // Storage object name
  name: string;                    // Original filename
  mimeType: string;
  size: number;                    // Bytes
  url: string;                     // Download URL
  storagePath: string;             // Full storage path
  uploadedAt: Timestamp;
  uploadedBy: string;
}
```

### 4.3 Denormalization Strategy
| Field | Source | Updated By |
|-------|--------|------------|
| `Classroom.courseId` | Section.courseId | Teacher create classroom |
| `Classroom.teacherIds` | Section.teacherIds | Teacher create classroom |
| `Classroom.name` | Course.code + Section.code + Section.semester | Auto-generated |
| `Assignment.sectionId` | Classroom.sectionId | Teacher create assignment |
| `Assignment.maxPoints` | Sum of questions.marks | Auto-calculated on save |
| `Submission.studentName` | UserProfile.displayName | Student submit |
| `Submission.maxPoints` | Assignment.maxPoints | Denormalized on create |
| `Enrollment.courseId` | Classroom.courseId | Enrollment create |
| `UserEnrollment.*` | Classroom + Section + Course | Dual-write on enroll |

### 4.4 Required Composite Indexes
```javascript
// Firestore indexes (deploy via firebase.json or console)
indexes:
  - collectionGroup: "enrollments"
    queryScope: COLLECTION
    fields:
      - fieldPath: "userId"
        order: ASCENDING
      - fieldPath: "status"
        order: ASCENDING
      - fieldPath: "courseId"
        order: ASCENDING

  - collectionGroup: "posts"
    queryScope: COLLECTION
    fields:
      - fieldPath: "classroomId"
        order: ASCENDING
      - fieldPath: "createdAt"
        order: DESCENDING

  - collectionGroup: "assignments"
    queryScope: COLLECTION
    fields:
      - fieldPath: "classroomId"
        order: ASCENDING
      - fieldPath: "dueDate"
        order: ASCENDING
      - fieldPath: "status"
        order: ASCENDING

  - collectionGroup: "submissions"
    queryScope: COLLECTION
    fields:
      - fieldPath: "assignmentId"
        order: ASCENDING
      - fieldPath: "studentId"
        order: ASCENDING
      - fieldPath: "attemptNumber"
        order: DESCENDING

  - collectionGroup: "gradeHistory"
    queryScope: COLLECTION
    fields:
      - fieldPath: "submissionId"
        order: ASCENDING
      - fieldPath: "gradedAt"
        order: DESCENDING
```

---

## 5. Authentication & Authorization

### 5.1 Authentication Flow
```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Firebase Auth
    participant Cloud Function
    User->>Frontend: Sign up (email/password + role)
    Frontend->>Firebase Auth: createUserWithEmailAndPassword
    Firebase Auth-->>Frontend: UserCredential
    Frontend->>Cloud Function: setUserRole(uid, role)
    Cloud Function->>Firebase Auth: admin.auth().setCustomUserClaims(uid, {role})
    Cloud Function-->>Frontend: Success
    Frontend->>Firebase Auth: User reloads (getIdTokenResult)
    Firebase Auth-->>Frontend: Token with custom claims
    Frontend->>App: Redirect to role dashboard
```

### 5.2 Role Assignment
- **Signup**: User selects role → stored in `UserProfile.role` + Custom Claim
- **Custom Claim**: `{ role: "teacher" | "student" }` — available in `request.auth.token.role`
- **Token Refresh**: Claims propagate on next token refresh (1hr) or forced reload
- **Admin Override**: Future admin panel can modify claims via Cloud Function

### 5.3 Authorization Model
| Resource | Teacher Access | Student Access |
|----------|----------------|----------------|
| Courses | CRUD (own) | Read (enrolled) |
| Sections | CRUD (own) | Read (enrolled) |
| Classrooms | CRUD (own) | Read (enrolled) |
| Posts (Ann/Mat) | CRUD | Read + Comment |
| Posts (Query) | Read + Delete | Create + Read + Comment |
| Assignments | CRUD | Read + Submit |
| Submissions | Read + Grade + Release | Read (own, if released) |
| Private Comments | Read/Write (own submissions) | Read/Write (own submission) |
| Public Comments | CRUD (own) + Delete (queries) | CRUD (own) |
| Enrollments | CRUD (manage students) | Create (join) + Update (leave) |
| Files | Upload/Delete (own posts) | Upload (submissions) + Download (authorized) |

---

## 6. Firestore Security Rules

### 6.1 Complete Rules File
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // ==========================================
    // HELPER FUNCTIONS
    // ==========================================
    function isSignedIn() {
      return request.auth != null;
    }
    
    function getRole() {
      return request.auth.token.role;
    }
    
    function isTeacher() {
      return getRole() == 'teacher';
    }
    
    function isStudent() {
      return getRole() == 'student';
    }
    
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    function getClassroom(classroomId) {
      return get(/databases/$(database)/documents/classrooms/$(classroomId));
    }
    
    function getAssignment(classroomId, assignmentId) {
      return get(/databases/$(database)/documents/classrooms/$(classroomId)/assignments/$(assignmentId));
    }
    
    function getSubmission(classroomId, assignmentId, submissionId) {
      return get(/databases/$(database)/documents/classrooms/$(classroomId)/assignments/$(assignmentId)/submissions/$(submissionId));
    }
    
    function isClassroomTeacher(classroomId) {
      let classroom = getClassroom(classroomId);
      return classroom.exists && request.auth.uid in classroom.data.teacherIds;
    }
    
    function isEnrolledStudent(classroomId) {
      return exists(/databases/$(database)/documents/classrooms/$(classroomId)/enrollments/$(request.auth.uid));
    }
    
    function canViewClassroom(classroomId) {
      return isClassroomTeacher(classroomId) || isEnrolledStudent(classroomId);
    }
    
    function canManageClassroom(classroomId) {
      return isClassroomTeacher(classroomId);
    }
    
    function isAssignmentInstructor(classroomId, assignmentId) {
      let assignment = getAssignment(classroomId, assignmentId);
      return assignment.exists && request.auth.uid == assignment.data.authorId;
    }
    
    function isSubmissionOwner(classroomId, assignmentId, submissionId) {
      let submission = getSubmission(classroomId, assignmentId, submissionId);
      return submission.exists && request.auth.uid == submission.data.studentId;
    }
    
    function isBeforeDueDate(classroomId, assignmentId) {
      let assignment = getAssignment(classroomId, assignmentId);
      if (!assignment.exists) return false;
      let dueDate = assignment.data.dueDate;
      let allowLate = assignment.data.allowLateSubmission == true;
      return !dueDate || request.time < dueDate || allowLate;
    }
    
    function hasActiveEnrollmentInCourse(courseId) {
      let enrollments = firestore.query(
        'users', request.auth.uid, 'enrollments'
      ).where('courseId', '==', courseId).where('status', '==', 'active');
      return enrollments.size > 0;
    }
    
    function validatePostData(postData) {
      return postData.title is string && postData.title.size() > 0
          && postData.description is string
          && postData.classroomId is string
          && postData.authorId == request.auth.uid
          && postData.createdAt == request.time;
    }
    
    function validateAssignmentData(assignmentData) {
      return assignmentData.title is string && assignmentData.title.size() > 0
          && assignmentData.description is string
          && assignmentData.classroomId is string
          && assignmentData.authorId == request.auth.uid
          && assignmentData.createdAt == request.time
          && assignmentData.type in ['homework', 'project', 'quiz', 'exam']
          && assignmentData.isGraded is bool;
    }
    
    function validateSubmissionData(submissionData) {
      return submissionData.studentId == request.auth.uid
          && submissionData.assignmentId is string
          && submissionData.classroomId is string
          && submissionData.attemptNumber is int
          && submissionData.attemptNumber > 0
          && submissionData.status in ['draft', 'submitted']
          && submissionData.createdAt == request.time;
    }

    // ==========================================
    // USERS
    // ==========================================
    match /users/{userId} {
      allow read: if isSignedIn() && (isOwner(userId) || isTeacher());
      allow create: if isSignedIn() && isOwner(userId);
      allow update: if isSignedIn() && (isOwner(userId) || (isTeacher() && request.resource.data.role == 'student'));
      allow delete: if false; // Admin only via Functions
    }

    // ==========================================
    // COURSES
    // ==========================================
    match /courses/{courseId} {
      allow read: if isSignedIn() && (isTeacher() || (isStudent() && courseId in getUserEnrolledCourses()));
      allow create: if isSignedIn() && isTeacher() && request.resource.data.createdBy == request.auth.uid;
      allow update, delete: if isSignedIn() && isTeacher() && resource.data.createdBy == request.auth.uid;
    }

    // ==========================================
    // SECTIONS
    // ==========================================
    match /sections/{sectionId} {
      allow read: if isSignedIn() && (isTeacher() || (isStudent() && sectionId in getUserEnrolledSections()));
      allow create: if isSignedIn() && isTeacher();
      allow update, delete: if isSignedIn() && isTeacher() && request.auth.uid in resource.data.teacherIds;
    }

    // ==========================================
    // CLASSROOMS
    // ==========================================
    match /classrooms/{classroomId} {
      allow read: if isSignedIn() && canViewClassroom(classroomId);
      allow create: if isSignedIn() && isTeacher();
      allow update, delete: if isSignedIn() && canManageClassroom(classroomId);
      
      // Classroom Settings (singleton)
      match /settings/{settingsId} {
        allow read: if isSignedIn() && canViewClassroom(classroomId);
        allow write: if isSignedIn() && canManageClassroom(classroomId);
      }
      
      // ==========================================
      // ENROLLMENTS
      // ==========================================
      match /enrollments/{enrollmentId} {
        allow read: if isSignedIn() && canViewClassroom(classroomId);
        
        // Student joins via code
        allow create: if isSignedIn() 
                        && isStudent()
                        && enrollmentId == request.auth.uid
                        && enrollmentId == request.resource.data.userId
                        && request.resource.data.classroomId == classroomId
                        && request.resource.data.status == 'active'
                        && request.resource.data.enrolledAt == request.time
                        && !hasActiveEnrollmentInCourse(request.resource.data.courseId);
        
        // Student leaves or teacher removes
        allow update: if isSignedIn() 
                        && ( // Student leaves own enrollment
                             (isOwner(enrollmentId) && isStudent() 
                              && request.resource.data.status == 'dropped'
                              && request.resource.data.droppedAt == request.time)
                           || // Teacher removes student
                             (canManageClassroom(classroomId) 
                              && request.resource.data.status == 'dropped'
                              && request.resource.data.droppedAt == request.time
                              && request.resource.data.droppedBy == request.auth.uid)
                           );
        allow delete: if isSignedIn() && canManageClassroom(classroomId);
      }
      
      // ==========================================
      // POSTS (Announcements, Materials, Queries)
      // ==========================================
      match /posts/{postId} {
        allow read: if isSignedIn() && canViewClassroom(classroomId);
        
        allow create: if isSignedIn() 
                        && validatePostData(request.resource.data)
                        && ( // Teacher creates announcement/material
                             (isTeacher() && canManageClassroom(classroomId) 
                              && request.resource.data.type in ['announcement', 'material']
                              && request.resource.data.authorRole == 'teacher')
                           || // Student creates query
                             (isStudent() && isEnrolledStudent(classroomId)
                              && request.resource.data.type == 'query'
                              && request.resource.data.authorRole == 'student')
                           );
        
        allow update: if isSignedIn() 
                        && (resource.data.authorId == request.auth.uid || canManageClassroom(classroomId))
                        && request.resource.data.updatedAt == request.time;
        
        allow delete: if isSignedIn() 
                        && (resource.data.authorId == request.auth.uid || canManageClassroom(classroomId));
        
        // Public Comments on Posts
        match /comments/{commentId} {
          allow read: if isSignedIn() && canViewClassroom(classroomId);
          allow create: if isSignedIn() 
                          && canViewClassroom(classroomId)
                          && request.resource.data.authorId == request.auth.uid
                          && request.resource.data.postId == postId
                          && request.resource.data.classroomId == classroomId
                          && request.resource.data.createdAt == request.time;
          allow update, delete: if isSignedIn() 
                                  && (resource.data.authorId == request.auth.uid || canManageClassroom(classroomId))
                                  && request.resource.data.updatedAt == request.time;
        }
      }
      
      // ==========================================
      // ASSIGNMENTS
      // ==========================================
      match /assignments/{assignmentId} {
        allow read: if isSignedIn() && canViewClassroom(classroomId);
        allow create: if isSignedIn() && canManageClassroom(classroomId) && validateAssignmentData(request.resource.data);
        allow update: if isSignedIn() && canManageClassroom(classroomId) && request.resource.data.updatedAt == request.time;
        allow delete: if isSignedIn() && canManageClassroom(classroomId);
        
        // Assignment Questions (for quiz/exam)
        match /questions/{questionId} {
          allow read: if isSignedIn() && canViewClassroom(classroomId);
          allow write: if isSignedIn() && canManageClassroom(classroomId);
        }
        
        // ==========================================
        // SUBMISSIONS
        // ==========================================
        match /submissions/{submissionId} {
          // Student reads own (if released) or teacher reads all
          allow read: if isSignedIn() 
                        && ( (isSubmissionOwner(classroomId, assignmentId, submissionId) 
                              && (resource.data.isReleased == true || isAssignmentInstructor(classroomId, assignmentId)))
                           || isAssignmentInstructor(classroomId, assignmentId) );
          
          // Student creates submission (enforces deadline)
          allow create: if isSignedIn() 
                          && isStudent()
                          && isEnrolledStudent(classroomId)
                          && submissionId == request.auth.uid
                          && validateSubmissionData(request.resource.data)
                          && isBeforeDueDate(classroomId, assignmentId);
          
          // Student updates draft/resubmit (before deadline), Teacher grades
          allow update: if isSignedIn() 
                          && ( // Student resubmit
                               (isSubmissionOwner(classroomId, assignmentId, submissionId)
                                && resource.data.status in ['draft', 'submitted']
                                && isBeforeDueDate(classroomId, assignmentId)
                                && request.resource.data.attemptNumber == resource.data.attemptNumber + 1
                                && request.resource.data.previousSubmissionIds.hasAll(resource.data.previousSubmissionIds)
                                && request.resource.data.previousSubmissionIds.hasAny([resource.data.id]))
                             || // Teacher grades
                               (isAssignmentInstructor(classroomId, assignmentId)
                                && request.resource.data.gradedAt == request.time
                                && request.resource.data.gradedBy == request.auth.uid
                                && request.resource.data.status in ['graded', 'returned']
                                && request.resource.data.gradeHistory.size() == resource.data.gradeHistory.size() + 1
                                && request.resource.data.gradeHistory[-1].isCurrent == true
                                && resource.data.gradeHistory.all(g, !g.isCurrent))
                             );
          
          allow delete: if false; // Submissions immutable
          
          // ==========================================
          // PRIVATE COMMENTS (Submission-Level)
          // ==========================================
          match /comments/{commentId} {
            allow read, write: if isSignedIn() 
                                  && (isSubmissionOwner(classroomId, assignmentId, submissionId) 
                                      || isAssignmentInstructor(classroomId, assignmentId))
                                  && request.resource.data.authorId == request.auth.uid
                                  && request.resource.data.createdAt == request.time;
          }
          
          // ==========================================
          // GRADE HISTORY (Audit - Append Only)
          // ==========================================
          match /gradeHistory/{historyId} {
            allow read: if isSignedIn() 
                          && (isSubmissionOwner(classroomId, assignmentId, submissionId) 
                              || isAssignmentInstructor(classroomId, assignmentId));
            allow create: if isSignedIn() && isAssignmentInstructor(classroomId, assignmentId);
            allow update, delete: if false;
          }
        }
      }
    }
    
    // ==========================================
    // USER ENROLLMENTS MIRROR
    // ==========================================
    match /users/{userId}/enrollments/{enrollmentId} {
      allow read: if isSignedIn() && (isOwner(userId) || isTeacher());
      allow write: if false; // Written via enrollment service (dual-write)
    }
  }
}
```

### 6.2 Rules Design Principles
1. **Deny by Default**: No `allow read, write: if true;`
2. **Role Checks First**: Every rule starts with `isSignedIn()` + role
3. **Ownership Verification**: `resource.data.authorId == request.auth.uid`
4. **Classroom Membership**: `canViewClassroom()` / `canManageClassroom()` helpers
5. **Business Logic in Rules**: Deadline enforcement, enrollment constraints, grade release
6. **Immutable Audit**: `gradeHistory` create-only, no update/delete
7. **Private Comments Isolation**: Separate subcollection with strict read/write

---

## 7. Firebase Storage Architecture

### 7.1 Folder Structure
```
gs://<project-id>.appspot.com/
├── users/
│   └── {userId}/
│       └── avatar_{timestamp}.{ext}
├── classrooms/
│   └── {classroomId}/
│       ├── posts/
│       │   └── {postId}/
│       │       └── {fileId}_{filename}
│       ├── assignments/
│       │   └── {assignmentId}/
│       │       ├── instructor/
│       │       │   └── {fileId}_{filename}
│       │       └── submissions/
│       │           └── {studentId}/
│       │               └── {submissionId}/
│       │                   └── {fileId}_{filename}
│       └── temp/                          # Staging for uploads
└── temp/                                  # Global staging
```

### 7.2 Storage Security Rules
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    function isSignedIn() {
      return request.auth != null;
    }
    
    function isTeacher() {
      return request.auth.token.role == 'teacher';
    }
    
    function isStudent() {
      return request.auth.token.role == 'student';
    }
    
    function isClassroomTeacher(classroomId) {
      return firestore.exists(/databases/(default)/documents/classrooms/$(classroomId))
        && request.auth.uid in firestore.get(/databases/(default)/documents/classrooms/$(classroomId)).data.teacherIds;
    }
    
    function isEnrolledStudent(classroomId) {
      return firestore.exists(/databases/(default)/documents/classrooms/$(classroomId)/enrollments/$(request.auth.uid));
    }
    
    function canAccessClassroomFiles(classroomId) {
      return isClassroomTeacher(classroomId) || isEnrolledStudent(classroomId);
    }
    
    function isSubmissionOwner(classroomId, assignmentId, studentId) {
      let submission = firestore.get(/databases/(default)/documents/classrooms/$(classroomId)/assignments/$(assignmentId)/submissions/$(studentId));
      return submission.exists && submission.data.studentId == request.auth.uid;
    }
    
    function isAssignmentInstructor(classroomId, assignmentId) {
      let assignment = firestore.get(/databases/(default)/documents/classrooms/$(classroomId)/assignments/$(assignmentId));
      return assignment.exists && assignment.data.authorId == request.auth.uid;
    }
    
    // User Avatars
    match /users/{userId}/avatar {
      allow read: if true; // Public read for avatars
      allow write: if isSignedIn() && request.auth.uid == userId;
    }
    
    // Classroom Posts (Announcements, Materials)
    match /classrooms/{classroomId}/posts/{postId}/{fileName} {
      allow read: if isSignedIn() && canAccessClassroomFiles(classroomId);
      allow write: if isSignedIn() && isClassroomTeacher(classroomId);
    }
    
    // Assignment Instructor Attachments
    match /classrooms/{classroomId}/assignments/{assignmentId}/instructor/{fileName} {
      allow read: if isSignedIn() && canAccessClassroomFiles(classroomId);
      allow write: if isSignedIn() && isClassroomTeacher(classroomId);
    }
    
    // Student Submissions
    match /classrooms/{classroomId}/assignments/{assignmentId}/submissions/{studentId}/{submissionId}/{fileName} {
      allow read: if isSignedIn() 
                    && (request.auth.uid == studentId 
                        || isAssignmentInstructor(classroomId, assignmentId));
      allow write: if isSignedIn() && request.auth.uid == studentId;
    }
    
    // Temp/Staging (auto-cleanup via Functions)
    match /temp/{allPaths=**} {
      allow read, write: if isSignedIn();
    }
    
    match /classrooms/{classroomId}/temp/{allPaths=**} {
      allow read, write: if isSignedIn() && canAccessClassroomFiles(classroomId);
    }
  }
}
```

### 7.3 File Handling Policies
| Policy | Value |
|--------|-------|
| Max File Size | 50 MB (configurable) |
| Allowed MIME Types | `application/pdf`, `image/*`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `application/vnd.ms-powerpoint`, `application/vnd.openxmlformats-officedocument.presentationml.presentation`, `text/*`, `application/zip` |
| Virus Scanning | Not implemented (MVP) — rely on client validation |
| Download URLs | Signed URLs (1 hour expiry) via `getDownloadURL()` |
| Cleanup | Orphaned files (uploads without Firestore ref) cleaned by scheduled Function |

---

## 8. Core Application Modules

### 8.1 Module Dependency Graph
```
Auth (Foundation)
    │
    ├── Profile
    │
    ├── Course/Section/Classroom (Teacher)
    │       │
    │       └── Enrollment (Student join/leave)
    │               │
    │               ├── Stream (Posts + Comments)
    │               │       ├── Announcements
    │               │       ├── Materials
    │               │       └── Queries
    │               │
    │               ├── Assignments
    │               │       ├── Questions (Quiz/Exam)
    │               │       └── Submissions
    │               │               ├── Private Comments
    │               │               └── Grading + Grade History
    │               │
    │               └── Public Comments (on Ann/Mat/Query)
    │
    └── Dashboard (Role-specific aggregation)
```

### 8.2 Module Responsibilities Detail

| Module | Key Files | Responsibilities |
|--------|-----------|------------------|
| **Auth** | `features/auth/` | Signup/Login, role selection, custom claims, password reset, session persistence |
| **Profile** | `features/profile/` | Display name, avatar upload, role display, account settings |
| **Course/Section/Classroom** | `features/course/` | Teacher: CRUD courses, sections, classrooms (name auto-gen), join code generation |
| **Enrollment** | `features/enrollment/` | Student: join via code (validates 1-section rule), leave; Teacher: remove student, list |
| **Stream** | `features/stream/` | Unified feed: real-time listener, polymorphic post rendering, create dialog |
| **Announcements** | `features/stream/` | Title, description, attachments, public comments |
| **Materials** | `features/stream/` | Title, description, file uploads, public comments, file viewer |
| **Queries** | `features/stream/` | Student creates, instructor replies/deletes, public comments |
| **Assignments** | `features/assignment/` | CRUD, due date, type (hw/proj/quiz/exam), question builder (MCQ + Written), marks |
| **Submissions** | `features/submission/` | Student: text + files, resubmit (attempt++), deadline check; Teacher: list, filter |
| **Grading** | `features/grading/` | Question-level grading (MCQ auto-check + manual), total calc, feedback, release toggle, history |
| **Private Comments** | `features/comments/` | Threaded, real-time, submission-scoped, student+teacher only |
| **Public Comments** | `features/comments/` | Threaded, post-scoped, classroom members, instructor can delete queries |

---

## 9. Data Flows for Critical Operations

### 9.1 Student Joins Classroom
```typescript
// Client: enrollmentService.joinClassroom(code)
async function joinClassroom(code: string) {
  // 1. Query classroom by joinCode
  const classroomQuery = query(
    collection(db, 'classrooms'),
    where('joinCode', '==', code.toUpperCase()),
    where('isActive', '==', true),
    limit(1)
  );
  const classroomSnap = await getDocs(classroomQuery);
  if (classroomSnap.empty) throw new Error('Invalid code');
  const classroom = classroomSnap.docs[0].data() as Classroom;
  
  // 2. Check enrollment constraint (1 section per course)
  const userEnrollments = query(
    collection(db, 'users', auth.currentUser.uid, 'enrollments'),
    where('courseId', '==', classroom.courseId),
    where('status', '==', 'active')
  );
  const existing = await getDocs(userEnrollments);
  if (!existing.empty) throw new Error(`Already enrolled in ${existing.docs[0].data().classroomName}`);
  
  // 3. Transaction: write both enrollment docs
  await runTransaction(db, async (tx) => {
    const enrollmentRef = doc(db, 'classrooms', classroom.id, 'enrollments', auth.currentUser.uid);
    const userEnrollmentRef = doc(db, 'users', auth.currentUser.uid, 'enrollments', classroom.id);
    
    tx.set(enrollmentRef, {
      id: auth.currentUser.uid,
      classroomId: classroom.id,
      sectionId: classroom.sectionId,
      courseId: classroom.courseId,
      userId: auth.currentUser.uid,
      userName: auth.currentUser.displayName,
      userEmail: auth.currentUser.email,
      role: 'student',
      enrolledAt: serverTimestamp(),
      status: 'active'
    });
    
    tx.set(userEnrollmentRef, {
      id: classroom.id,
      classroomId: classroom.id,
      sectionId: classroom.sectionId,
      courseId: classroom.courseId,
      classroomName: classroom.name,
      courseCode: classroom.courseId, // resolved via course lookup
      sectionCode: classroom.sectionId,
      teacherName: classroom.teacherIds[0], // resolved
      enrolledAt: serverTimestamp(),
      status: 'active'
    });
    
    // Update user profile enrolledSectionIds
    const userRef = doc(db, 'users', auth.currentUser.uid);
    tx.update(userRef, {
      enrolledSectionIds: arrayUnion(classroom.sectionId)
    });
  });
}
```

### 9.2 Assignment Submission with Deadline
```typescript
// Client: submissionService.createSubmission(assignmentId, data)
async function createSubmission(assignmentId: string, data: SubmissionInput) {
  const classroomId = getCurrentClassroomId(); // From context
  
  await runTransaction(db, async (tx) => {
    // 1. Read assignment (check deadline)
    const assignmentRef = doc(db, 'classrooms', classroomId, 'assignments', assignmentId);
    const assignmentSnap = await tx.get(assignmentRef);
    if (!assignmentSnap.exists()) throw new Error('Assignment not found');
    
    const assignment = assignmentSnap.data() as Assignment;
    const now = Timestamp.now();
    
    // Deadline enforcement (backend)
    if (assignment.dueDate && now > assignment.dueDate && !assignment.allowLateSubmission) {
      throw new Error('Submission deadline has passed');
    }
    
    // 2. Check existing submission (for attempt number)
    const submissionsRef = collection(db, 'classrooms', classroomId, 'assignments', assignmentId, 'submissions');
    const existingQuery = query(submissionsRef, where('studentId', '==', auth.currentUser.uid));
    const existingSnap = await getDocs(existingQuery);
    const attemptNumber = existingSnap.size + 1;
    const previousIds = existingSnap.docs.map(d => d.id);
    
    // 3. Create submission
    const submissionRef = doc(submissionsRef, auth.currentUser.uid); // ID = studentId for single active
    // Note: For multiple attempts, use auto-ID and track via attemptNumber
    
    const submission: Submission = {
      id: auth.currentUser.uid,
      assignmentId,
      classroomId,
      studentId: auth.currentUser.uid,
      studentName: auth.currentUser.displayName,
      content: data.content,
      attachments: data.attachments,
      status: 'submitted',
      attemptNumber,
      previousSubmissionIds: previousIds,
      submittedAt: serverTimestamp(),
      maxPoints: assignment.maxPoints,
      isReleased: false,
      gradeHistory: []
    };
    
    tx.set(submissionRef, submission);
  });
}
```

### 9.3 Teacher Grades Submission (Question-Level)
```typescript
// Client: gradingService.gradeSubmission(submissionId, grades)
async function gradeSubmission(submissionId: string, questionGrades: QuestionGrade[], feedback: string) {
  const classroomId = getCurrentClassroomId();
  const assignmentId = getCurrentAssignmentId();
  
  await runTransaction(db, async (tx) => {
    const submissionRef = doc(db, 'classrooms', classroomId, 'assignments', assignmentId, 'submissions', submissionId);
    const submissionSnap = await tx.get(submissionRef);
    if (!submissionSnap.exists()) throw new Error('Submission not found');
    
    const submission = submissionSnap.data() as Submission;
    const assignmentRef = doc(db, 'classrooms', classroomId, 'assignments', assignmentId);
    const assignmentSnap = await tx.get(assignmentRef);
    const assignment = assignmentSnap.data() as Assignment;
    
    // Calculate total
    const totalGrade = questionGrades.reduce((sum, q) => sum + q.marksAwarded, 0);
    const maxPoints = assignment.maxPoints || questionGrades.reduce((sum, q) => sum + q.maxMarks, 0);
    
    // Create grade history entry
    const historyEntry: GradeEntry = {
      grade: totalGrade,
      maxPoints,
      feedback,
      questionGrades,
      gradedBy: auth.currentUser.uid,
      gradedAt: serverTimestamp(),
      isCurrent: true
    };
    
    // Update submission
    tx.update(submissionRef, {
      grade: totalGrade,
      maxPoints,
      feedback,
      questionGrades,
      gradedAt: serverTimestamp(),
      gradedBy: auth.currentUser.uid,
      status: 'graded',
      gradeHistory: [
        ...submission.gradeHistory.map(h => ({ ...h, isCurrent: false })),
        historyEntry
      ]
    });
    
    // Also write to gradeHistory subcollection for querying
    const historyRef = doc(collection(db, 'classrooms', classroomId, 'assignments', assignmentId, 'submissions', submissionId, 'gradeHistory'));
    tx.set(historyRef, {
      ...historyEntry,
      submissionId,
      assignmentId,
      classroomId,
      studentId: submission.studentId
    });
  });
}
```

### 9.4 Private Comment on Submission
```typescript
// Client: commentService.addPrivateComment(submissionId, content)
async function addPrivateComment(submissionId: string, content: string) {
  const classroomId = getCurrentClassroomId();
  const assignmentId = getCurrentAssignmentId();
  
  const commentRef = doc(collection(db, 'classrooms', classroomId, 'assignments', assignmentId, 'submissions', submissionId, 'comments'));
  
  await setDoc(commentRef, {
    submissionId,
    assignmentId,
    classroomId,
    authorId: auth.currentUser.uid,
    authorName: auth.currentUser.displayName,
    authorRole: auth.currentUser.role, // From custom claim
    content,
    createdAt: serverTimestamp()
  });
  
  // Real-time listener on both student and teacher clients picks this up
}
```

---

## 10. Error Handling, Validation & Security

### 10.1 Error Handling Strategy
| Layer | Mechanism |
|-------|-----------|
| **Network/Server** | TanStack Query `onError` → `toast.error()` with user-friendly message |
| **Validation** | Zod schemas on form submit → field-level errors via React Hook Form |
| **Security Rules** | Permission denied → caught as `FirebaseError` with `code: 'permission-denied'` → generic "Access denied" |
| **Offline** | Firestore offline persistence + React Query retry; queue mutations |
| **Boundaries** | React Error Boundary per route → fallback UI with "Try again" |

### 10.2 Validation Schemas (Zod)
```typescript
// shared/utils/validation.ts
export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(2).max(50),
  role: z.enum(['teacher', 'student'])
});

export const classroomCreateSchema = z.object({
  courseId: z.string().min(1),
  sectionCode: z.string().min(1).max(10),
  sectionName: z.string().optional(),
  semester: z.string().min(1).max(50),
  description: z.string().optional()
});

export const assignmentCreateSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().min(1).max(5000),
  type: z.enum(['homework', 'project', 'quiz', 'exam']),
  dueDate: z.date().optional().nullable(),
  isGraded: z.boolean(),
  allowLateSubmission: z.boolean(),
  latePenaltyPercent: z.number().min(0).max(100).optional(),
  questions: z.array(z.object({
    type: z.enum(['mcq', 'written']),
    text: z.string().min(1),
    marks: z.number().positive(),
    options: z.array(z.string()).optional(),
    correctOptionIndex: z.number().optional(),
    expectedAnswer: z.string().optional(),
    order: z.number()
  })).optional()
}).refine(data => {
  if (data.type === 'quiz' || data.type === 'exam') {
    return data.questions && data.questions.length > 0;
  }
  return true;
}, { message: 'Quizzes and exams require at least one question', path: ['questions'] });

export const submissionSchema = z.object({
  content: z.string().max(10000).optional(),
  attachments: z.array(attachmentSchema).max(10)
});

export const gradeSchema = z.object({
  questionGrades: z.array(z.object({
    questionId: z.string(),
    marksAwarded: z.number().min(0),
    maxMarks: z.number().positive(),
    feedback: z.string().optional()
  })),
  feedback: z.string().max(5000).optional()
});
```

### 10.3 Security Checklist
- [ ] All Firestore writes validated in security rules
- [ ] Deadline enforcement in submission `create` rule
- [ ] Enrollment constraint (1 section/course) in enrollment `create` rule
- [ ] Private comments isolated in separate subcollection with strict rules
- [ ] Grade visibility controlled by `isReleased` flag
- [ ] Storage rules mirror Firestore permissions
- [ ] Custom claims used for role checks (not Firestore reads)
- [ ] No admin-only operations in client code (use Cloud Functions)
- [ ] Input sanitization on frontend (XSS prevention for rich text)
- [ ] File type/size validation before upload

---

## 11. Recommended Implementation Sequence

### Phase 0: Foundation (Week 1)
| Task | Deliverable |
|------|-------------|
| Initialize Vite + React + TS + MUI | Running dev server |
| Configure Firebase project (Auth, Firestore, Storage) | `firebase.json`, `.firebaserc` |
| Implement AuthProvider, custom claims sync | Login/Signup working |
| Create theme, layout components (AppShell, Sidebars) | Responsive shell |
| Set up React Query, React Hook Form, Zod | Query/devtools working |
| Deploy to Firebase Hosting (preview channel) | Live URL |

### Phase 1: Core Academic Structure (Week 1-2)
| Task | Deliverable |
|------|-------------|
| User profiles (CRUD, avatar) | Profile page |
| Courses CRUD (teacher) | Course list + form |
| Sections CRUD (teacher) | Section list + form |
| Classroom CRUD (teacher) + join code generation | Classroom cards + create dialog |
| Classroom name auto-generation | "CSE220-A Fall 2026" format |

### Phase 2: Enrollment System (Week 2)
| Task | Deliverable |
|------|-------------|
| Student join via code (validates 1-section rule) | Join page + toast errors |
| Student leave classroom | "Leave" button in classroom header |
| Teacher remove student | People tab + confirmation dialog |
| Dual-write enrollments (classroom + user mirror) | Student dashboard shows enrolled |

### Phase 3: Classroom Stream (Week 2-3)
| Task | Deliverable |
|------|-------------|
| Polymorphic StreamFeed component | Real-time post list |
| Announcements (CRUD + public comments) | Create/edit dialog, comment thread |
| Materials (CRUD + file upload + public comments) | File uploader, viewer, comments |
| Student Queries (create + instructor delete + comments) | Query card, instructor delete button |
| Post type badges, timestamps, author info | Polished UI |

### Phase 4: Assignments & Questions (Week 3)
| Task | Deliverable |
|------|-------------|
| Assignment CRUD (draft/published/closed) | Assignment form with tabs |
| Question Builder (MCQ + Written) | Dynamic question list, marks, options |
| Due date, late submission, grading toggle | Form fields with validation |
| File attachments for assignments | Instructor upload section |

### Phase 5: Student Submissions (Week 3-4)
| Task | Deliverable |
|------|-------------|
| Student assignment view (details + submit) | Submission form with file upload |
| Resubmission support (attempt numbering) | "Resubmit" button, attempt history |
| Deadline enforcement (frontend + backend) | Disabled submit + security rule |
| Submission status badges | Draft/Submitted/Graded/Returned |

### Phase 6: Grading & Grade Release (Week 4)
| Task | Deliverable |
|------|-------------|
| Teacher submissions list (filter by status) | Table with student, attempt, status |
| Grading panel (question-level) | MCQ auto-check, written manual, marks |
| Grade total calculation + feedback | Auto-sum, overall feedback |
| Grade release toggle (`isReleased`) | "Release grades" button |
| Grade history (audit) | Modal with timeline |

### Phase 7: Private Comments (Week 4)
| Task | Deliverable |
|------|-------------|
| Private comment thread on submission | Real-time, student+teacher only |
| Notification badge (optional) | Unread count in grading panel |

### Phase 8: Public Comments Polish (Week 4-5)
| Task | Deliverable |
|------|-------------|
| Threaded comments on announcements/materials/queries | Reply, edit, delete (own) |
| Instructor delete student queries | Delete button on query cards |
| Empty states, loading skeletons | Polished UX |

### Phase 9: Dashboards & Navigation (Week 5)
| Task | Deliverable |
|------|-------------|
| Teacher dashboard (classroom cards + stats) | Create classroom FAB, quick actions |
| Student dashboard (enrolled cards + due soon) | Upcoming assignments widget |
| Classroom header (tabs: Stream/Classwork/People/Grades) | Consistent navigation |
| Role-based route guards | 403 for unauthorized |

### Phase 10: Testing, Security Audit, Deploy (Week 5-6)
| Task | Deliverable |
|------|-------------|
| Run Tester workplan (functional + security) | Test report |
| Fix critical/high issues | Verified fixes |
| Security rules review (penetration test mindset) | Rules audit doc |
| Performance profiling (React DevTools, Firestore usage) | Optimizations |
| Production deploy + custom domain | Live MVP |

---

## 12. Technical Decisions Log

| Decision | Rationale | Alternative Considered |
|----------|-----------|------------------------|
| Vite over Next.js | SPA suffices; simpler, faster builds; no SSR needed | Next.js (overkill for Firebase-backed app) |
| TanStack Query over Redux/SWR | Best server-state DX; caching, invalidation, devtools | SWR (less features), Redux Toolkit Query (more boilerplate) |
| Custom claims for roles | Fast auth checks in rules; no Firestore read per request | Firestore `users/{uid}.role` (slower, more reads) |
| Classroom = 1:1 with Section | Simplifies model; matches Google Classroom mental model | Separate Classroom entity (more flexible but complex) |
| Embedded questions in Assignment | Single read for assignment + questions; quiz/exam usually <50 questions | Subcollection (better for huge exams, overkill for MVP) |
| Submission ID = Student UID (single active) | Simple query; resubmit via attemptNumber + history | Auto-ID per attempt (more flexible, more complex queries) |
| Grade history as subcollection + embedded | Embedded for submission view; subcollection for audit queries | Only embedded (hard to query across submissions) |
| Free-text semester | Fast MVP; no date logic needed | Structured terms (semesters, enrollment periods) |
| MUI over Tailwind | Component library + design system in one; faster for admin-like UI | Tailwind + Headless UI (more custom work) |
| No Cloud Functions (MVP) | All logic in client + security rules; simpler deploy | Functions for role sync, audit, cleanup (Phase 2) |

---

## 13. Future Extensibility (Post-MVP)

| Feature | Architecture Impact |
|---------|---------------------|
| Multi-university (multi-tenant) | Add `organizationId` to all root collections; update rules |
| Structured academic terms | Add `terms` collection; Sections reference term; enrollment periods |
| Automated quiz grading | Cloud Function on submission create for MCQ; store `autoGraded: true` |
| Notifications (email/push) | Cloud Functions on post/create, grade/release, deadline reminder |
| Rubrics for assignments | New `rubrics` collection; link to assignment; grading UI update |
| Plagiarism detection | Cloud Function on submission; integrate external API |
| Analytics dashboard | Aggregate queries via Cloud Functions + BigQuery export |
| Mobile app (React Native) | Shared `features/*/services`, `shared/types`, `shared/utils` |
| LTI integration | New auth flow; Cloud Functions for LTI launch handling |

---

*Document Version: 1.0*  
*Status: Approved for Implementation*  
*Next: Developer Workplan Creation*