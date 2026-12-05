# University Project Management System — Tester Workplan

## Overview
This workplan defines comprehensive testing for the University Project Management System. Testing occurs **after** Developer completes each phase handoff. Tests are organized by feature area with specific test cases, expected behavior, and acceptance criteria.

**Testing Principles:**
- Test backend enforcement (security rules), not just frontend UI
- Verify role-based access control at Firestore/Storage level
- Test edge cases: race conditions, boundary values, error states
- Regression test after each defect fix
- Document all defects with steps, severity, evidence

---

## Test Environment Setup

### Prerequisites
- [ ] Developer has deployed to Firebase Preview Channel (e.g., `https://project--pr-123.web.app`)
- [ ] Test accounts created:
  - Teacher: `teacher@test.edu` / `TestPass123!`
  - Student 1: `student1@test.edu` / `TestPass123!`
  - Student 2: `student2@test.edu` / `TestPass123!`
  - Student 3: `student3@test.edu` / `TestPass123!`
- [ ] Firebase Emulator Suite running locally for security rule unit tests
- [ ] Browser: Chrome latest + Firefox latest (desktop + mobile responsive mode)
- [ ] Test data: Courses, sections, classrooms pre-created by teacher

### Test Data Requirements
| Entity | Count | Details |
|--------|-------|---------|
| Courses | 3 | CSE220, CSE340, MAT101 |
| Sections per Course | 2-3 | A, B, C with different semesters |
| Classrooms | 6 | One per section |
| Students per Classroom | 3-5 | Mix of enrolled/not enrolled |
| Assignments per Classroom | 4 | 1 each: homework, project, quiz, exam |
| Submissions | Varied | Some graded, some pending, some late |

---

## Phase 1: Authentication & Authorization Testing

### 1.1 Authentication Flows
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-AUTH-01** | Signup as Teacher → select role "Teacher" | Account created, custom claim `role: "teacher"` set, redirected to `/teacher/dashboard` | Critical |
| **TC-AUTH-02** | Signup as Student → select role "Student" | Account created, custom claim `role: "student"` set, redirected to `/student/dashboard` | Critical |
| **TC-AUTH-03** | Login with valid credentials | Token obtained, role claim present, redirected to role dashboard | Critical |
| **TC-AUTH-04** | Login with invalid password | Error toast "Invalid credentials", no navigation | High |
| **TC-AUTH-05** | Password reset flow | Reset email sent, new password works | Medium |
| **TC-AUTH-06** | Sign out → refresh page | Redirected to `/login`, no access to protected routes | Critical |
| **TC-AUTH-07** | Access `/teacher/dashboard` as student | Redirected to `/student/dashboard` (or 403) | Critical |
| **TC-AUTH-08** | Access `/student/dashboard` as teacher | Redirected to `/teacher/dashboard` (or 403) | Critical |
| **TC-AUTH-09** | Direct Firestore write: set `role: "teacher"` on student doc | Security rule denies, permission-denied error | Critical |
| **TC-AUTH-10** | Token refresh after role change (admin updates claim) | New claims reflected after reload/token refresh | Medium |

### 1.2 Role-Based Route Guards
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-RBAC-01** | Teacher navigates to `/teacher/classroom/:id` | Access granted, classroom loads | Critical |
| **TC-RBAC-02** | Student navigates to `/teacher/classroom/:id` | Redirected/blocked, no classroom data fetched | Critical |
| **TC-RBAC-03** | Student navigates to `/student/classroom/:id` (enrolled) | Access granted | Critical |
| **TC-RBAC-04** | Student navigates to `/student/classroom/:id` (not enrolled) | Redirected/blocked, no data | Critical |
| **TC-RBAC-05** | Teacher accesses `/student/classroom/:id` | Redirected to teacher equivalent | High |

---

## Phase 2: Academic Structure Testing

