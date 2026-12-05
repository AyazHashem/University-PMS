/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useCallback, useContext, useState } from 'react';
import type { AlertColor } from '@mui/material';
import { Snackbar, Alert } from '@mui/material';

interface ToastState {
  id: number;
  message: string;
  severity: AlertColor;
  open: boolean;
}

export interface ToastCallable {
  (message: string, severity?: AlertColor): void;
  toast: (message: string, severity?: AlertColor) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
}

interface ToastContextValue {
  showToast: (message: string, severity?: AlertColor) => void;
  dismiss: () => void;
  toast: ToastCallable;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const useToastContext = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
};

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<ToastState>({
    id: 0,
    message: '',
    severity: 'info',
    open: false,
  });

  const showToast = useCallback((message: string, severity: AlertColor = 'info') => {
    setState((prev) => ({
      id: prev.id + 1,
      message,
      severity,
      open: true,
    }));
  }, []);

  const dismiss = useCallback(() => {
    setState((prev) => ({ ...prev, open: false }));
  }, []);

  const toastCallable = React.useMemo(() => {
    const fn = ((message: string, severity: AlertColor = 'info') => {
      showToast(message, severity);
    }) as ToastCallable;
    fn.toast = (message: string, severity: AlertColor = 'info') => showToast(message, severity);
    fn.success = (message: string) => showToast(message, 'success');
    fn.error = (message: string) => showToast(message, 'error');
    fn.info = (message: string) => showToast(message, 'info');
    fn.warning = (message: string) => showToast(message, 'warning');
    return fn;
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, dismiss, toast: toastCallable }}>
      {children}
      <Snackbar
        key={state.id}
        open={state.open}
        autoHideDuration={4500}
        onClose={dismiss}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={dismiss} severity={state.severity} variant="filled" sx={{ width: '100%' }}>
          {state.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
};
