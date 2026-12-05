import React from 'react';
import { CircularProgress } from '@mui/material';
import type { ButtonProps } from './Button';
import { Button } from './Button';

export interface LoadingButtonProps extends ButtonProps {
  loading?: boolean;
}

export const LoadingButton = React.forwardRef<HTMLButtonElement, LoadingButtonProps>(
  ({ children, loading = false, disabled, startIcon, ...props }, ref) => (
    <Button
      ref={ref}
      disabled={loading || disabled}
      startIcon={loading ? <CircularProgress size={16} color="inherit" /> : startIcon}
      {...props}
    >
      {children}
    </Button>
  )
);
LoadingButton.displayName = 'LoadingButton';
