import React from 'react';
import type { ButtonProps as MuiButtonProps } from '@mui/material';
import { Button as MuiButton } from '@mui/material';

export interface ButtonProps extends Omit<MuiButtonProps, 'variant'> {
  variant?: 'contained' | 'outlined' | 'text' | 'destructive' | 'outline';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, variant = 'contained', color, sx, ...props }, ref) => {
    const resolvedVariant: MuiButtonProps['variant'] =
      variant === 'destructive'
        ? 'contained'
        : variant === 'outline'
        ? 'outlined'
        : variant;
    const resolvedColor: MuiButtonProps['color'] =
      variant === 'destructive' ? 'error' : color;

    return (
      <MuiButton ref={ref} variant={resolvedVariant} color={resolvedColor} sx={sx} {...props}>
        {children}
      </MuiButton>
    );
  }
);
Button.displayName = 'Button';