### 2.1 Course Management (Teacher)
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-COURSE-01** | Teacher creates course: Code "CSE220", Name "Data Structures" | Course created, appears in list, `createdBy = teacher UID` | Critical |
| **TC-COURSE-02** | Teacher creates duplicate course code | Error "Course code already exists" | High |
| **TC-COURSE-03** | Teacher edits course name/description | Updates saved, reflected in list | High |
| **TC-COURSE-04** | Teacher deletes course with no sections | Course removed | Medium |
| **TC-COURSE-05** | Teacher deletes course with sections | Error "Cannot delete: sections exist" | High |
| **TC-COURSE-06** | Student attempts to create course (direct API) | Security rule denies | Critical |
| **TC-COURSE-07** | Student reads courses they're enrolled in | Success (via section enrollment) | High |

### 2.2 Section Management (Teacher)
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-SECT-01** | Teacher creates section for own course: Code "A", Semester "Fall 2026" | Section created, linked to course | Critical |
| **TC-SECT-02** | Teacher creates section for another teacher's course | Error/blocked (security rule) | Critical |
| **TC-SECT-03** | Section semester free text accepted | "Fall 2026", "Spring 2027", "Summer 2026" all valid | Medium |
| **TC-SECT-04** | Section schedule (optional) saved correctly | Days, times, location stored | Low |

### 2.3 Classroom Management (Teacher)
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-CLASS-01** | Teacher creates classroom from section | Classroom created, name auto-generated: "CSE220-A Fall 2026" | Critical |
| **TC-CLASS-02** | Join code generated: 8-char alphanumeric, unique | Code works for student join | Critical |
| **TC-CLASS-03** | Teacher regenerates join code | New code generated, old invalidated | High |
| **TC-CLASS-04** | Teacher toggles classroom active/inactive | Inactive: students cannot join, hidden from dashboards | High |
| **TC-CLASS-05** | Create second classroom for same section | Error "Section already has a classroom" | Critical |
| **TC-CLASS-06** | Classroom name format verified | "{CourseCode}-{SectionCode} {Semester}" | Medium |

---

## Phase 3: Enrollment Testing

### 3.1 Student Join via Code
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-ENR-01** | Student enters valid join code | Enrolled, redirected to classroom stream | Critical |
| **TC-ENR-02** | Student enters invalid/expired code | Error "Invalid classroom code" | Critical |
| **TC-ENR-03** | Student enters code for inactive classroom | Error "Classroom not accepting enrollments" | High |
| **TC-ENR-04** | Student already enrolled in Section A of CSE220, tries to join Section B | Error "Already enrolled in Section A of CSE220" | Critical |
| **TC-ENR-05** | Student enrolled in CSE220-A, leaves, then joins CSE220-B | Success (no active enrollment in CSE220) | Critical |
| **TC-ENR-06** | Race condition: Two tabs join same classroom simultaneously | Only one enrollment created (transaction) | High |
| **TC-ENR-07** | Direct Firestore write: create enrollment without classroom join code | Security rule denies (must be enrolled student) | Critical |
| **TC-ENR-08** | Enrollment docs created in BOTH `classrooms/{id}/enrollments` AND `users/{uid}/enrollments` | Both docs exist with mirrored data | Critical |

### 3.2 Student Leave Classroom
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-ENR-09** | Student clicks "Leave Classroom" → confirms | Enrollment status = 'dropped' in both places, classroom removed from dashboard | Critical |
| **TC-ENR-10** | Student leaves, then re-joins same classroom via code | New enrollment doc created (or status = 'active') | High |
| **TC-ENR-11** | Student leaves classroom with submitted assignments | Submissions retained, grades accessible if released | Medium |

### 3.3 Teacher Manage Enrollments
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-ENR-12** | Teacher removes student from People tab | Student enrollment 'dropped', `droppedBy = teacher UID`, student loses access immediately | Critical |
| **TC-ENR-13** | Teacher manually adds student by email | Student enrolled without code, appears in list | High |
| **TC-ENR-14** | Teacher tries to add student already in another section of same course | Error "Student already enrolled in Section X" | Critical |
| **TC-ENR-15** | Teacher removes student who has graded submissions | Submissions retained, grades still accessible to teacher | Medium |

