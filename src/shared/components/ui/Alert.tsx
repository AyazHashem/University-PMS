import React from 'react';
import type { AlertProps as MuiAlertProps} from '@mui/material';
import { Alert as MuiAlert, AlertTitle } from '@mui/material';

export interface AlertProps extends MuiAlertProps {
  title?: string;
  message?: string;
}

export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ title, message, children, sx, ...props }, ref) => (
    <MuiAlert ref={ref} sx={{ borderRadius: 2, ...sx }} {...props}>
      {title && <AlertTitle>{title}</AlertTitle>}
      {message || children}
    </MuiAlert>
  )
);
Alert.displayName = 'Alert';
