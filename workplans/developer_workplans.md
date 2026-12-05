# University Project Management System — Developer Workplan

## Overview
This workplan breaks the implementation into 10 sequential phases. Each phase contains discrete modules with specific files, components, services, and acceptance criteria. Complete phases in order; later phases depend on earlier ones.

**Tech Stack**: Vite + React 18 + TypeScript + Material UI v5 + React Router v6 + TanStack Query v5 + React Hook Form v7 + Zod v3 + Firebase SDK v10

---

## Phase 0: Foundation & Project Setup

### 0.1 Project Initialization
**Files to Create:**
```
package.json
tsconfig.json
vite.config.ts
.eslintrc.cjs
.prettierrc
.env.example
.firebaseignore
firebase.json
.firebaserc
index.html
src/main.tsx
src/vite-env.d.ts
```

**Tasks:**
1. Run `npm create vite@latest . -- --template react-ts`
2. Install dependencies:
   ```bash
   npm install firebase @mui/material @mui/icons-material @mui/x-date-pickers @emotion/react @emotion/styled react-router-dom @tanstack/react-query react-hook-form zod date-fns clsx lucide-react
   npm install -D typescript @types/react @types/react-dom vite @vitejs/plugin-react eslint prettier @typescript-eslint/eslint-plugin @typescript-eslint/parser
   ```
3. Configure TypeScript strict mode, path aliases (`@/*` → `src/*`)
4. Configure ESLint + Prettier with MUI/React recommended rules
5. Set up Firebase project: `firebase init` → Hosting, Firestore, Storage, Functions (optional)
6. Create `.env.example` with Firebase config keys

**Acceptance Criteria:**
- [ ] `npm run dev` starts dev server on `http://localhost:5173`
- [ ] `npm run build` produces production bundle in `dist/`
- [ ] `npm run lint` passes with no errors
- [ ] Firebase config loads from environment variables
- [ ] Git repo initialized with proper `.gitignore`

---

### 0.2 Firebase Configuration & Auth Provider
**Files to Create/Modify:**
```
src/firebase/config.ts
src/firebase/firestore.rules
src/firebase/storage.rules
src/app/providers/FirebaseProvider.tsx
src/app/providers/AuthProvider.tsx
src/app/providers/QueryProvider.tsx
src/app/providers/ThemeProvider.tsx
src/app/providers/index.tsx
src/shared/services/firebase.ts
src/shared/services/firestore.ts
src/shared/services/storage.ts
src/shared/services/converters.ts
src/shared/hooks/useAuth.ts
src/features/auth/services/authService.ts
src/features/auth/types.ts
```

**Tasks:**
1. `firebase/config.ts`: Initialize Firebase app (client-side), export `auth`, `db`, `storage`
2. `firestore.ts`: Collection references with `withConverter` for type safety
3. `converters.ts`: Firestore data converters for all core types (UserProfile, Course, etc.)
4. `AuthProvider`: 
   - `onAuthStateChanged` listener
   - `getIdTokenResult()` to read custom claims
   - Expose `user`, `role`, `loading`, `signOut`, `refreshClaims`
5. `QueryProvider`: TanStack Query client with default options (cacheTime, staleTime, retry)
6. `ThemeProvider`: MUI `CssVarsProvider` with custom theme (light/dark, palette, typography)
7. Deploy security rules: `firebase deploy --only firestore:rules,storage:rules`

**Acceptance Criteria:**
- [ ] Firebase initializes without errors
- [ ] Auth state persists across refresh
- [ ] Custom claim `role` available in `useAuth()`
- [ ] Theme toggles light/dark (persisted in localStorage)
- [ ] React Query Devtools work in development

---

### 0.3 Routing & Layout Shell
**Files to Create:**
```
src/app/routes/index.tsx
src/app/routes/publicRoutes.tsx
src/app/routes/teacherRoutes.tsx
src/app/routes/studentRoutes.tsx
src/app/routes/guards.tsx
src/app/layout/AppShell.tsx
src/app/layout/TeacherSidebar.tsx
src/app/layout/StudentSidebar.tsx
src/app/layout/TopBar.tsx
src/app/layout/ClassroomHeader.tsx
src/app/layout/ClassroomTabs.tsx
src/app/App.tsx
src/shared/components/navigation/Breadcrumbs.tsx
src/shared/components/ui/PageLayout.tsx
```

