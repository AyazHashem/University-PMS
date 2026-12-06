import React from 'react';
import {
  Box,
  Stack,
  Typography,
  LinearProgress,
  Paper,
  Divider,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import RemoveIcon from '@mui/icons-material/Remove';
import type { AssignmentScorePoint } from '../types';

interface StudentPerformanceTrendProps {
  studentName: string;
  scores: AssignmentScorePoint[];
  averagePercentage: number | null;
  trend: 'improving' | 'declining' | 'stable' | null;
  includeUnreleased?: boolean;
}

const trendIcon = (trend: 'improving' | 'declining' | 'stable' | null) => {
  switch (trend) {
    case 'improving': return <TrendingUpIcon sx={{ color: 'success.main' }} fontSize="small" />;
    case 'declining': return <TrendingDownIcon sx={{ color: 'error.main' }} fontSize="small" />;
    default: return <RemoveIcon sx={{ color: 'text.secondary' }} fontSize="small" />;
  }
};

const trendLabel = (trend: 'improving' | 'declining' | 'stable' | null) => {
  switch (trend) {
    case 'improving': return 'Improving';
    case 'declining': return 'Declining';
    default: return 'Stable';
  }
};

export const StudentPerformanceTrend: React.FC<StudentPerformanceTrendProps> = ({
  studentName,
  scores,
  averagePercentage,
  trend,
  includeUnreleased = false,
}) => {
  const visibleScores = scores.filter(
    (s) => (includeUnreleased || s.released) && s.percentage !== null
  );

  return (
    <Paper sx={{ p: 2, borderRadius: 2, bgcolor: 'background.paper' }}>
      <Stack sx={{ mb: 2 }} spacing={0.5} direction="row" justifyContent="space-between" alignItems="center">
        <Box>
          <Typography variant="subtitle2" fontWeight={600}>
            {studentName}
          </Typography>
          <Stack direction="row" spacing={1}>
            {trendIcon(trend)}
            <Typography variant="caption" color="text.secondary">
              Trend: {trendLabel(trend)}
            </Typography>
          </Stack>
        </Box>
        {averagePercentage !== null && (
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h6" fontWeight={700}>
              {averagePercentage.toFixed(0)}%
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Average across {visibleScores.length} graded assignment(s)
            </Typography>
          </Box>
        )}
      </Stack>

      <Divider sx={{ mb: 1 }} />

      {visibleScores.length === 0 ? (
        <Box sx={{ py: 2, textAlign: 'center', color: 'text.secondary' }}>
          {includeUnreleased ? 'No graded submissions yet.' : 'No released grades yet.'}
        </Box>
      ) : (
        <Stack spacing={1}>
          {visibleScores.map((score) => (
            <Box key={score.assignmentId} sx={{ display: 'flex', alignItems: 'center', gap: 1, borderBottom: 1, borderColor: 'divider', pb: 0.5, mb: 0.5 }}>
              <Box sx={{ width: 52, flexShrink: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  {score.dueDate
                    ? new Date(score.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
                    : 'No due'}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ flexGrow: 1, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {score.assignmentTitle}
              </Typography>
              <Box sx={{ width: 55, flexShrink: 0, textAlign: 'right' }}>
                <LinearProgress
                  variant="determinate"
                  value={score.percentage ?? 0}
                  sx={{ height: 8, borderRadius: 2, '& .MuiLinearProgress-bar': { bgcolor: 'primary.main' } }}
                />
                <Typography variant="caption" fontWeight={600}>
                  {(score.percentage ?? 0).toFixed(0)}%
                </Typography>
              </Box>
            </Box>
          ))}
        </Stack>
      )}
    </Paper>
  );
};
