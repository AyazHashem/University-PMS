import React from 'react';
import type { ChipProps } from '@mui/material';
import { Chip as MuiChip } from '@mui/material';

export const Chip = React.forwardRef<HTMLDivElement, ChipProps>(({ sx, ...props }, ref) => (
  <MuiChip ref={ref} sx={sx} {...props} />
));
Chip.displayName = 'Chip';