---

## Phase 4: Classroom Stream Testing

### 4.1 Post Creation (Role-Based)
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-STR-01** | Teacher creates Announcement | Post type='announcement', authorRole='teacher', visible to all | Critical |
| **TC-STR-02** | Teacher creates Material with file upload | Post type='material', attachments array populated, files in Storage | Critical |
| **TC-STR-03** | Teacher creates Material without files | Error "At least one file required for materials" | High |
| **TC-STR-04** | Student creates Query | Post type='query', authorRole='student', visible to all | Critical |
| **TC-STR-05** | Student attempts to create Announcement (direct API) | Security rule denies | Critical |
| **TC-STR-06** | Student attempts to create Material (direct API) | Security rule denies | Critical |
| **TC-STR-07** | Post real-time appearance | New post appears in stream without refresh (<2s) | High |

### 4.2 Public Comments
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-STR-08** | Teacher comments on Announcement | Comment appears, author=teacher, real-time | High |
| **TC-STR-09** | Student comments on Announcement | Comment appears, author=student, real-time | High |
| **TC-STR-10** | Student comments on Material | Comment appears | High |
| **TC-STR-11** | Teacher comments on Student Query | Comment appears | High |
| **TC-STR-12** | User edits own comment | Updated content, `updatedAt` timestamp | Medium |
| **TC-STR-13** | User deletes own comment | Comment removed | Medium |
| **TC-STR-14** | Teacher deletes student's comment on Query | Comment removed | High |
| **TC-STR-15** | Student attempts to delete another's comment | Security rule denies | Critical |
| **TC-STR-16** | Comment on Announcement visible to all classroom members | Both teacher and enrolled students see it | Critical |

### 4.3 Student Queries
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-STR-17** | Student creates Query | Appears in stream with ❓ badge | Critical |
| **TC-STR-18** | Teacher marks Query as resolved | `isResolved = true`, visual indicator | Medium |
| **TC-STR-19** | Teacher deletes Query | Query removed from stream | High |
| **TC-STR-20** | Student attempts to delete Query | Security rule denies (only author or teacher) | Critical |

---

## Phase 5: Assignments & Questions Testing

### 5.1 Assignment CRUD
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-ASG-01** | Teacher creates Homework assignment | Type='homework', due date optional, isGraded toggle | Critical |
| **TC-ASG-02** | Teacher creates Project assignment | Type='project', due date optional, isGraded toggle | Critical |
| **TC-ASG-03** | Teacher creates Quiz assignment with questions | Type='quiz', isGraded=true (forced), questions required | Critical |
| **TC-ASG-04** | Teacher creates Exam assignment with questions | Type='exam', isGraded=true (forced), questions required | Critical |
| **TC-ASG-05** | Quiz/Exam without questions → save | Error "At least one question required" | Critical |
| **TC-ASG-06** | MCQ question: options + correct answer + marks | Saved, marks contribute to total | Critical |
| **TC-ASG-07** | Written question: prompt + expected answer + marks | Saved, marks contribute to total | Critical |
| **TC-ASG-08** | Max points auto-calculated from question marks | Sum of all question marks = maxPoints | Critical |
| **TC-ASG-09** | Due date set → assignment shows deadline | Due date displayed, countdown in UI | High |
| **TC-ASG-10** | Allow late submission toggle | When enabled, late submissions accepted (with penalty) | High |
| **TC-ASG-11** | Teacher publishes draft assignment | Status='published', visible to students | Critical |
| **TC-ASG-12** | Teacher closes assignment | Status='closed', no new submissions | High |
| **TC-ASG-13** | Student views published assignment | Sees title, description, due date, questions (quiz/exam) | Critical |
| **TC-ASG-14** | Student views draft assignment | Not visible (security rule) | Critical |

