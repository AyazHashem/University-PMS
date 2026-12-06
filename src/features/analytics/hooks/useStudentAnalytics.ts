import { useCallback } from 'react';
import type {
  StudentAnalytics,
  ComputeStudentAnalyticsInput,
} from '../types';
import { computeStudentAnalytics } from '../analyticsService';

/**
 * Hook to compute student-level analytics from already-fetched data.
 * Intended to be used alongside existing feature hooks (useAssignments,
 * useSubmissions, useClassroomEnrollments) so no new Firestore reads are
 * introduced by this module.
 */
export const useStudentAnalytics = () => {
  const compute = useCallback(
    (input: ComputeStudentAnalyticsInput): StudentAnalytics => {
      return computeStudentAnalytics(input);
    },
    []
  );

  return { computeStudentAnalytics: compute };
};
