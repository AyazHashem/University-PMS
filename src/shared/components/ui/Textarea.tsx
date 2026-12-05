import React from 'react';
import type { TextFieldProps } from '@mui/material';
import { TextField } from '@mui/material';

export type TextareaProps = TextFieldProps;

export const Textarea = React.forwardRef<HTMLDivElement, TextareaProps>(
  ({ rows = 3, fullWidth = true, variant = 'outlined', size = 'small', ...props }, ref) => (
    <TextField
      ref={ref}
      multiline
      rows={rows}
      fullWidth={fullWidth}
      variant={variant}
      size={size}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';