**Tasks:**
1. Define route constants in `src/shared/constants/routes.ts`
2. Create `RouteGuard` components:
   - `RequireAuth` → redirects to `/login`
   - `RequireTeacher` → redirects to `/student/dashboard` if student
   - `RequireStudent` → redirects to `/teacher/dashboard` if teacher
3. `AppShell`: Responsive layout with:
   - Persistent drawer (desktop) / temporary drawer (mobile)
   - TopBar with user avatar, role badge, sign out
   - Main content area with `PageLayout` (max-width container)
4. `ClassroomHeader`: Shows classroom name, code, tabs (Stream/Classwork/People/Grades)
5. `ClassroomTabs`: Role-aware tab navigation
6. Teacher routes: `/teacher/*` with `RequireTeacher`
7. Student routes: `/student/*` with `RequireStudent`
8. Public routes: `/`, `/login`, `/signup`, `/join/:code`

**Acceptance Criteria:**
- [ ] Unauthenticated users redirected to `/login`
- [ ] Teachers see teacher sidebar + routes
- [ ] Students see student sidebar + routes
- [ ] Classroom header shows correct tabs per role
- [ ] Mobile drawer opens/closes correctly
- [ ] 404 page for unknown routes

---

### 0.4 Shared UI Components
**Files to Create:**
```
src/shared/components/ui/Button.tsx
src/shared/components/ui/Card.tsx
src/shared/components/ui/Input.tsx
src/shared/components/ui/Textarea.tsx
src/shared/components/ui/Select.tsx
src/shared/components/ui/Checkbox.tsx
src/shared/components/ui/RadioGroup.tsx
src/shared/components/ui/Chip.tsx
src/shared/components/ui/Avatar.tsx
src/shared/components/ui/Dialog.tsx
src/shared/components/ui/Menu.tsx
src/shared/components/ui/Table.tsx
src/shared/components/ui/Tabs.tsx
src/shared/components/ui/Alert.tsx
src/shared/components/ui/Skeleton.tsx
src/shared/components/ui/EmptyState.tsx
src/shared/components/ui/LoadingButton.tsx
src/shared/components/forms/FormField.tsx
src/shared/components/forms/FileUploader.tsx
src/shared/components/forms/RichTextEditor.tsx
src/shared/components/feedback/Toast.tsx
src/shared/components/feedback/ToastProvider.tsx
src/shared/hooks/useToast.ts
src/shared/hooks/useDebounce.ts
src/shared/hooks/useMediaQuery.ts
src/shared/utils/date.ts
src/shared/utils/validation.ts
src/shared/utils/formatting.ts
src/shared/utils/classNames.ts
src/shared/constants/index.ts
```

**Tasks:**
1. Wrap MUI components with consistent props, `sx` defaults, TypeScript interfaces
2. `FormField`: Integrates React Hook Form `Controller` with MUI input + label + error
3. `FileUploader`: Drag-drop + click, progress, validation (type/size), preview, returns `Attachment[]`
4. `RichTextEditor`: Simple toolbar (bold, italic, list, link) — use `slate` or MUI `TextareaAutosize` for MVP
5. `ToastProvider` + `useToast`: Global notification system (success, error, info, warning)
6. `Skeleton` variants: Card, List, Table, Avatar
7. `EmptyState`: Illustration + title + description + action button
8. Date formatting utilities: `formatRelative`, `formatDateTime`, `isOverdue`

**Acceptance Criteria:**
- [ ] All components render without TypeScript errors
- [ ] FileUploader validates 50MB max, allowed MIME types
- [ ] Toast appears on `toast.success/error/info/warning`
- [ ] Skeleton components match real component dimensions
- [ ] Dark mode works for all components

---

## Phase 1: Core Academic Structure (Teacher)

### 1.1 User Profile Management
**Files:**
```
src/features/profile/types.ts
src/features/profile/services/profileService.ts
src/features/profile/hooks/useProfile.ts
src/features/profile/hooks/useAvatarUpload.ts
src/features/profile/components/ProfileCard.tsx
src/features/profile/components/AvatarUpload.tsx
src/features/profile/ProfilePage.tsx
```

