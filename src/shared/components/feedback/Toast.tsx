import React from 'react';
import type { AlertColor } from '@mui/material';
import { Snackbar, Alert as MuiAlert } from '@mui/material';

export interface ToastProps {
  open?: boolean;
  message: string;
  severity?: AlertColor;
  autoHideDuration?: number;
  onClose?: () => void;
}

export const Toast: React.FC<ToastProps> = ({
  open = true,
  message,
  severity = 'info',
  autoHideDuration = 4000,
  onClose,
}) => (
  <Snackbar
    open={open}
    autoHideDuration={autoHideDuration}
    onClose={onClose}
    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
  >
    <MuiAlert onClose={onClose} severity={severity} variant="filled" sx={{ width: '100%' }}>
      {message}
    </MuiAlert>
  </Snackbar>
);