### 5.2 Question Builder
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-ASG-15** | Add MCQ question → add 4 options → select correct → set marks | Question saved, order=1 | High |
| **TC-ASG-16** | Add Written question → set marks | Question saved, order=2 | High |
| **TC-ASG-17** | Reorder questions (drag/drop or up/down) | Order updated, maxPoints recalculated | Medium |
| **TC-ASG-17** | Delete question | Removed, maxPoints recalculated | Medium |
| **TC-ASG-18** | MCQ without correct answer selected → save | Error "Select correct answer" | High |

---

## Phase 6: Assignment Submission Testing

### 6.1 Submission Creation
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-SUB-01** | Student submits Homework before deadline | Submission created, status='submitted', attemptNumber=1 | Critical |
| **TC-SUB-02** | Student submits Project with files | Files uploaded to Storage, attachments in submission | Critical |
| **TC-SUB-03** | Student submits Quiz (answers recorded) | Text content saved (or structured answers if implemented) | Critical |
| **TC-SUB-04** | Student submits Exam | Same as quiz | Critical |
| **TC-SUB-05** | Submission real-time: Teacher sees new submission instantly | Appears in submissions list without refresh | High |

### 6.2 Deadline Enforcement (Critical — Backend)
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-SUB-06** | Assignment due: 2026-12-01 23:59, submit at 2026-12-01 23:58 | Success | Critical |
| **TC-SUB-07** | Submit at 2026-12-02 00:01 (1 min late), no late allowed | **Blocked by security rule** — permission-denied | Critical |
| **TC-SUB-08** | Submit at 2026-12-02 00:01, late allowed, penalty 10% | Success, status='submitted', late flag noted | Critical |
| **TC-SUB-09** | No deadline set → submit anytime | Success | High |
| **TC-SUB-10** | Teacher extends deadline → student submits after original but before new | Success (rule checks current dueDate) | Critical |
| **TC-SUB-11** | Teacher removes deadline → student submits | Success | High |
| **TC-SUB-12** | Direct Firestore write: create submission after deadline | Security rule denies (checks `request.time < dueDate`) | Critical |

### 6.3 Resubmissions
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-SUB-13** | Student submits, then resubmits before deadline | New submission: attemptNumber=2, previousSubmissionIds=[id1] | Critical |
| **TC-SUB-14** | Student resubmits 3 times | Attempts 1, 2, 3 all preserved in history | High |
| **TC-SUB-15** | Resubmit after deadline (no late allowed) | Blocked | Critical |
| **TC-SUB-16** | Resubmit after deadline (late allowed) | Success, attemptNumber++ | High |
| **TC-SUB-17** | Teacher grades attempt 1, student resubmits | Previous grade retained in history, new attempt ungraded | High |

### 6.4 Submission Status Tracking
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-SUB-18** | Draft saved (not submitted) | Status='draft', not visible to teacher | Medium |
| **TC-SUB-19** | Submitted → status='submitted' | Teacher sees in list | Critical |
| **TC-SUB-20** | Graded → status='graded' | Student sees grade if released | Critical |
| **TC-SUB-21** | Returned → status='returned' | Student notified | Medium |

---

## Phase 7: Grading & Grade Release Testing

### 7.1 Question-Level Grading
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-GRD-01** | Teacher opens Grading Panel for Quiz submission | Sees each question, student answer, correct answer (MCQ) | Critical |
| **TC-GRD-02** | MCQ: Student selected correct option → auto-check ✓ | Marks awarded = question marks, green indicator | Critical |
| **TC-GRD-03** | MCQ: Student selected wrong option → auto-check ✗ | Marks awarded = 0, red indicator, teacher can override | Critical |
| **TC-GRD-04** | Written question: Teacher enters marks + feedback | Marks saved, feedback saved | Critical |
| **TC-GRD-05** | Total grade auto-summed from question marks | Running total displayed, matches sum | Critical |
| **TC-GRD-06** | Teacher saves grade | Submission status='graded', grade/feedback saved, gradeHistory appended | Critical |
| **TC-GRD-07** | Grade history: Previous grades viewable | Modal shows timeline with grader, timestamp, changes | High |

