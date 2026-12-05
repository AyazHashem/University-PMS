import React from 'react';
import type { TextFieldProps } from '@mui/material';
import { TextField } from '@mui/material';

export type InputProps = TextFieldProps;

export const Input = React.forwardRef<HTMLDivElement, InputProps>(
  ({ fullWidth = true, size = 'small', variant = 'outlined', sx, ...props }, ref) => (
    <TextField
      ref={ref}
      fullWidth={fullWidth}
      size={size}
      variant={variant}
      sx={sx}
      {...props}
    />
  )
);
Input.displayName = 'Input';
