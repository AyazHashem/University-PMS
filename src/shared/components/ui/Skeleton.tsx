import React from 'react';
import type { SkeletonProps as MuiSkeletonProps } from '@mui/material';
import { Skeleton as MuiSkeleton } from '@mui/material';

export const Skeleton: React.FC<MuiSkeletonProps> = ({ sx, ...props }) => (
  <MuiSkeleton sx={{ my: 0.5, ...sx }} {...props} />
);