### 7.2 Grade Release Control
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-GRD-08** | Grade saved, `isReleased=false` (default) | Student sees "Grade not released" | Critical |
| **TC-GRD-09** | Teacher clicks "Release" → `isReleased=true` | Student sees grade immediately (real-time) | Critical |
| **TC-GRD-10** | Teacher unreleases grade → `isReleased=false` | Student sees "Grade not released" again | High |
| **TC-GRD-11** | Bulk release: Select multiple submissions → Release | All selected `isReleased=true` | Medium |
| **TC-GRD-12** | Security rule: Student reads own submission with `isReleased=false` | **Denied** — only instructor can read unreleased | Critical |
| **TC-GRD-13** | Security rule: Student reads own submission with `isReleased=true` | **Allowed** | Critical |

### 7.3 Grade Modification (Audit Trail)
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-GRD-14** | Teacher modifies grade (changes marks on question) | New gradeHistory entry, `isCurrent=true`, previous `isCurrent=false` | Critical |
| **TC-GRD-15** | Grade history shows all modifications | Timeline with old/new values, grader, timestamp | High |
| **TC-GRD-16** | Direct Firestore write: modify grade without history entry | Security rule denies (gradeHistory append-only) | Critical |

---

## Phase 8: Private Comments Testing

### 8.1 Submission-Level Private Comments
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-PVT-01** | Student adds private comment on submission | Visible to student and teacher only | Critical |
| **TC-PVT-02** | Teacher replies in private comment thread | Visible to both, real-time | Critical |
| **TC-PVT-03** | Another student attempts to read private comments (direct API) | **Security rule denies** — permission-denied | Critical |
| **TC-PVT-04** | Private comments NOT visible in public stream | Only in grading panel / submission detail | Critical |
| **TC-PVT-05** | Real-time sync: Teacher types → student sees instantly | <2s latency | High |
| **TC-PVT-06** | Private comments persist after grade release | Still accessible | Medium |

---

## Phase 9: File Upload & Storage Testing

### 9.1 Upload Validation
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-FILE-01** | Upload PDF (5MB) → Material | Success, file in Storage, attachment in post | Critical |
| **TC-FILE-02** | Upload image (2MB) → Assignment attachment | Success | Critical |
| **TC-FILE-03** | Upload .exe file → Error "File type not allowed" | Blocked client-side + storage rule | Critical |
| **TC-FILE-04** | Upload 60MB file → Error "File too large (max 50MB)" | Blocked client-side | Critical |
| **TC-FILE-05** | Upload during submission → files in `submissions/{studentId}/{attempt}/` | Correct storage path | Critical |

### 9.2 Storage Permissions
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-FILE-06** | Student downloads own submission file | Success (signed URL) | Critical |
| **TC-FILE-07** | Teacher downloads student submission file | Success | Critical |
| **TC-FILE-08** | Student A attempts to download Student B's submission file | **Storage rule denies** | Critical |
| **TC-FILE-09** | Student downloads Material file | Success (enrolled) | Critical |
| **TC-FILE-10** | Non-enrolled user attempts Material download | **Storage rule denies** | Critical |
| **TC-FILE-11** | Teacher uploads to assignment instructor folder | Success | Critical |

---

## Phase 10: UI/UX & Responsive Testing

### 10.1 Dashboard & Navigation
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-UI-01** | Teacher dashboard: Classroom cards display correctly | Name, section, student count, join code (copy) | High |
| **TC-UI-02** | Student dashboard: Enrolled classrooms only | No unenrolled classrooms | High |
| **TC-UI-03** | Mobile (<600px): Drawer opens from hamburger | Slide-in drawer, backdrop click closes | High |
| **TC-UI-04** | Tablet (600-960px): Temporary drawer | Opens on hamburger, closes on link click | Medium |
| **TC-UI-05** | Desktop (>960px): Persistent drawer | Always visible, no hamburger | Medium |
| **TC-UI-06** | Classroom tabs: Stream/Classwork/People/Grades | Role-aware (student no People/Grades tabs? — check spec) | High |
| **TC-UI-07** | Breadcrumbs: Dashboard > Classroom > Assignment > Grading | Clickable, correct hierarchy | Medium |

