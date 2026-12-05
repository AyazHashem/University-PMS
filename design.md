# University Project Management System
## Product Requirements and Functional Design Specification

### 1. Project Overview

The goal of this project is to develop a University Project Management System inspired by Google Classroom.

The system will provide a centralized platform where university instructors can manage their courses, organize students into sections, distribute learning materials, create assignments, conduct online quizzes and examinations, grade submissions, and communicate with students.

Students will be able to join classrooms, access course materials, participate in discussions, submit assignments, and view their grades.

The application should have a simple, minimal, modern and intuitive user interface.

### 2. Technology Requirements

The project should use the following technologies:

- **Frontend:** React
- **Programming Language:** TypeScript
- **UI Framework:** Material UI (MUI)
- **Backend and Database:** Firebase
- **Authentication:** Firebase Authentication
- **Database:** Cloud Firestore
- **File Storage:** Firebase Storage

The Architect may recommend additional libraries or Firebase services when necessary, but should explain why they are needed before incorporating them into the approved architecture.

The project should prioritize maintainability, scalability, security, modularity and a consistent user experience.

---

# 3. User Roles

The system will have two primary user roles:

1. Teachers / Instructors
2. Students

Each account must have an associated role that determines its permissions and available functionality.

### 3.1 Teachers / Instructors

Teachers are responsible for managing courses, classrooms, sections, learning materials, assignments, examinations, grading and student interactions.

Teachers should be able to:

- Create and manage classrooms.
- Create and manage courses and their sections.
- Manage student enrollment.
- Share classroom access codes.
- Manually add students to classrooms.
- Create announcements.
- Upload and distribute learning materials.
- Create assignments, quizzes and examinations.
- Set, modify or remove assignment deadlines.
- Extend assignment deadlines.
- Review student submissions.
- Grade assignments.
- Modify previously assigned grades.
- Communicate with students through comments.
- Delete student-created queries from classroom discussions.

### 3.2 Students

Students are responsible for joining classrooms, accessing learning materials, participating in discussions and submitting assignments.

Students should be able to:

- Join classrooms using a classroom code.
- Access their enrolled classrooms.
- Leave a classroom.
- Change sections within a course, subject to enrollment restrictions.
- View announcements and learning materials.
- Participate in public classroom discussions.
- Submit assignments, quizzes and examinations.
- View their grades and relevant feedback.
- Communicate privately with instructors regarding assignments.

Students must not have access to instructor-only functionality.

---

# 4. Academic Structure and Relationships

The system must distinguish between Courses, Sections and Classrooms.

### 4.1 Courses

A Course represents an academic subject taught at the university.

Examples:
- Data Structures
- Database Management Systems
- Software Engineering
- Computer Networks

A course may have multiple sections.

### 4.2 Sections

A Section represents a particular offering of a course.

For example:

- CSE220 - Section A
- CSE220 - Section B
- CSE220 - Section C

An instructor may teach:
- Multiple sections of the same course.
- Multiple courses.
- Multiple sections across different courses.

### 4.3 Classrooms

A Classroom is the online learning environment associated with a particular course section.

For the purposes of the initial system design, assume that each classroom represents one course section.

Each classroom must have:

- A unique identifier.
- An associated course.
- An associated section.
- An instructor.
- An enrolled student list.
- A unique classroom joining code.
- A classroom discussion stream.
- Announcements, assignments and learning materials.

An instructor teaching multiple sections should be able to manage each classroom independently.

### 4.4 Student Enrollment Rules

The enrollment system must enforce the following rules:

1. A student may enroll in multiple different courses.
2. A student may only be enrolled in ONE section of a particular course at a time.
3. A student may leave a section and join another section of the same course.
4. A student must not be enrolled in multiple sections of the same course simultaneously.
5. A student may join a classroom through its unique access code.
6. An instructor may manually add students to a classroom.
7. The system must prevent duplicate enrollment.

The relationship between instructors and students is many-to-many through classroom enrollment.

A student may have multiple instructors across different courses, and an instructor may have multiple students across different classrooms.

---

# 5. Classroom Management

Each classroom must provide instructors and students with a centralized environment for course-related activities.

### 5.1 Classroom Access

Each classroom must have a unique joining code.

