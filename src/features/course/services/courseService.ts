import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../../firebase/config';
import type { Classroom, Course, Section } from '../../../shared/types';
import { generateJoinCode } from '../../../shared/utils/formatting';

export const courseService = {
  // Courses
  async createCourse(
    teacherId: string,
    data: {
      code: string;
      name: string;
      description?: string;
      department?: string;
      credits?: number;
    }
  ): Promise<Course> {
    const normalizedCode = data.code.trim().toUpperCase();
    const existingQ = query(
      collection(db, 'courses'),
      where('createdBy', '==', teacherId)
    );
    const existingSnap = await getDocs(existingQ);
    if (existingSnap.docs.some((d) => d.data().code === normalizedCode)) {
      throw new Error(`Course code "${normalizedCode}" already exists.`);
    }

    const col = collection(db, 'courses');
    const payload = {
      code: normalizedCode,
      name: data.name.trim(),
      ...(data.description ? { description: data.description.trim() } : {}),
      ...(data.department ? { department: data.department.trim() } : {}),
      ...(data.credits !== undefined && !Number.isNaN(data.credits) ? { credits: data.credits } : {}),
      createdBy: teacherId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(col, payload);
    await updateDoc(doc(db, 'users', teacherId), {
      taughtCourseIds: arrayUnion(docRef.id),
      updatedAt: serverTimestamp(),
    }).catch(() => {});

    return {
      id: docRef.id,
      code: normalizedCode,
      name: data.name.trim(),
      description: data.description,
      department: data.department,
      credits: data.credits,
      createdBy: teacherId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  },

  async getCoursesByTeacher(teacherId: string): Promise<Course[]> {
    const q = query(collection(db, 'courses'), where('createdBy', '==', teacherId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }));
  },

  async getCourse(courseId: string): Promise<Course | null> {
    const ref = doc(db, 'courses', courseId);
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...(snap.data() as Omit<Course, 'id'>) } : null;
  },

  async updateCourse(courseId: string, data: Partial<Course>) {
    const ref = doc(db, 'courses', courseId);
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    return updateDoc(ref, {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  },

  async deleteCourse(courseId: string) {
    const sectionsSnap = await getDocs(
      query(collection(db, 'sections'), where('courseId', '==', courseId), limit(1))
    );
    if (!sectionsSnap.empty) {
      throw new Error('Cannot delete course while sections exist. Delete its sections first.');
    }
    const ref = doc(db, 'courses', courseId);
    return deleteDoc(ref);
  },

  // Sections
  async createSection(data: {
    courseId: string;
    courseCode?: string;
    code: string;
    name?: string;
    semester: string;
    year: number;
    teacherIds: string[];
    maxStudents?: number;
  }): Promise<Section> {
    const col = collection(db, 'sections');
    const payload = {
      courseId: data.courseId,
      courseCode: data.courseCode || '',
      code: data.code.trim().toUpperCase(),
      ...(data.name ? { name: data.name.trim() } : {}),
      semester: data.semester.trim(),
      year: data.year,
      teacherIds: data.teacherIds,
      ...(data.maxStudents ? { maxStudents: data.maxStudents } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(col, payload);
    if (data.teacherIds[0]) {
      await updateDoc(doc(db, 'users', data.teacherIds[0]), {
        taughtSectionIds: arrayUnion(docRef.id),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    return {
      id: docRef.id,
      ...data,
      code: payload.code,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  },

  async getSectionsByCourse(courseId: string): Promise<Section[]> {
    const q = query(collection(db, 'sections'), where('courseId', '==', courseId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Section, 'id'>) }));
  },

  async getSectionsByTeacher(teacherId: string): Promise<Section[]> {
    const q = query(collection(db, 'sections'), where('teacherIds', 'array-contains', teacherId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Section, 'id'>) }));
  },

  async getSection(sectionId: string): Promise<Section | null> {
    const ref = doc(db, 'sections', sectionId);
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...(snap.data() as Omit<Section, 'id'>) } : null;
  },

  async updateSection(sectionId: string, data: Partial<Section>) {
    const ref = doc(db, 'sections', sectionId);
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    return updateDoc(ref, {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  },

  async deleteSection(sectionId: string) {
    const classroomsSnap = await getDocs(
      query(collection(db, 'classrooms'), where('sectionId', '==', sectionId), limit(1))
    );
    if (!classroomsSnap.empty) {
      throw new Error('Cannot delete section while an associated classroom exists.');
    }
    return deleteDoc(doc(db, 'sections', sectionId));
  },

  // Classrooms
  async createClassroomFromSection(params: {
    section: Section;
    course: Course;
    teacherId: string;
    teacherName: string;
    description?: string;
    customJoinCode?: string;
  }): Promise<Classroom> {
    const { section, course, teacherId, teacherName, description, customJoinCode } = params;

    const existingClassrooms = await getDocs(
      query(collection(db, 'classrooms'), where('sectionId', '==', section.id), limit(1))
    );
    if (!existingClassrooms.empty) {
      throw new Error('This section already has an associated classroom.');
    }

    const joinCode = (customJoinCode?.trim() || generateJoinCode(8)).toUpperCase();
    const joinCodeRef = doc(db, 'joinCodes', joinCode);
    const existingCodeSnap = await getDoc(joinCodeRef);
    if (existingCodeSnap.exists()) {
      throw new Error('Join code collision occurred. Please try again.');
    }

    const classroomName = `${course.code}-${section.code} ${section.semester}`;
    const classroomRef = doc(collection(db, 'classrooms'));

    const classroomPayload = {
      sectionId: section.id,
      courseId: course.id,
      courseCode: course.code,
      sectionCode: section.code,
      semester: section.semester,
      teacherIds: Array.from(new Set([...(section.teacherIds || []), teacherId])),
      teacherName,
      name: classroomName,
      ...(description ? { description: description.trim() } : {}),
      joinCode,
      isActive: true,
      settings: {
        allowStudentPosts: true,
        allowStudentComments: true,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await runTransaction(db, (tx) => {
      tx.set(classroomRef, classroomPayload);
      tx.set(joinCodeRef, {
        code: joinCode,
        classroomId: classroomRef.id,
        sectionId: section.id,
        courseId: course.id,
        courseCode: course.code,
        sectionCode: section.code,
        classroomName,
        teacherName,
        teacherIds: classroomPayload.teacherIds,
        isActive: true,
        createdAt: serverTimestamp(),
      });
      return Promise.resolve();
    });

    return {
      id: classroomRef.id,
      sectionId: section.id,
      courseId: course.id,
      courseCode: course.code,
      sectionCode: section.code,
      semester: section.semester,
      teacherIds: classroomPayload.teacherIds,
      teacherName,
      name: classroomName,
      description,
      joinCode,
      isActive: true,
      settings: classroomPayload.settings,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  },

  async getClassroomsByTeacher(teacherId: string): Promise<Classroom[]> {
    const q = query(collection(db, 'classrooms'), where('teacherIds', 'array-contains', teacherId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Classroom, 'id'>) }));
  },

  async getClassroom(classroomId: string): Promise<Classroom | null> {
    const ref = doc(db, 'classrooms', classroomId);
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...(snap.data() as Omit<Classroom, 'id'>) } : null;
  },

  async updateClassroom(classroomId: string, data: Partial<Classroom>) {
    const ref = doc(db, 'classrooms', classroomId);
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    await updateDoc(ref, {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    if (typeof data.isActive === 'boolean') {
      const snap = await getDoc(ref);
      const joinCode = (snap.data() as { joinCode?: string } | undefined)?.joinCode;
      if (joinCode) {
        await setDoc(doc(db, 'joinCodes', joinCode), { isActive: data.isActive }, { merge: true });
      }
    }
  },

  async regenerateJoinCode(classroomId: string): Promise<string> {
    const classroomRef = doc(db, 'classrooms', classroomId);
    const snap = await getDoc(classroomRef);
    if (!snap.exists()) throw new Error('Classroom not found');

    const classroom = snap.data() as Classroom;
    const oldCode = classroom.joinCode;
    const newCode = generateJoinCode(8).toUpperCase();

    await runTransaction(db, (tx) => {
      if (oldCode) {
        tx.delete(doc(db, 'joinCodes', oldCode));
      }
      tx.update(classroomRef, {
        joinCode: newCode,
        updatedAt: serverTimestamp(),
      });
      tx.set(doc(db, 'joinCodes', newCode), {
        code: newCode,
        classroomId,
        sectionId: classroom.sectionId,
        courseId: classroom.courseId,
        courseCode: classroom.courseCode || '',
        sectionCode: classroom.sectionCode || '',
        classroomName: classroom.name,
        teacherName: classroom.teacherName || '',
        teacherIds: classroom.teacherIds || [],
        isActive: classroom.isActive,
        createdAt: serverTimestamp(),
      });
      return Promise.resolve();
    });

    return newCode;
  },

  async deleteClassroom(classroomId: string) {
    const classroomRef = doc(db, 'classrooms', classroomId);
    const snap = await getDoc(classroomRef);
    if (snap.exists()) {
      const joinCode = (snap.data() as { joinCode?: string } | undefined)?.joinCode;
      if (joinCode) {
        await deleteDoc(doc(db, 'joinCodes', joinCode)).catch(() => {});
      }
    }
    return deleteDoc(classroomRef);
  },
};
