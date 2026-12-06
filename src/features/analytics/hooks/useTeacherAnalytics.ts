import { useCallback } from 'react';
import type {
  TeacherAssignmentAnalytics,
  ComputeTeacherAssignmentAnalyticsInput,
  TeacherStudentPerformance,
  ComputeTeacherStudentPerformanceInput,
  TeacherClassroomSummary,
  StudentAnalytics,
} from '../types';
import {
  computeTeacherAssignmentAnalytics,
  computeTeacherStudentPerformance,
  computeTeacherClassroomSummary,
} from '../analyticsService';

export const useTeacherAnalytics = () => {
  const computeAssignmentAnalytics = useCallback(
    (input: ComputeTeacherAssignmentAnalyticsInput): TeacherAssignmentAnalytics => {
      return computeTeacherAssignmentAnalytics(input);
    },
    []
  );

  const computeStudentPerformance = useCallback(
    (input: ComputeTeacherStudentPerformanceInput): TeacherStudentPerformance => {
      return computeTeacherStudentPerformance(input);
    },
    []
  );

  const computeClassroomSummary = useCallback(
    (
      classroomId: string,
      classroomName: string,
      courseCode: string,
      sectionCode: string,
      totalStudents: number,
      assignments: Array<{ id: string; title: string; dueDate?: Date | null }>,
      studentAnalyticsList: StudentAnalytics[]
    ): TeacherClassroomSummary => {
      return computeTeacherClassroomSummary(
        classroomId,
        classroomName,
        courseCode,
        sectionCode,
        totalStudents,
        assignments,
        studentAnalyticsList
      );
    },
    []
  );

  return {
    computeAssignmentAnalytics,
    computeStudentPerformance,
    computeClassroomSummary,
  };
};
