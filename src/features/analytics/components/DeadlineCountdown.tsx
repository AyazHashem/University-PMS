import React, { useEffect, useState } from 'react';
import {
  Box,
  Chip,
  CircularProgress,
  Typography,
  Stack,
  Divider,
} from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { toJsDate, formatRelative } from '../../../shared/utils/date';
import { REMINDER_LABELS, REMINDER_OFFSETS_MINUTES } from '../types';

interface DeadlineCountdownProps {
  assignmentTitle: string;
  dueDate: Date | null;
  submitted: boolean;
  classroomName: string;
}

export const DeadlineCountdown: React.FC<DeadlineCountdownProps> = ({
  assignmentTitle,
  dueDate,
  submitted,
  classroomName,
}) => {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    totalMinutes: number;
  } | null>(null);

  useEffect(() => {
    const update = () => {
      const due = toJsDate(dueDate);
      if (!due) {
        setTimeLeft(null);
        return;
      }
      const diffMs = due.getTime() - Date.now();
      if (diffMs <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, totalMinutes: 0 });
        return;
      }
      const totalMinutes = Math.floor(diffMs / (1000 * 60));
      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
      const seconds = Math.floor((diffMs / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds, totalMinutes });
    };

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [dueDate]);

  if (!dueDate) {
    return (
      <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2, bgcolor: 'background.paper' }}>
        <Typography variant="body2" color="text.secondary">
          No deadline set for <b>{assignmentTitle}</b>
        </Typography>
      </Box>
    );
  }

  const overdue = timeLeft && timeLeft.totalMinutes <= 0;

  const reminderChip = (offset: number) => {
    const label = REMINDER_LABELS.find((l) => l.offset === offset)?.label;
    return label ? <Chip key={offset} size="small" label={label} variant="outlined" /> : null;
  };

  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2, bgcolor: 'background.paper' }}>
      <Stack spacing={1}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="subtitle2" fontWeight={600} noWrap>
              {assignmentTitle}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {classroomName}
            </Typography>
          </Box>
          {submitted ? (
            <Chip label="Submitted" color="success" size="small" icon={<CheckCircleIcon fontSize="inherit" />} />
          ) : overdue ? (
            <Chip label="Overdue" color="error" size="small" icon={<WarningIcon fontSize="inherit" />} />
          ) : null}
        </Stack>
        <Divider sx={{ my: 1 }} />
        {timeLeft ? (
          <Stack direction="row" spacing={2} alignItems="center">
            <AccessTimeIcon sx={{ fontSize: 24, color: overdue ? 'error.main' : 'primary.main' }} />
            <Box>
              {overdue ? (
                <Typography variant="body2" color="error" fontWeight={600}>
                  Deadline passed
                </Typography>
              ) : (
                <Typography variant="h6" fontWeight={700} sx={{ fontFamily: 'monospace' }}>
                  {timeLeft.days}d {timeLeft.hours}h {timeLeft.minutes}m {timeLeft.seconds}s
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                Due {formatRelative(dueDate)}
              </Typography>
            </Box>
          </Stack>
        ) : (
          <CircularProgress size={36} />
        )}
        {!submitted && !overdue && timeLeft && timeLeft.totalMinutes <= 10080 && (
          <Box sx={{ mt: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>
              Reminder levels:
            </Typography>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
              {REMINDER_OFFSETS_MINUTES.map((offset) => reminderChip(offset))}
            </Stack>
          </Box>
        )}
      </Stack>
    </Box>
  );
};