**Tasks:**
1. `profileService`: CRUD for `users/{uid}` (displayName, photoURL, role)
2. `useProfile(uid?)`: React Query hook for current user or specific user
3. `useAvatarUpload`: Upload to `users/{uid}/avatar`, update `photoURL` in profile
4. `ProfilePage`: Display name, email, role badge, avatar upload, account info
5. Teacher profile shows taught courses/sections; student shows enrolled

**Acceptance Criteria:**
- [ ] User can update display name
- [ ] Avatar uploads to Storage, URL saved to Firestore
- [ ] Role badge shows "Teacher" or "Student"
- [ ] Profile accessible at `/profile`

---

### 1.2 Courses CRUD
**Files:**
```
src/features/course/types.ts
src/features/course/services/courseService.ts
src/features/course/hooks/useCourses.ts
src/features/course/hooks/useCourse.ts
src/features/course/components/CourseForm.tsx
src/features/course/components/CourseCard.tsx
src/features/course/components/CourseList.tsx
src/features/course/CourseManagementPage.tsx
```

**Tasks:**
1. `courseService`: 
   - `createCourse(data)`: Creates `courses/{id}` + updates teacher's `taughtCourseIds`
   - `updateCourse(id, data)`, `deleteCourse(id)` (cascade check: no sections)
   - `getCoursesByTeacher(teacherId)`, `getCourse(id)`
3. `CourseForm`: Code (CSE220), Name, Description, Department, Credits — Zod validation
4. `CourseList`: Table with code, name, section count, actions (edit, delete, view sections)
5. `CourseManagementPage`: Teacher route `/teacher/courses` — list + FAB create

**Acceptance Criteria:**
- [ ] Teacher creates course with unique code
- [ ] Course list shows all teacher's courses
- [ ] Edit/delete works with confirmation
- [ ] Student cannot access `/teacher/courses`

---

### 1.3 Sections CRUD
**Files:**
```
src/features/course/components/SectionForm.tsx
src/features/course/components/SectionCard.tsx
src/features/course/components/SectionList.tsx
src/features/course/SectionManagementPage.tsx
src/features/course/hooks/useSections.ts
```

