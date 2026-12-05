import React from 'react';
import { Box, Container, Typography, Alert } from '@mui/material';
import { isFirebaseConfigured } from '../../firebase/config';

export const FirebaseProvider = ({ children }: { children: React.ReactNode }) => {
  if (!isFirebaseConfigured) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          Firebase environment variables are missing.
        </Alert>
        <Box>
          <Typography variant="h6" gutterBottom>
            Configuration Required
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Please configure <code>.env.local</code> with your Firebase project credentials before running the app.
          </Typography>
        </Box>
      </Container>
    );
  }

  return <>{children}</>;
};
