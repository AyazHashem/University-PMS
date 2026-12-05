import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import type {
  Assignment,
  AssignmentQuestion,
  AssignmentStatusValue,
  AssignmentTypeValue,
  Attachment,
} from '../../shared/types';
import { storageSvc } from '../../shared/services/storage';

export interface CreateAssignmentInput {
  sectionId: string;
  title: string;
  description: string;
  type: AssignmentTypeValue;
  authorId: string;
  authorName: string;
  dueDate?: Date | null;
  isGraded: boolean;
  maxPoints?: number;
  allowLateSubmission: boolean;
  latePenaltyPercent?: number;
  status: AssignmentStatusValue;
  questions?: AssignmentQuestion[];
  files?: File[];
}

export const assignmentService = {
  async createAssignment(classroomId: string, data: CreateAssignmentInput): Promise<Assignment> {
    const col = collection(db, 'classrooms', classroomId, 'assignments');
    const isQuizOrExam = data.type === 'quiz' || data.type === 'exam';
    const isGraded = isQuizOrExam ? true : data.isGraded;

    if (isQuizOrExam && (!data.questions || data.questions.length === 0)) {
      throw new Error('Quizzes and exams require at least one question.');
    }

    const questionSum = data.questions?.reduce((sum, q) => sum + Number(q.marks || 0), 0);
    const maxPoints = isGraded
      ? isQuizOrExam
        ? questionSum
        : data.maxPoints ?? 100
      : undefined;

    const payload = {
      classroomId,
      sectionId: data.sectionId,
      title: data.title.trim(),
      description: data.description.trim(),
      type: data.type,
      authorId: data.authorId,
      authorName: data.authorName,
      attachments: [] as Attachment[],
      dueDate: data.dueDate ? Timestamp.fromDate(data.dueDate) : null,
      isGraded,
      ...(maxPoints !== undefined ? { maxPoints } : {}),
      allowLateSubmission: data.allowLateSubmission,
      ...(data.allowLateSubmission && data.latePenaltyPercent !== undefined
        ? { latePenaltyPercent: data.latePenaltyPercent }
        : {}),
      status: data.status,
      ...(data.questions && data.questions.length > 0 ? { questions: data.questions } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(col, payload);

    const uploaded: Attachment[] = [];
    if (data.files && data.files.length > 0) {
      for (const file of data.files) {
        const att = await storageSvc.uploadAttachment(
          `classrooms/${classroomId}/assignments/${docRef.id}/instructor`,
          file,
          data.authorId
        );
        uploaded.push(att);
      }
      await updateDoc(docRef, {
        attachments: uploaded,
        updatedAt: serverTimestamp(),
      });
    }

    return {
      id: docRef.id,
      classroomId,
      sectionId: data.sectionId,
      title: payload.title,
      description: payload.description,
      type: data.type,
      authorId: data.authorId,
      authorName: data.authorName,
      attachments: uploaded,
      dueDate: data.dueDate ?? null,
      isGraded,
      maxPoints,
      allowLateSubmission: data.allowLateSubmission,
      latePenaltyPercent: data.latePenaltyPercent,
      status: data.status,
      questions: data.questions,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  },

  async getAssignments(classroomId: string, includeDrafts = true): Promise<Assignment[]> {
    const col = collection(db, 'classrooms', classroomId, 'assignments');
    const q = includeDrafts
      ? query(col, orderBy('createdAt', 'desc'))
      : query(col, where('status', 'in', ['published', 'closed']));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Assignment, 'id'>) }));
    return list.sort((a, b) => {
      const ta = a.createdAt instanceof Date ? a.createdAt.getTime() : (a.createdAt as { seconds?: number })?.seconds ?? 0;
      const tb = b.createdAt instanceof Date ? b.createdAt.getTime() : (b.createdAt as { seconds?: number })?.seconds ?? 0;
      return tb - ta;
    });
  },

  subscribeAssignments(
    classroomId: string,
    includeDrafts: boolean,
    callback: (assignments: Assignment[]) => void
  ) {
    const col = collection(db, 'classrooms', classroomId, 'assignments');
    const q = includeDrafts
      ? query(col, orderBy('createdAt', 'desc'))
      : query(col, where('status', 'in', ['published', 'closed']));
    return onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Assignment, 'id'>) }));
      list.sort((a, b) => {
        const ta = a.createdAt instanceof Date ? a.createdAt.getTime() : (a.createdAt as { seconds?: number })?.seconds ?? 0;
        const tb = b.createdAt instanceof Date ? b.createdAt.getTime() : (b.createdAt as { seconds?: number })?.seconds ?? 0;
        return tb - ta;
      });
      callback(list);
    });
  },

  async getAssignment(classroomId: string, assignmentId: string): Promise<Assignment | null> {
    const ref = doc(db, 'classrooms', classroomId, 'assignments', assignmentId);
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...(snap.data() as Omit<Assignment, 'id'>) } : null;
  },

  async updateAssignment(
    classroomId: string,
    assignmentId: string,
    data: Partial<Assignment> & { dueDate?: Date | null }
  ) {
    const ref = doc(db, 'classrooms', classroomId, 'assignments', assignmentId);
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    for (const [k, v] of Object.entries(data)) {
      if (v === undefined) continue;
      if (k === 'dueDate') {
        updatePayload.dueDate = v instanceof Date ? Timestamp.fromDate(v) : v;
      } else {
        updatePayload[k] = v;
      }
    }

    if (data.questions && data.questions.length > 0) {
      updatePayload.maxPoints = data.questions.reduce((sum, q) => sum + Number(q.marks || 0), 0);
    }

    return updateDoc(ref, updatePayload);
  },

  async deleteAssignment(classroomId: string, assignmentId: string) {
    const ref = doc(db, 'classrooms', classroomId, 'assignments', assignmentId);
    return deleteDoc(ref);
  },
};
