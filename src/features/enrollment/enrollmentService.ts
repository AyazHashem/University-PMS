import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import type {
  Classroom,
  ClassroomEnrollment,
  JoinCodeRecord,
  UserEnrollment,
  UserProfile,
} from '../../shared/types';

export const enrollmentService = {
  async joinClassroomByCode(
    code: string,
    student: { uid: string; displayName: string; email: string }
  ): Promise<UserEnrollment> {
    const normalizedCode = code.trim().toUpperCase();
    if (!normalizedCode) {
      throw new Error('Please enter a classroom join code.');
    }

    const codeRef = doc(db, 'joinCodes', normalizedCode);
    const codeSnap = await getDoc(codeRef);

    let classroomId = '';
    let courseId = '';
    let sectionId = '';
    let classroomName = '';
    let courseCode = '';
    let sectionCode = '';
    let teacherName = '';
    let isActive = true;

    if (codeSnap.exists()) {
      const codeData = codeSnap.data() as JoinCodeRecord;
      classroomId = codeData.classroomId;
      courseId = codeData.courseId;
      sectionId = codeData.sectionId;
      classroomName = codeData.classroomName;
      courseCode = codeData.courseCode;
      sectionCode = codeData.sectionCode;
      teacherName = codeData.teacherName;
      isActive = codeData.isActive;
    } else {
      const q = query(
        collection(db, 'classrooms'),
        where('joinCode', '==', normalizedCode),
        limit(1)
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        throw new Error('Invalid classroom code. Please check with your instructor.');
      }
      const c = snap.docs[0].data() as Classroom;
      classroomId = snap.docs[0].id;
      courseId = c.courseId;
      sectionId = c.sectionId;
      classroomName = c.name;
      courseCode = c.courseCode || '';
      sectionCode = c.sectionCode || '';
      teacherName = c.teacherName || 'Instructor';
      isActive = c.isActive;
    }

    if (!isActive) {
      throw new Error('This classroom is currently not accepting enrollments.');
    }

    return enrollmentService.enrollStudentInClassroom(
      {
        classroomId,
        courseId,
        sectionId,
        classroomName,
        courseCode,
        sectionCode,
        teacherName,
      },
      student
    );
  },

  async enrollStudentInClassroom(
    target: {
      classroomId: string;
      courseId: string;
      sectionId: string;
      classroomName: string;
      courseCode: string;
      sectionCode: string;
      teacherName: string;
    },
    student: { uid: string; displayName: string; email: string }
  ): Promise<UserEnrollment> {
    const classroomEnrollmentRef = doc(
      db,
      'classrooms',
      target.classroomId,
      'enrollments',
      student.uid
    );
    const userEnrollmentRef = doc(db, 'users', student.uid, 'enrollments', target.classroomId);
    const activeCourseRef = doc(db, 'users', student.uid, 'activeCourses', target.courseId);
    const userRef = doc(db, 'users', student.uid);

    await runTransaction(db, async (tx) => {
      const activeCourseSnap = await tx.get(activeCourseRef);
      if (activeCourseSnap.exists()) {
        const existing = activeCourseSnap.data();
        if (existing.classroomId === target.classroomId) {
          throw new Error(`You are already enrolled in ${target.classroomName}.`);
        }
        throw new Error(
          `Already enrolled in ${existing.classroomName || 'another section'} of this course. Leave that section first to switch.`
        );
      }

      tx.set(classroomEnrollmentRef, {
        id: student.uid,
        classroomId: target.classroomId,
        sectionId: target.sectionId,
        courseId: target.courseId,
        userId: student.uid,
        userName: student.displayName || 'Student',
        userEmail: student.email || '',
        role: 'student',
        enrolledAt: serverTimestamp(),
        status: 'active',
      });

      tx.set(userEnrollmentRef, {
        id: target.classroomId,
        classroomId: target.classroomId,
        sectionId: target.sectionId,
        courseId: target.courseId,
        classroomName: target.classroomName,
        courseCode: target.courseCode,
        sectionCode: target.sectionCode,
        teacherName: target.teacherName,
        enrolledAt: serverTimestamp(),
        status: 'active',
      });

      tx.set(activeCourseRef, {
        courseId: target.courseId,
        classroomId: target.classroomId,
        sectionId: target.sectionId,
        classroomName: target.classroomName,
        enrolledAt: serverTimestamp(),
      });

      tx.update(userRef, {
        enrolledSectionIds: arrayUnion(target.sectionId),
        updatedAt: serverTimestamp(),
      });
    });

    return {
      id: target.classroomId,
      classroomId: target.classroomId,
      sectionId: target.sectionId,
      courseId: target.courseId,
      classroomName: target.classroomName,
      courseCode: target.courseCode,
      sectionCode: target.sectionCode,
      teacherName: target.teacherName,
      enrolledAt: new Date(),
      status: 'active',
    };
  },

  async leaveClassroom(classroomId: string, studentId: string) {
    const classroomEnrollmentRef = doc(db, 'classrooms', classroomId, 'enrollments', studentId);
    const userEnrollmentRef = doc(db, 'users', studentId, 'enrollments', classroomId);
    const userRef = doc(db, 'users', studentId);

    await runTransaction(db, async (tx) => {
      const enrollmentSnap = await tx.get(classroomEnrollmentRef);
      const userEnrollmentSnap = await tx.get(userEnrollmentRef);
      const data = (enrollmentSnap.data() || userEnrollmentSnap.data()) as
        | { courseId?: string; sectionId?: string }
        | undefined;
      if (!data || !data.courseId || !data.sectionId) {
        throw new Error('Enrollment record not found.');
      }

      const activeCourseRef = doc(db, 'users', studentId, 'activeCourses', data.courseId);

      if (enrollmentSnap.exists()) {
        tx.update(classroomEnrollmentRef, {
          status: 'dropped',
          droppedAt: serverTimestamp(),
          droppedBy: studentId,
        });
      }

      if (userEnrollmentSnap.exists()) {
        tx.update(userEnrollmentRef, {
          status: 'dropped',
          droppedAt: serverTimestamp(),
        });
      }

      tx.delete(activeCourseRef);
      tx.update(userRef, {
        enrolledSectionIds: arrayRemove(data.sectionId),
        updatedAt: serverTimestamp(),
      });
    });
  },

  async removeStudent(classroomId: string, studentId: string, teacherId: string) {
    const classroomEnrollmentRef = doc(db, 'classrooms', classroomId, 'enrollments', studentId);
    const userEnrollmentRef = doc(db, 'users', studentId, 'enrollments', classroomId);
    const userRef = doc(db, 'users', studentId);

    await runTransaction(db, async (tx) => {
      const enrollmentSnap = await tx.get(classroomEnrollmentRef);
      if (!enrollmentSnap.exists()) {
        throw new Error('Student enrollment not found.');
      }
      const data = enrollmentSnap.data() as { courseId?: string; sectionId?: string };
      if (!data.courseId || !data.sectionId) {
        throw new Error('Invalid enrollment record.');
      }
      const activeCourseRef = doc(db, 'users', studentId, 'activeCourses', data.courseId);

      tx.update(classroomEnrollmentRef, {
        status: 'dropped',
        droppedAt: serverTimestamp(),
        droppedBy: teacherId,
      });

      const userEnrollmentSnap = await tx.get(userEnrollmentRef);
      if (userEnrollmentSnap.exists()) {
        tx.update(userEnrollmentRef, {
          status: 'dropped',
          droppedAt: serverTimestamp(),
        });
      }

      tx.delete(activeCourseRef);
      tx.update(userRef, {
        enrolledSectionIds: arrayRemove(data.sectionId),
        updatedAt: serverTimestamp(),
      });
    });
  },

  async manualAddStudentByEmail(classroom: Classroom, email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) throw new Error('Student email is required.');

    const usersSnap = await getDocs(
      query(collection(db, 'users'), where('email', '==', normalizedEmail), limit(1))
    );
    if (usersSnap.empty) {
      throw new Error(`No user account found with email "${email}".`);
    }

    const studentDoc = usersSnap.docs[0];
    const student = { ...(studentDoc.data() as UserProfile), uid: studentDoc.id };
    if (student.role !== 'student') {
      throw new Error('Only accounts with the Student role can be enrolled.');
    }

    return enrollmentService.enrollStudentInClassroom(
      {
        classroomId: classroom.id,
        courseId: classroom.courseId,
        sectionId: classroom.sectionId,
        classroomName: classroom.name,
        courseCode: classroom.courseCode || '',
        sectionCode: classroom.sectionCode || '',
        teacherName: classroom.teacherName || 'Instructor',
      },
      {
        uid: student.uid,
        displayName: student.displayName || student.email,
        email: student.email,
      }
    );
  },

  async getClassroomEnrollments(classroomId: string): Promise<ClassroomEnrollment[]> {
    const q = query(
      collection(db, 'classrooms', classroomId, 'enrollments'),
      where('status', '==', 'active')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClassroomEnrollment, 'id'>) }));
  },

  subscribeClassroomEnrollments(
    classroomId: string,
    callback: (enrollments: ClassroomEnrollment[]) => void
  ) {
    const q = query(
      collection(db, 'classrooms', classroomId, 'enrollments'),
      where('status', '==', 'active')
    );
    return onSnapshot(q, (snap) => {
      callback(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClassroomEnrollment, 'id'>) }))
      );
    });
  },

  async getStudentEnrollments(studentId: string): Promise<UserEnrollment[]> {
    const q = query(
      collection(db, 'users', studentId, 'enrollments'),
      where('status', '==', 'active')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserEnrollment, 'id'>) }));
  },
};
