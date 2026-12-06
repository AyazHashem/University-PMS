import React from 'react';
import {
  Box,
  Stack,
  Typography,
  Chip,
  LinearProgress,
  Paper,
} from '@mui/material';
import type { ChipProps } from '@mui/material';
import type { ScoreBucket } from '../types';

interface ScoreDistributionChartProps {
  distribution: ScoreBucket[];
  maxPoints: number | null;
  assignmentTitle: string;
}

const bucketBarColor = (range: string): string => {
  switch (range) {
    case '90-100': return 'success.main';
    case '80-89': return 'success.light';
    case '70-79': return 'warning.light';
    case '60-69': return 'warning.main';
    case '50-59': return 'error.light';
    case 'Below 50': return 'error.main';
    default: return 'grey.400';
  }
};

const bucketChipColor = (range: string): ChipProps['color'] => {
  switch (range) {
    case '90-100':
    case '80-89':
      return 'success';
    case '70-79':
    case '60-69':
      return 'warning';
    case '50-59':
    case 'Below 50':
      return 'error';
    default:
      return 'default';
  }
};

export const ScoreDistributionChart: React.FC<ScoreDistributionChartProps> = ({
  distribution,
  maxPoints,
  assignmentTitle,
}) => {
  const total = distribution.reduce((sum, b) => sum + b.count, 0);

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'background.paper' }}>
      <Stack sx={{ mb: 2 }} spacing={0.5}>
        <Typography variant="subtitle2" fontWeight={600}>
          Score Distribution — {assignmentTitle}
        </Typography>
        {maxPoints !== null && maxPoints > 0 && (
          <Typography variant="caption" color="text.secondary">
            Max points: {maxPoints} | Graded students: {total}
          </Typography>
        )}
      </Stack>

      <Stack spacing={1.25}>
        {distribution.map((bucket) => {
          const percentage = total > 0 ? (bucket.count / total) * 100 : 0;
          return (
            <Box key={bucket.range} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 64, flexShrink: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  {bucket.range}
                </Typography>
              </Box>
              <Box sx={{ flexGrow: 1, height: 20, bgcolor: 'action.hover', borderRadius: 1, overflow: 'hidden' }}>
                <LinearProgress
                  variant="determinate"
                  value={percentage}
                  sx={{
                    height: '100%',
                    borderRadius: 1,
                    bgcolor: 'transparent',
                    '& .MuiLinearProgress-bar': { bgcolor: bucketBarColor(bucket.range) },
                  }}
                />
              </Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ width: 64, textAlign: 'right', flexShrink: 0 }}>
                {bucket.count} ({percentage.toFixed(0)}%)
              </Typography>
            </Box>
          );
        })}
      </Stack>

      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}>
        {distribution.map((bucket) => (
          <Chip
            key={bucket.range}
            label={`${bucket.range}: ${bucket.count}`}
            size="small"
            color={bucketChipColor(bucket.range)}
            variant="outlined"
          />
        ))}
      </Stack>
    </Paper>
  );
};
