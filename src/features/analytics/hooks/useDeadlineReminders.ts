import { useEffect, useRef, useCallback } from 'react';
import type {
  ReminderOffset,
  StudentReminderPreference,
} from '../types';
import {
  checkReminder,
  formatReminderLabel,
  REMINDER_OFFSETS_MINUTES,
} from '../analyticsService';
import { useToast } from '../../../shared/hooks/useToast';
import { useAuth } from '../../../shared/hooks/useAuth';

// Check interval: every 60 seconds
const CHECK_INTERVAL_MS = 60 * 1000;

interface UseDeadlineRemindersOptions {
  /** Assignments with due dates belonging to the current student */
  assignments: Array<{
    id: string;
    title: string;
    dueDate: Date | null;
    classroomId: string;
    classroomName: string;
  }>;
  /** Already-sent reminder records, keyed by preference id */
  sentReminders: Record<string, ReminderOffset[]>;
  /** Student's reminder preferences per assignment */
  preferences: Record<string, StudentReminderPreference>;
  /** Callback when a reminder fires */
  onReminder?: (assignmentId: string, offsetMinutes: ReminderOffset) => void;
}

/**
 * Client-side deadline reminder scheduler.
 *
 * Runs a timer every minute while the component is mounted. For each
 * upcoming assignment it checks whether a reminder offset (1 week, 24h,
 * 1h, 30m, 10m) has been reached and not yet sent. When a reminder is
 * due it shows an in-app toast and invokes onReminder so the caller can
 * persist the sent record to Firestore.
 *
 * Limitations:
 *   - Only fires while the browser tab is open.
 *   - For reliable delivery when the app is closed, a Cloud Function +
 *     Firebase Cloud Messaging (FCM) implementation is required (see
 *     architecture proposal).
 */
export const useDeadlineReminders = ({
  assignments,
  sentReminders,
  preferences,
  onReminder,
}: UseDeadlineRemindersOptions) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionNotifiedRef = useRef<Set<string>>(new Set());

  const checkAndRemind = useCallback(() => {
    if (!user?.uid) return;

    for (const assignment of assignments) {
      if (!assignment.dueDate) continue;

      const prefKey = `${assignment.classroomId}_${assignment.id}_${user.uid}`;
      const preference = preferences[prefKey];
      const enabledOffsets = preference?.enabled
        ? preference.offsets
        : [...REMINDER_OFFSETS_MINUTES];
      const alreadySent = sentReminders[prefKey] || [];

      const result = checkReminder(assignment.dueDate, enabledOffsets, alreadySent);

      if (result.shouldRemind && result.offsetMinutes !== null) {
        const dedupeKey = `${prefKey}_${result.offsetMinutes}`;
        if (sessionNotifiedRef.current.has(dedupeKey)) continue;
        sessionNotifiedRef.current.add(dedupeKey);

        const label = formatReminderLabel(result.offsetMinutes);
        toast.warning(
          `Assignment reminder: "${assignment.title}" is due ${label} (${result.minutesUntilDeadline} minutes from now)`
        );
        onReminder?.(assignment.id, result.offsetMinutes);
      }
    }
  }, [assignments, sentReminders, preferences, user?.uid, toast, onReminder]);

  useEffect(() => {
    // Run an immediate check on mount
    checkAndRemind();

    timerRef.current = setInterval(checkAndRemind, CHECK_INTERVAL_MS);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [checkAndRemind]);

  return { checkNow: checkAndRemind };
};