Instructors should be able to:
- View the classroom code.
- Share the code with students.
- Manually add students.
- Manage enrolled students.

Students should be able to:
- Enter a classroom code.
- Join the corresponding classroom.
- View their enrolled classrooms.
- Leave a classroom.

The system must validate enrollment restrictions before allowing a student to join.

### 5.2 Classroom Discussion Stream

Each classroom must have a general discussion stream where instructors can publish announcements and learning materials, while students can publish queries.

The discussion stream should distinguish between different post types.

---

# 6. Classroom Posts and Uploads

There will be three primary types of instructor-created posts:

1. General Announcements
2. Assignments
3. Materials

Every post must contain:

- A title.
- A description.
- An author.
- A creation timestamp.
- An associated classroom.

### 6.1 General Announcements

Announcements are intended for general classroom communication.

Examples:
- Examination announcements.
- Class cancellations.
- Changes to lecture schedules.
- Important academic notices.

Requirements:

- Only instructors may create announcements.
- Announcements must have a title and description.
- Instructors and students may comment publicly.
- All members of the associated classroom may view the announcement and its public comments.

### 6.2 Assignments

Assignments are intended for collecting student work.

They may represent:
- Homework.
- Projects.
- Quizzes.
- Examinations.

Requirements:

- Only instructors may create assignments.
- Assignments must have a title and description.
- Assignments may be graded or ungraded.
- Instructors may optionally assign a due date and time.
- Instructors may modify, remove or extend deadlines.
- Students must be able to submit their work.
- Instructors must be able to view and grade submissions.
- Instructors must be able to modify previously assigned grades.

Assignment discussions must be private.

A student's assignment comments and conversations must only be visible to:
- The student who submitted the assignment.
- The instructor responsible for the classroom.

Other students must not be able to view these comments or conversations.

The assignment itself should be visible to all enrolled classroom members, subject to normal classroom access permissions.

### 6.3 Materials

Materials are intended for distributing educational resources.

Examples:
- Lecture slides.
- PDFs.
- Reading materials.
- Reference documents.
- Study guides.
- Other relevant learning resources.

Requirements:

- Only instructors may create material posts.
- Materials must have a title and description.
- Instructors and students may comment publicly.
- All members of the classroom may view materials and their public comments.

---

# 7. Student Queries and Discussions

Students should have access to a general classroom discussion stream.

Requirements:

1. Students may create queries in the classroom discussion stream.
2. Students may respond to public announcements and materials through comments.
3. Students may not create announcements, assignments or material posts.
4. Students may only create query-type posts.
5. Queries should be visible to all members of the associated classroom.
6. Instructors may delete student-created queries.
7. Students must not be able to delete or modify other students' queries.

Student assignment submissions are separate from classroom discussion posts and must not be treated as ordinary student-created posts.

---

# 8. Assignment Submission and Deadlines

Assignment submission must follow the instructor's configured deadline.

### 8.1 Assignments With Deadlines

If an instructor sets a due date and time:

- Students may submit work before the deadline.
- Students must not be allowed to submit work after the deadline.
- The system must enforce this restriction on the backend, not merely through frontend controls.

### 8.2 Assignments Without Deadlines

If an instructor does not set a deadline:

- Students may submit their work at any time.
- The assignment remains available until the instructor removes or closes it, or another explicitly defined restriction applies.

### 8.3 Deadline Extensions and Changes

Instructors must be able to:

- Extend an assignment deadline.
- Change an existing deadline.
- Remove an existing deadline.

The system must consistently apply the latest valid deadline when determining whether a submission is permitted.

The Architect should propose how deadline changes affect existing submissions and individual student extensions, then seek clarification from the user where necessary.

### 8.4 Submission Records

The system should maintain a record of each submission, including:

- Student identifier.
- Assignment identifier.
- Submission timestamp.
- Submitted files or content.
- Submission status.
- Grade, if applicable.
- Instructor feedback, if applicable.

The Architect should determine whether resubmissions and multiple submission attempts should be supported and present the implications to the user.

---

# 9. Grading and Feedback

Instructors must be able to grade student submissions.

Requirements:

1. Instructors may assign grades to submissions.
2. Instructors may modify previously assigned grades.
3. Grades must not be treated as permanently final.
4. Students should be able to view their grades and relevant feedback.
5. Only authorized instructors may assign or modify grades.
6. Students must not be able to modify their grades.