### 10.2 Form Validation & Error States
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-UI-08** | Required field empty → submit | Inline error message, field highlighted | High |
| **TC-UI-09** | Invalid email format → submit | Error "Invalid email" | Medium |
| **TC-UI-10** | Network error during submit | Toast "Something went wrong. Try again." | High |
| **TC-UI-11** | Permission denied (security rule) | Toast "Access denied" (not raw error) | Critical |
| **TC-UI-12** | Loading skeletons during data fetch | Skeleton matches content layout | Medium |
| **TC-UI-13** | Empty state: No classrooms, no assignments | Illustration + helpful message + action button | Medium |

### 10.3 Dark Mode
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-UI-14** | Toggle dark mode → all pages update | Colors invert correctly, no hardcoded light colors | Medium |
| **TC-UI-15** | Dark mode persists after refresh | localStorage respected | Low |

---

## Phase 11: Security Rules Unit Testing (Firebase Emulator)

### 11.1 Firestore Rules Test Suite
Run via `firebase emulators:exec --only firestore "npm test"` with `@firebase/rules-unit-testing`

| Test Case | Description | Expected |
|-----------|-------------|----------|
| **TC-SEC-01** | Student cannot create course | Deny |
| **TC-SEC-02** | Teacher cannot edit another teacher's course | Deny |
| **TC-SEC-03** | Student cannot enroll in two sections of same course | Deny (enrollment create) |
| **TC-SEC-04** | Student can leave own enrollment | Allow |
| **TC-SEC-05** | Teacher can remove any student | Allow |
| **TC-SEC-06** | Submission create before deadline | Allow |
| **TC-SEC-07** | Submission create after deadline (no late) | Deny |
| **TC-SEC-08** | Submission create after deadline (late allowed) | Allow |
| **TC-SEC-09** | Student reads own submission (unreleased) | Deny |
| **TC-SEC-10** | Student reads own submission (released) | Allow |
| **TC-SEC-11** | Teacher reads any submission | Allow |
| **TC-SEC-12** | Private comment read by non-participant | Deny |
| **TC-SEC-13** | Private comment read by participant | Allow |
| **TC-SEC-14** | GradeHistory create by teacher | Allow |
| **TC-SEC-15** | GradeHistory update/delete | Deny |
| **TC-SEC-16** | Enrollment create by non-student | Deny |
| **TC-SEC-17** | Post create: Student creates announcement | Deny |
| **TC-SEC-18** | Post create: Teacher creates query | Deny (teacher only announcement/material) |

### 11.2 Storage Rules Test Suite
| Test Case | Description | Expected |
|-----------|-------------|----------|
| **TC-SEC-19** | Student uploads to own submission folder | Allow |
| **TC-SEC-20** | Student uploads to another's submission folder | Deny |
| **TC-SEC-21** | Teacher downloads student submission | Allow |
| **TC-SEC-22** | Non-enrolled downloads classroom material | Deny |

---

## Phase 12: Regression & Edge Cases

### 12.1 Data Integrity
| Test Case | Steps | Expected Result | Priority |
|-----------|-------|-----------------|----------|
| **TC-REG-01** | Delete classroom with assignments/submissions | Cascade? Block? — Verify behavior (should block or cascade) | High |
| **TC-REG-02** | Teacher deleted → classrooms reassigned? | Verify ownership transfer or archival | Medium |
| **TC-REG-03** | Concurrent grade edits on same submission | Last write wins with history preserved | High |
| **TC-REG-04** | Offline → online sync | Mutations replay, no data loss | Medium |

