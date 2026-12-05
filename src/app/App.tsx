import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { ErrorBoundary } from '../shared/components/feedback/ErrorBoundary';
import { ToastProvider } from '../shared/components/feedback/ToastProvider';
import { AuthProvider } from './providers/AuthProvider';
import { FirebaseProvider } from './providers/FirebaseProvider';
import { QueryProvider } from './providers/QueryProvider';
import { ThemeProvider } from './providers/ThemeProvider';
import { router } from './routes';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <FirebaseProvider>
          <QueryProvider>
            <ToastProvider>
              <AuthProvider>
                <RouterProvider router={router} />
              </AuthProvider>
            </ToastProvider>
          </QueryProvider>
        </FirebaseProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};
