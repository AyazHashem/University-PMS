import React from 'react';
import type { CardProps } from '@mui/material';
import { Card as MuiCard } from '@mui/material';

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ children, sx, elevation = 1, ...props }, ref) => (
    <MuiCard ref={ref} elevation={elevation} sx={{ width: '100%', p: 2, ...sx }} {...props}>
      {children}
    </MuiCard>
  )
);
Card.displayName = 'Card';