**Tasks:**
1. Extend `courseService` with section methods
2. `SectionForm`: Course selector (teacher's courses), Section Code (A/B/1), Name, Semester (free text), Year (auto from semester), Schedule (optional), Max Students
3. `SectionList`: Grouped by course, shows semester, teacher, student count
4. `SectionManagementPage`: `/teacher/courses/:courseId/sections` — scoped to course
5. On section create: validate teacher owns course

**Acceptance Criteria:**
- [ ] Teacher creates sections for their courses
- [ ] Semester free text (e.g., "Fall 2026")
- [ ] Sections linked to course
- [ ] Cannot create section for another teacher's course

---

### 1.4 Classroom CRUD + Join Code
**Files:**
```
src/features/classroom/types.ts
src/features/classroom/services/classroomService.ts
src/features/classroom/hooks/useClassrooms.ts
src/features/classroom/hooks/useClassroom.ts
src/features/classroom/hooks/useJoinCode.ts
src/features/classroom/components/ClassroomForm.tsx
src/features/classroom/components/ClassroomCard.tsx
src/features/classroom/components/ClassroomGrid.tsx
src/features/classroom/components/JoinCodeDialog.tsx
src/features/classroom/ClassroomManagementPage.tsx
src/features/classroom/ClassroomDetailPage.tsx
```

**Tasks:**
1. `classroomService`:
   - `createClassroom(sectionId)`: Generates 8-char join code, auto-generates name (`{courseCode}-{sectionCode} {semester}`), links section
   - `getClassroom(id)`, `getClassroomsByTeacher(teacherId)`
   - `regenerateJoinCode(classroomId)`, `toggleActive(classroomId)`
2. `ClassroomForm`: Section selector (teacher's sections without classroom), auto-fills name
3. `ClassroomGrid`: Dashboard cards with name, section, student count, join code (copy button)
4. `JoinCodeDialog`: Large code display, copy, regenerate, share link
5. `ClassroomManagementPage`: `/teacher/dashboard` — grid + create FAB
6. `ClassroomDetailPage`: `/teacher/classroom/:id` — header + tabs (Stream/Classwork/People/Grades)

**Acceptance Criteria:**
- [ ] Teacher creates classroom from section (1:1)
- [ ] Join code unique, 8-char alphanumeric
- [ ] Classroom name auto-generated correctly
- [ ] Dashboard shows all teacher's classrooms
- [ ] Clicking classroom navigates to detail with tabs

---

## Phase 2: Enrollment System

### 2.1 Student Join via Code
**Files:**
```
src/features/enrollment/types.ts
src/features/enrollment/services/enrollmentService.ts
src/features/enrollment/hooks/useEnrollmentActions.ts
src/features/enrollment/components/JoinClassroomDialog.tsx
src/features/enrollment/JoinClassroomPage.tsx
```

**Tasks:**
1. `enrollmentService.joinClassroom(code, studentId)`:
   - Transaction: find classroom by joinCode
   - Check student not already enrolled in same course (query `users/{uid}/enrollments`)
   - Write to `classrooms/{id}/enrollments/{studentId}` + `users/{uid}/enrollments/{classroomId}`
   - Update `users/{uid}.enrolledSectionIds` (arrayUnion)
2. `JoinClassroomPage` (`/join/:code`): Code input, validation, success → redirect to classroom
3. `JoinClassroomDialog`: Accessible from student dashboard FAB "Join Classroom"

**Acceptance Criteria:**
- [ ] Student enters valid code → enrolled, redirected to classroom
- [ ] Invalid code → error toast
- [ ] Already enrolled in same course → error "Already enrolled in Section X"
- [ ] Enrollment appears in classroom People tab and student dashboard

---

### 2.2 Student Leave Classroom
**Files:**
```
src/features/enrollment/components/LeaveClassroomDialog.tsx
src/features/enrollment/hooks/useLeaveClassroom.ts
```

**Tasks:**
1. `enrollmentService.leaveClassroom(classroomId, studentId)`:
   - Transaction: update both enrollment docs `status: 'dropped'`, `droppedAt`, `droppedBy: studentId`
   - Update `users/{uid}.enrolledSectionIds` (arrayRemove)
2. `LeaveClassroomDialog`: Confirmation, warns about lost access
3. Trigger from: Classroom header (student), Student dashboard card menu

**Acceptance Criteria:**
- [ ] Student leaves → enrollment status 'dropped' in both places
- [ ] Classroom disappears from student dashboard
- [ ] Student can re-join later (new enrollment doc)

---

### 2.3 Teacher Manage Enrollments (People Tab)
**Files:**
```
src/features/enrollment/components/EnrollmentManager.tsx
src/features/enrollment/components/StudentList.tsx
src/features/enrollment/components/RemoveStudentDialog.tsx
src/features/enrollment/components/ManualAddStudentDialog.tsx
src/features/enrollment/hooks/useClassroomEnrollments.ts
```

**Tasks:**
1. `enrollmentService.getClassroomEnrollments(classroomId)`: Real-time listener
2. `enrollmentService.removeStudent(classroomId, studentId, teacherId)`:
   - Transaction: update both enrollment docs `status: 'dropped'`, `droppedBy: teacherId`
   - Update student's `enrolledSectionIds` (arrayRemove)
3. `StudentList`: Table with name, email, joined date, status, actions (remove)
4. `ManualAddStudentDialog`: Email input → lookup user → enroll (bypass code)
5. `EnrollmentManager`: People tab content — student list + "Add Student" button

**Acceptance Criteria:**
- [ ] Teacher sees all enrolled students in real-time
- [ ] Teacher removes student → student loses access immediately
- [ ] Teacher manually adds student by email → student enrolled without code
- [ ] Removed student can re-join via code later

---

## Phase 3: Classroom Stream (Posts & Comments)

### 3.1 Stream Infrastructure
**Files:**
```
src/features/stream/types.ts
src/features/stream/services/postService.ts
src/features/stream/hooks/useStream.ts
src/features/stream/hooks/usePosts.ts
src/features/stream/components/StreamFeed.tsx
src/features/stream/components/PostCard.tsx
src/features/stream/components/CreatePostDialog.tsx
src/features/stream/StreamPage.tsx
```

**Tasks:**
1. `postService`:
   - `createPost(classroomId, data)`: Validates type + role (teacher: announcement/material; student: query)
   - `updatePost(postId, data)`, `deletePost(postId)`
   - `getPosts(classroomId)`: Real-time listener ordered by `createdAt desc`
2. `StreamFeed`: Virtualized list (react-window) of `PostCard` with real-time updates
3. `PostCard`: Polymorphic rendering based on `type`:
   - Announcement: 📢 badge, title, description, attachments, comments
   - Material: 📎 badge, title, description, file list (view/download), comments
   - Query: ❓ badge, title, description, author, comments, "Resolved" toggle (teacher)
4. `CreatePostDialog`: Type selector (role-aware), title, description, file uploader
5. `StreamPage`: `/teacher/classroom/:id/stream` and `/student/classroom/:id/stream`

**Acceptance Criteria:**
- [ ] Real-time: new posts appear without refresh
- [ ] Teacher creates announcements/materials; student creates queries
- [ ] Student cannot create announcement/material
- [ ] Teacher can delete student queries
- [ ] Attachments display with download links

---

### 3.2 Public Comments (Announcements, Materials, Queries)
**Files:**
```
src/features/comments/types.ts
src/features/comments/services/commentService.ts
src/features/comments/hooks/useComments.ts
src/features/comments/components/CommentThread.tsx
src/features/comments/components/CommentInput.tsx
src/features/comments/components/CommentItem.tsx
```

**Tasks:**
1. `commentService`:
   - `addComment(postId, classroomId, content)`
   - `updateComment(commentId, content)`, `deleteComment(commentId)`
   - `getComments(postId)`: Real-time listener
2. `CommentThread`: Expandable thread under post, shows all comments
3. `CommentInput`: Textarea + submit, enters to send, Shift+Enter for newline
4. `CommentItem`: Author avatar/name, timestamp, content, edit/delete (own), delete (teacher on queries)
5. Integrate into `PostCard` for all post types

**Acceptance Criteria:**
- [ ] Real-time comments appear instantly
- [ ] Users edit/delete own comments
- [ ] Teacher deletes any comment on queries
- [ ] Student cannot delete other's comments

---

## Phase 4: Assignments & Question Builder

### 4.1 Assignment CRUD
**Files:**
```
src/features/assignment/types.ts
src/features/assignment/services/assignmentService.ts
src/features/assignment/hooks/useAssignments.ts
src/features/assignment/hooks/useAssignment.ts
src/features/assignment/components/AssignmentForm.tsx
src/features/assignment/components/AssignmentCard.tsx
src/features/assignment/components/AssignmentList.tsx
src/features/assignment/AssignmentManagementPage.tsx
src/features/assignment/AssignmentDetailPage.tsx
```

**Tasks:**
1. `assignmentService`:
   - CRUD for `classrooms/{id}/assignments/{id}`
   - `publishAssignment(id)`, `closeAssignment(id)`
   - `getAssignments(classroomId)` with status filter
2. `AssignmentForm` (multi-step tabs):
   - **Basics**: Title, Description, Type (homework/project/quiz/exam), Due Date, Graded toggle
   - **Questions** (if quiz/exam): Dynamic question builder (see 4.2)
   - **Files**: Attachment uploader
   - **Settings**: Allow late, late penalty, max points (auto from questions)
3. `AssignmentList`: Table with title, type, due date, status, actions
4. `AssignmentDetailPage`: `/teacher/classroom/:cid/assignments/:aid` — view + edit + submissions tab

**Acceptance Criteria:**
- [ ] Teacher creates all 4 assignment types
- [ ] Due date optional; late submission toggle works
- [ ] Quiz/exam requires at least 1 question
- [ ] Max points auto-calculated from question marks
- [ ] Draft/Published/Closed status managed

---

### 4.2 Question Builder (MCQ + Written)
**Files:**
```
src/features/assignment/components/QuestionBuilder.tsx
src/features/assignment/components/QuestionForm.tsx
src/features/assignment/components/MCQQuestionForm.tsx
src/features/assignment/components/WrittenQuestionForm.tsx
src/features/assignment/hooks/useQuestions.ts
```

**Tasks:**
1. `QuestionBuilder`: Draggable list (react-beautiful-dnd or simple up/down) of questions
2. `QuestionForm` (base): Type selector, Marks, Order
3. `MCQQuestionForm`: Question text, Options (dynamic add/remove, min 2), Correct answer (radio), Marks
4. `WrittenQuestionForm`: Question text, Expected answer (optional), Marks
5. Validation: MCQ must have ≥2 options and correct answer selected
6. Real-time max points sum displayed in AssignmentForm

**Acceptance Criteria:**
- [ ] Teacher adds/removes/reorders questions
- [ ] MCQ: options, correct answer, marks
- [ ] Written: prompt, expected answer (ref), marks
- [ ] Total marks = sum of question marks
- [ ] Questions saved with assignment

---

## Phase 5: Student Submissions

### 5.1 Student Assignment View & Submit
**Files:**
```
src/features/submission/types.ts
src/features/submission/services/submissionService.ts
src/features/submission/hooks/useSubmission.ts
src/features/submission/hooks/useSubmissions.ts
src/features/submission/components/SubmissionForm.tsx
src/features/submission/components/SubmissionCard.tsx
src/features/submission/components/AttemptHistory.tsx
src/features/submission/StudentAssignmentPage.tsx
src/features/submission/StudentSubmissionPage.tsx
```

**Tasks:**
1. `submissionService`:
   - `createSubmission(assignmentId, data)`: Transaction with deadline check
   - `resubmit(submissionId, data)`: Increments attemptNumber, archives previous
   - `getStudentSubmission(assignmentId, studentId)`: Current attempt
   - `getSubmissionHistory(assignmentId, studentId)`: All attempts
2. `StudentAssignmentPage` (`/student/classroom/:cid/assignments/:aid/view`):
   - Shows assignment details, due date, status
   - If not submitted: `SubmissionForm` (text + files)
   - If submitted: `SubmissionCard` with status, attempt history link
3. `SubmissionForm`: Textarea, FileUploader, "Save Draft" / "Submit" buttons
4. `AttemptHistory`: List of attempts with timestamps, view previous
5. Deadline enforcement: UI disabled + backend rule

**Acceptance Criteria:**
- [ ] Student submits text + files before deadline
- [ ] After deadline: submit blocked (UI + backend)
- [ ] Resubmit creates new attempt, previous preserved
- [ ] Attempt history shows all submissions
- [ ] File uploads to `classrooms/{cid}/assignments/{aid}/submissions/{sid}/{attempt}/`

---

### 5.2 Teacher Submissions List
**Files:**
```
src/features/submission/components/TeacherSubmissionsList.tsx
src/features/submission/components/SubmissionFilterBar.tsx
src/features/submission/TeacherSubmissionsPage.tsx
```

**Tasks:**
1. `submissionService.getClassroomSubmissions(assignmentId)`: Real-time, all students
2. `TeacherSubmissionsPage` (`/teacher/classroom/:cid/assignments/:aid/submissions`):
   - Filter: All / Submitted / Graded / Not Submitted
   - Table: Student, Attempt, Submitted At, Status, Grade, Actions
   - "Grade" button → navigates to GradingPanel
3. `SubmissionFilterBar`: Chips for status, search by student name

**Acceptance Criteria:**
- [ ] Real-time updates as students submit
- [ ] Filters work correctly
- [ ] "Not Submitted" shows enrolled students without submission
- [ ] Click grade → opens grading panel

---

## Phase 6: Grading & Grade Release

### 6.1 Grading Panel (Question-Level)
**Files:**
```
src/features/grading/types.ts
src/features/grading/services/gradingService.ts
src/features/grading/hooks/useGrading.ts
src/features/grading/components/GradingPanel.tsx
src/features/grading/components/QuestionGrader.tsx
src/features/grading/components/MCQGrader.tsx
src/features/grading/components/WrittenGrader.tsx
src/features/grading/components/GradeHistoryModal.tsx
src/features/grading/components/ReleaseGradesDialog.tsx
src/features/grading/TeacherGradingPage.tsx
```

**Tasks:**
1. `gradingService`:
   - `gradeSubmission(submissionId, questionGrades, feedback)`: Transaction
     - Calculates total, updates submission
     - Appends to `gradeHistory` (marks previous `isCurrent: false`)
     - Writes to `gradeHistory` subcollection
   - `toggleRelease(submissionId, isReleased)`: Updates `isReleased` flag
   - `getGradeHistory(submissionId)`: From subcollection
2. `GradingPanel` (drawer or full page): `/teacher/classroom/:cid/assignments/:aid/submissions/:sid`
   - Left: Submission content (text, files viewer)
   - Right: Question-by-question grading
3. `QuestionGrader`:
   - MCQ: Shows student answer, correct answer, auto-check (✓/✗), override marks
   - Written: Shows student answer, expected answer, marks input, feedback textarea
   - Running total displayed
4. `GradeHistoryModal`: Timeline of grade changes with grader, timestamp, diff
5. `ReleaseGradesDialog`: Single submission or bulk release (checkbox select)

**Acceptance Criteria:**
- [ ] Teacher grades each question, total auto-sums
- [ ] MCQ auto-check works (compares student option index)
- [ ] Grade history records every change with grader + timestamp
- [ ] Grades NOT visible to student until `isReleased = true`
- [ ] Teacher can release individual or bulk

---

### 6.2 Student Grade View
**Files:**
```
src/features/grading/components/StudentGradeCard.tsx
src/features/grading/components/StudentGradeDetail.tsx
src/features/grading/StudentGradesPage.tsx
```

**Tasks:**
1. `StudentGradesPage` (`/student/classroom/:cid/grades`):
   - List of assignments with released grades
   - Shows: Assignment, Due Date, Grade (X/Y), Percentage, Status
2. `StudentGradeDetail` (click assignment): Question-level breakdown, feedback, instructor comments
3. Security rule ensures only released grades readable

**Acceptance Criteria:**
- [ ] Student sees only released grades
- [ ] Grade breakdown shows per-question marks
- [ ] Feedback and private comments accessible
- [ ] Unreleased assignments show "Grade not released"

---

## Phase 7: Private Comments (Submission-Level)

### 7.1 Private Comment Thread
**Files:**
```
src/features/comments/components/PrivateCommentThread.tsx
src/features/comments/hooks/usePrivateComments.ts
src/features/comments/services/privateCommentService.ts
```

**Tasks:**
1. `privateCommentService`:
   - `addComment(submissionId, classroomId, assignmentId, content)`
   - `getComments(submissionId)`: Real-time listener
2. `PrivateCommentThread`: Integrated into `GradingPanel` (teacher) and `StudentSubmissionPage` (student)
   - Real-time messages
   - Author avatar, name, role badge, timestamp
   - Text input + send
3. Security rules: Only submission student + assignment instructor can read/write

**Acceptance Criteria:**
- [ ] Teacher and student see same thread in real-time
- [ ] Other students cannot access (403 in rules)
- [ ] Works for all assignment types

---

## Phase 8: Polish & Dashboards

### 8.1 Teacher Dashboard Enhancements
**Files:**
```
src/features/classroom/components/TeacherDashboardStats.tsx
src/features/classroom/components/QuickActions.tsx
src/app/layout/TeacherDashboardPage.tsx
```

**Tasks:**
1. Stats cards: Total Classrooms, Total Students, Pending Submissions, Upcoming Deadlines
2. Quick Actions: Create Classroom, Create Assignment, View All Submissions
3. Classroom cards show: Student count, active assignments, pending grading count

---

### 8.2 Student Dashboard Enhancements
**Files:**
```
src/features/classroom/components/StudentDashboardStats.tsx
src/features/classroom/components/UpcomingAssignments.tsx
src/app/layout/StudentDashboardPage.tsx
```

**Tasks:**
1. Stats: Enrolled Classrooms, Upcoming Deadlines (3), Recent Grades
2. UpcomingAssignments: List of next 5 assignments across classrooms with due dates
3. Recent Grades: Last 3 released grades with links

---

### 8.3 Classroom Header & Navigation Polish
**Files:**
```
src/app/layout/ClassroomHeader.tsx
src/app/layout/ClassroomTabs.tsx
src/shared/components/ui/Breadcrumb.tsx
```

**Tasks:**
1. Classroom header: Name, section, join code (teacher), leave button (student)
2. Tabs: Stream, Classwork, People, Grades (role-aware)
3. Breadcrumbs: Dashboard > Classroom > Assignment > Grading

---

## Phase 9: Testing Preparation & Bug Fixes

### 9.1 Error Boundaries & Loading States
**Files:**
```
src/shared/components/feedback/ErrorBoundary.tsx
src/shared/components/feedback/GlobalErrorHandler.tsx
```

**Tasks:**
1. Wrap each route in `ErrorBoundary` with fallback UI
2. Global error handler for unhandled promise rejections
3. Ensure all async hooks have `isLoading`, `isError` states handled

---

### 9.2 Responsive Design Audit
**Tasks:**
- Test all pages at 375px, 768px, 1024px, 1440px
- Fix drawer behavior, table responsiveness (horizontal scroll or card layout)
- Verify touch targets ≥48px
- Check text readability (contrast, size)

---

### 9.3 Performance Optimization
**Tasks:**
- React Query: Set appropriate `staleTime` (30s for lists, 5m for static)
- Virtualize long lists (StreamFeed, StudentList, SubmissionsList)
- Memoize expensive components (`React.memo`, `useMemo`, `useCallback`)
- Firestore: Use `limit()` + pagination for large collections
- Bundle analysis: `npm run build && npx vite-bundle-analyzer`

---

## Phase 10: Security Audit & Production Deploy

### 10.1 Security Rules Verification
**Tasks:**
- Test each rule with Firebase Rules Playground
- Verify: Enrollment constraint, deadline enforcement, private comments, grade release
- Attempt bypass: Direct Firestore writes from console (should fail)
- Verify Storage rules match Firestore permissions

### 10.2 Production Build & Deploy
**Tasks:**
- `npm run build` → verify `dist/` size
- `firebase deploy --only hosting,firestore:rules,storage:rules`
- Configure custom domain (optional)
- Enable Firebase App Check (reCAPTCHA v3)
- Set up Firestore backup schedule

---

## Dependency Graph (Critical Path)

```
Phase 0 (Foundation)
    │
    ├── 0.1 Project Init
    ├── 0.2 Firebase + Auth + Query + Theme
    ├── 0.3 Routing + Layout
    └── 0.4 Shared UI
            │
            ▼
Phase 1 (Academic Structure)
    ├── 1.1 Profile
    ├── 1.2 Courses
    ├── 1.3 Sections
    └── 1.4 Classrooms + Join Code
            │
            ▼
Phase 2 (Enrollment)
    ├── 2.1 Student Join
    ├── 2.2 Student Leave
    └── 2.3 Teacher Manage
            │
            ▼
Phase 3 (Stream)
    ├── 3.1 Posts (Ann/Mat/Query)
    └── 3.2 Public Comments
            │
            ▼
Phase 4 (Assignments)
    ├── 4.1 Assignment CRUD
    └── 4.2 Question Builder
            │
            ▼
Phase 5 (Submissions)
    ├── 5.1 Student Submit
    └── 5.2 Teacher List
            │
            ▼
Phase 6 (Grading)
    ├── 6.1 Grading Panel
    └── 6.2 Student Grade View
            │
            ▼
Phase 7 (Private Comments)
            │
            ▼
Phase 8 (Dashboards + Polish)
            │
            ▼
Phase 9 (Testing Prep)
            │
            ▼
Phase 10 (Security + Deploy)
```

---

## File Naming Conventions
- Components: `PascalCase.tsx` (e.g., `AssignmentForm.tsx`)
- Hooks: `useCamelCase.ts` (e.g., `useAssignments.ts`)
- Services: `camelCaseService.ts` (e.g., `assignmentService.ts`)
- Types: `types.ts` per feature
- Utils: `camelCase.ts` (e.g., `dateUtils.ts`)
- Constants: `SCREAMING_SNAKE_CASE` in `constants.ts`

---

## Code Quality Standards
1. **TypeScript**: Strict mode, no `any` (use `unknown` or proper types)
2. **React**: Functional components + hooks; no class components
3. **Forms**: React Hook Form + Zod for all user inputs
4. **State**: TanStack Query for server state; local `useState` for UI
5. **Firestore**: Always use converters; transactions for multi-doc writes
6. **Security**: Never trust frontend; rules are source of truth
7. **Error Handling**: Try/catch in services; toast user-facing errors
8. **Accessibility**: Semantic HTML, ARIA labels, keyboard navigation, focus management
9. **Testing**: Write components testable (pure logic extracted to hooks/utils)

---

## Definition of Done per Module
- [ ] All TypeScript compiles without errors (`npm run build`)
- [ ] ESLint passes (`npm run lint`)
- [ ] Component renders in Storybook (if configured) or manual test
- [ ] Feature works end-to-end (happy path + error cases)
- [ ] Security rules tested for the feature
- [ ] Responsive at all breakpoints
- [ ] Loading, empty, error states implemented
- [ ] Code reviewed (self-review against this spec)

---

*Workplan Version: 1.0*  
*Status: Ready for Developer Assignment*