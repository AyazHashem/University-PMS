import {
  addDoc,
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import type {
  Assignment,
  GradeEntry,
  GradeHistoryEntry,
  QuestionGrade,
  Submission,
} from '../../shared/types';

export const gradingService = {
  async gradeSubmission(
    classroomId: string,
    assignmentId: string,
    submissionId: string,
    teacherId: string,
    data: {
      questionGrades: QuestionGrade[];
      directGrade?: number;
      feedback?: string;
    }
  ): Promise<{ totalGrade: number; maxPoints: number }> {
    const submissionRef = doc(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions',
      submissionId
    );
    const assignmentRef = doc(db, 'classrooms', classroomId, 'assignments', assignmentId);

    let totalGrade = 0;
    let maxPoints = 100;

    await runTransaction(db, async (tx) => {
      const [submissionSnap, assignmentSnap] = await Promise.all([
        tx.get(submissionRef),
        tx.get(assignmentRef),
      ]);

      if (!submissionSnap.exists() || !assignmentSnap.exists()) {
        throw new Error('Submission or assignment not found.');
      }

      const submission = submissionSnap.data() as Submission;
      const assignment = assignmentSnap.data() as Assignment;

      const hasQuestions = data.questionGrades.length > 0;
      totalGrade = hasQuestions
        ? data.questionGrades.reduce((sum, q) => sum + Number(q.marksAwarded || 0), 0)
        : Number(data.directGrade ?? 0);

      maxPoints =
        assignment.maxPoints ||
        (hasQuestions
          ? data.questionGrades.reduce((sum, q) => sum + Number(q.maxMarks || 0), 0)
          : 100);

      const nowTs = Timestamp.now();
      const historyEntry: GradeEntry = {
        grade: totalGrade,
        maxPoints,
        feedback: data.feedback?.trim() || '',
        ...(hasQuestions ? { questionGrades: data.questionGrades } : {}),
        gradedBy: teacherId,
        gradedAt: nowTs,
        isCurrent: true,
      };

      const existingHistory = (submission.gradeHistory || []).map((h) => ({
        ...h,
        isCurrent: false,
      }));

      tx.update(submissionRef, {
        grade: totalGrade,
        maxPoints,
        feedback: data.feedback?.trim() || '',
        ...(hasQuestions ? { questionGrades: data.questionGrades } : {}),
        gradedAt: serverTimestamp(),
        gradedBy: teacherId,
        status: 'graded',
        gradeHistory: [...existingHistory, historyEntry],
      });

      const historyRef = doc(
        collection(
          db,
          'classrooms',
          classroomId,
          'assignments',
          assignmentId,
          'submissions',
          submissionId,
          'gradeHistory'
        )
      );
      tx.set(historyRef, {
        submissionId,
        assignmentId,
        classroomId,
        studentId: submission.studentId,
        grade: totalGrade,
        maxPoints,
        feedback: data.feedback?.trim() || '',
        ...(hasQuestions ? { questionGrades: data.questionGrades } : {}),
        gradedBy: teacherId,
        gradedAt: serverTimestamp(),
      });
    });

    return { totalGrade, maxPoints };
  },

  async toggleGradeRelease(
    classroomId: string,
    assignmentId: string,
    submissionId: string,
    isReleased: boolean
  ) {
    const submissionRef = doc(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions',
      submissionId
    );
    return updateDoc(submissionRef, {
      isReleased,
      updatedAt: serverTimestamp(),
    });
  },

  async bulkReleaseGrades(
    classroomId: string,
    assignmentId: string,
    submissionIds: string[],
    isReleased: boolean
  ) {
    const batch = writeBatch(db);
    for (const sid of submissionIds) {
      const ref = doc(
        db,
        'classrooms',
        classroomId,
        'assignments',
        assignmentId,
        'submissions',
        sid
      );
      batch.update(ref, { isReleased, updatedAt: serverTimestamp() });
    }
    return batch.commit();
  },

  async getGradeHistory(
    classroomId: string,
    assignmentId: string,
    submissionId: string
  ): Promise<GradeHistoryEntry[]> {
    const col = collection(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions',
      submissionId,
      'gradeHistory'
    );
    const q = query(col, orderBy('gradedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<GradeHistoryEntry, 'id'>),
    }));
  },

  async addGradeHistoryManual(
    classroomId: string,
    assignmentId: string,
    submissionId: string,
    entry: Omit<GradeHistoryEntry, 'id' | 'gradedAt'>
  ) {
    const col = collection(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions',
      submissionId,
      'gradeHistory'
    );
    return addDoc(col, {
      ...entry,
      gradedAt: serverTimestamp(),
    });
  },
};
