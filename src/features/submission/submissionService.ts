import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import type {
  Assignment,
  Attachment,
  QuestionAnswer,
  Submission,
  SubmissionAttemptRecord,
} from '../../shared/types';
import { storageSvc } from '../../shared/services/storage';
import { toJsDate } from '../../shared/utils/date';

export const submissionService = {
  async submitAssignment(
    classroomId: string,
    assignmentId: string,
    student: { uid: string; displayName: string; email: string },
    data: {
      content: string;
      answers?: QuestionAnswer[];
      files?: File[];
      existingAttachments?: Attachment[];
    }
  ): Promise<Submission> {
    const assignmentRef = doc(db, 'classrooms', classroomId, 'assignments', assignmentId);
    const submissionRef = doc(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions',
      student.uid
    );

    const assignmentPreSnap = await getDoc(assignmentRef);
    if (!assignmentPreSnap.exists()) {
      throw new Error('Assignment not found.');
    }
    const preAssignment = assignmentPreSnap.data() as Assignment;
    const preDueDate = toJsDate(preAssignment.dueDate);
    if (preAssignment.status === 'closed') {
      throw new Error('This assignment is closed and no longer accepting submissions.');
    }
    if (preDueDate && new Date() > preDueDate && !preAssignment.allowLateSubmission) {
      throw new Error('Submission deadline has passed. Late submissions are not allowed.');
    }

    const existingPreSnap = await getDoc(submissionRef);
    const nextAttemptNumber = existingPreSnap.exists()
      ? ((existingPreSnap.data() as Submission).attemptNumber || 1) + 1
      : 1;

    const uploadedAttachments: Attachment[] = [...(data.existingAttachments || [])];
    if (data.files && data.files.length > 0) {
      for (const file of data.files) {
        const att = await storageSvc.uploadAttachment(
          `classrooms/${classroomId}/assignments/${assignmentId}/submissions/${student.uid}/${nextAttemptNumber}`,
          file,
          student.uid
        );
        uploadedAttachments.push(att);
      }
    }

    let resultSubmission!: Submission;

    await runTransaction(db, async (tx) => {
      const assignmentSnap = await tx.get(assignmentRef);
      if (!assignmentSnap.exists()) {
        throw new Error('Assignment not found.');
      }
      const assignment = assignmentSnap.data() as Assignment;
      if (assignment.status === 'closed') {
        throw new Error('This assignment is closed.');
      }

      const dueDate = toJsDate(assignment.dueDate);
      const now = new Date();
      const isLate = Boolean(dueDate && now > dueDate);
      if (isLate && !assignment.allowLateSubmission) {
        throw new Error('Submission deadline has passed. Late submissions are not allowed.');
      }

      const existingSnap = await tx.get(submissionRef);

      if (existingSnap.exists()) {
        const prev = existingSnap.data() as Submission;
        const archiveId = `attempt-${prev.attemptNumber}`;
        const archiveRef = doc(
          db,
          'classrooms',
          classroomId,
          'assignments',
          assignmentId,
          'submissions',
          student.uid,
          'attempts',
          archiveId
        );

        tx.set(archiveRef, {
          attemptNumber: prev.attemptNumber,
          content: prev.content || '',
          ...(prev.answers ? { answers: prev.answers } : {}),
          attachments: prev.attachments || [],
          submittedAt: prev.submittedAt || serverTimestamp(),
          isLate: Boolean(prev.isLate),
          ...(prev.grade !== undefined ? { grade: prev.grade } : {}),
          ...(prev.maxPoints !== undefined ? { maxPoints: prev.maxPoints } : {}),
          ...(prev.feedback ? { feedback: prev.feedback } : {}),
          ...(prev.questionGrades ? { questionGrades: prev.questionGrades } : {}),
        });

        const nextAttempt = (prev.attemptNumber || 1) + 1;
        const previousIds = [...(prev.previousSubmissionIds || []), archiveId];

        const updatedDoc = {
          id: student.uid,
          assignmentId,
          classroomId,
          studentId: student.uid,
          studentName: student.displayName || prev.studentName || 'Student',
          studentEmail: student.email || prev.studentEmail || '',
          content: data.content.trim(),
          ...(data.answers ? { answers: data.answers } : {}),
          attachments: uploadedAttachments,
          status: 'submitted' as const,
          attemptNumber: nextAttempt,
          previousSubmissionIds: previousIds,
          isLate,
          submittedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          ...(assignment.maxPoints !== undefined ? { maxPoints: assignment.maxPoints } : {}),
          isReleased: false,
        };

        tx.update(submissionRef, updatedDoc);

        resultSubmission = {
          ...prev,
          ...updatedDoc,
          submittedAt: now,
          updatedAt: now,
        };
      } else {
        const createdDoc = {
          id: student.uid,
          assignmentId,
          classroomId,
          studentId: student.uid,
          studentName: student.displayName || 'Student',
          studentEmail: student.email || '',
          content: data.content.trim(),
          ...(data.answers ? { answers: data.answers } : {}),
          attachments: uploadedAttachments,
          status: 'submitted' as const,
          attemptNumber: 1,
          previousSubmissionIds: [] as string[],
          isLate,
          createdAt: serverTimestamp(),
          submittedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          ...(assignment.maxPoints !== undefined ? { maxPoints: assignment.maxPoints } : {}),
          isReleased: false,
          gradeHistory: [],
        };

        tx.set(submissionRef, createdDoc);

        resultSubmission = {
          ...createdDoc,
          createdAt: now,
          submittedAt: now,
          updatedAt: now,
        };
      }
    });

    return resultSubmission;
  },

  async getStudentSubmission(
    classroomId: string,
    assignmentId: string,
    studentId: string
  ): Promise<Submission | null> {
    const ref = doc(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions',
      studentId
    );
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...(snap.data() as Omit<Submission, 'id'>) } : null;
  },

  subscribeStudentSubmission(
    classroomId: string,
    assignmentId: string,
    studentId: string,
    callback: (submission: Submission | null) => void
  ) {
    const ref = doc(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions',
      studentId
    );
    return onSnapshot(ref, (snap) => {
      callback(snap.exists() ? { id: snap.id, ...(snap.data() as Omit<Submission, 'id'>) } : null);
    });
  },

  async getSubmissionAttempts(
    classroomId: string,
    assignmentId: string,
    studentId: string
  ): Promise<SubmissionAttemptRecord[]> {
    const col = collection(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions',
      studentId,
      'attempts'
    );
    const q = query(col, orderBy('attemptNumber', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SubmissionAttemptRecord, 'id'>),
    }));
  },

  async getClassroomSubmissions(classroomId: string, assignmentId: string): Promise<Submission[]> {
    const col = collection(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions'
    );
    const snap = await getDocs(col);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Submission, 'id'>) }));
  },

  subscribeClassroomSubmissions(
    classroomId: string,
    assignmentId: string,
    callback: (submissions: Submission[]) => void
  ) {
    const col = collection(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions'
    );
    return onSnapshot(col, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Submission, 'id'>) })));
    });
  },
};