The Architect should propose an appropriate grade history or audit mechanism so that modifications can be tracked.

The grading system should accommodate both graded and ungraded assignments.

---

# 10. Comments and Privacy

The system must support two distinct comment visibility models.

### 10.1 Public Comments

Public comments are supported on:
- General Announcements.
- Materials.
- Student Queries.

Public comments are visible to all authorized members of the associated classroom.

### 10.2 Private Assignment Comments

Assignment comments and conversations are private between the instructor and the individual student.

Requirements:

- Only the relevant instructor and student may access the conversation.
- Other students must not be able to read it.
- Unauthorized access must be prevented through Firebase security rules.
- The frontend must not be relied upon as the only privacy mechanism.

The Architect must design the data model and security rules to enforce these requirements.

---

# 11. File Uploads and Storage

The application must support uploading and distributing relevant files.

Examples include:
- PDF documents.
- Lecture slides.
- Images.
- Assignment submissions.
- Other relevant academic documents.

The Architect should determine:
- Appropriate supported file formats.
- File size restrictions.
- Firebase Storage organization.
- File access permissions.
- File validation.
- Secure download and upload mechanisms.

File access must follow the permissions of the associated classroom, post, assignment or submission.

---

# 12. Security and Authorization

Security is a fundamental requirement.

The system must enforce role-based access control.

Examples:

- Students cannot create classrooms.
- Students cannot create instructor announcements.
- Students cannot create assignments or materials.
- Students cannot grade submissions.
- Students cannot modify grades.
- Students cannot access private conversations belonging to other students.
- Students cannot access classrooms in which they are not enrolled.
- Instructors can manage only the classrooms and academic resources they are authorized to manage.

Firebase Authentication should manage account authentication.

Firestore and Firebase Storage security rules must enforce access permissions at the backend.

The Architect must ensure that important business rules cannot be bypassed by directly interacting with Firebase outside the frontend.

---

# 13. User Interface and Experience

The frontend should be:

- Minimal.
- Modern.
- Visually appealing.
- Easy to navigate.
- Responsive across desktop, tablet and mobile devices.

The application should provide separate experiences for instructors and students.

The Architect should propose an appropriate navigation structure and dashboard layout for each role.

The design should prioritize clarity and usability rather than unnecessary visual complexity.

---

# 14. General System Requirements

The application should:

- Use TypeScript consistently.
- Follow modular and maintainable code organization.
- Use reusable React components.
- Follow appropriate Material UI design conventions.
- Handle loading, empty and error states.
- Validate user input.
- Provide meaningful error messages.
- Prevent unauthorized data access.
- Maintain consistency between the frontend and Firebase database.
- Avoid unnecessary dependencies and redundant code.

---

# 15. Architectural Responsibilities and Open Decisions

This document describes the intended product behavior. It does not prescribe every implementation detail.

The Architect is responsible for converting these requirements into a coherent technical architecture.

Before finalizing the architecture, the Architect must identify ambiguities and present important unresolved decisions to the user.

In particular, clarify:

1. Whether instructors may be assigned multiple roles or whether each account must have exactly one role.
2. Whether students may change sections after submitting assignments.
3. Whether instructors can set individual deadlines for specific students in addition to classroom-wide deadlines.
4. Whether quizzes and examinations require automatic grading, manual grading or both.
5. Which question types should be supported for online quizzes and examinations.
6. Whether students may resubmit assignments and whether previous submissions should be retained.
7. Whether instructors may remove students from classrooms.
8. Whether grades should be immediately visible to students or released by instructors.
9. Whether the system should support multiple universities or a single university initially.
10. Whether the system needs course semesters, academic years and enrollment periods.

Do not silently invent answers to these questions.

The Architect should explain the technical and functional implications of important choices and obtain the user's approval before incorporating decisions that materially change the requirements.

---

# 16. Final Objective

The final product should be a functional University Project Management System inspired by Google Classroom.

It should provide instructors with an effective way to organize courses, sections, classrooms, educational resources, assignments and grading.

It should provide students with a reliable platform to access course information, participate in discussions, submit work and communicate with instructors.

All features must work together consistently, and the system must enforce the specified role permissions, enrollment restrictions, deadlines and privacy requirements.