### 12.2 Browser Compatibility
| Test Case | Browser | Priority |
|-----------|---------|----------|
| **TC-BRO-01** | Chrome (latest) | Critical |
| **TC-BRO-02** | Firefox (latest) | High |
| **TC-BRO-03** | Safari (latest) | Medium |
| **TC-BRO-04** | Edge (latest) | Medium |
| **TC-BRO-05** | Mobile Chrome (Android) | High |
| **TC-BRO-06** | Mobile Safari (iOS) | Medium |

---

## Defect Reporting Template

| Field | Description |
|-------|-------------|
| **ID** | Auto-generated (e.g., DEF-001) |
| **Title** | One-line summary |
| **Severity** | Critical / High / Medium / Low |
| **Component** | Auth, Enrollment, Stream, Assignment, Grading, Comments, Files, UI, Security |
| **Phase** | Phase number where found |
| **Steps to Reproduce** | Numbered list |
| **Expected Behavior** | What should happen |
| **Actual Behavior** | What happened |
| **Evidence** | Screenshots, console logs, network tab, Firestore/Storage rules test output |
| **Environment** | Browser, OS, Preview Channel URL |
| **Assigned To** | Developer |
| **Status** | Open / In Progress / Fixed / Verified / Closed |

---

## Test Execution Workflow

1. **Developer Handoff**: Developer marks phase complete in `implementation_status.md`
2. **Tester Setup**: Pull preview URL, create test accounts, seed data
3. **Execute Phase Tests**: Run all test cases for the phase
4. **Log Defects**: File in tracking sheet with template
5. **Developer Fix**: Developer addresses Critical/High first
6. **Regression Retest**: Re-run failed cases + related tests
7. **Phase Sign-off**: All Critical/High resolved, Medium documented for later
8. **Next Phase**: Proceed to next phase testing

---

## Sign-Off Criteria per Phase

| Phase | Critical Defects | High Defects | Medium Defects | Security Rules Tests |
|-------|------------------|--------------|----------------|---------------------|
| 0 (Foundation) | 0 | 0 | ≤2 | N/A |
| 1 (Academic) | 0 | 0 | ≤3 | Core rules pass |
| 2 (Enrollment) | 0 | 0 | ≤2 | Enrollment rules pass |
| 3 (Stream) | 0 | ≤1 | ≤3 | Post/comment rules pass |
| 4 (Assignments) | 0 | 0 | ≤3 | Assignment rules pass |
| 5 (Submissions) | 0 | 0 | ≤2 | Deadline rules pass |
| 6 (Grading) | 0 | 0 | ≤2 | Grade/release rules pass |
| 7 (Private Comments) | 0 | 0 | ≤1 | Private comment rules pass |
| 8 (Polish) | 0 | ≤2 | ≤5 | N/A |
| 9 (Security Audit) | 0 | 0 | 0 | **All rules pass** |

---

## Final Acceptance Criteria (MVP Release)

- [ ] All Critical/High defects resolved
- [ ] All security rules unit tests pass (100%)
- [ ] Manual test cases: 95% pass rate
- [ ] No console errors in production build
- [ ] Lighthouse score: Performance ≥80, Accessibility ≥90, Best Practices ≥90, SEO ≥80
- [ ] Responsive on all target breakpoints
- [ ] Dark mode functional
- [ ] Deployed to production Firebase Hosting
- [ ] Custom domain configured (if applicable)
- [ ] Firebase App Check enabled

---

## Tools & Resources

| Tool | Purpose |
|------|---------|
| Firebase Emulator Suite | Local security rules testing |
| Firebase Rules Playground | Ad-hoc rule testing |
| Chrome DevTools | Network, Console, Application (IndexedDB for offline) |
| React DevTools | Component inspection, props/state |
| TanStack Query Devtools | Cache inspection, mutation status |
| Lighthouse | Performance/accessibility audit |
| BrowserStack (optional) | Cross-browser testing |

---

*Workplan Version: 1.0*  
*Status: Ready for Tester Assignment*