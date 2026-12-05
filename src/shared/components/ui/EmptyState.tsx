import React from 'react';
import { Box, Typography, Button } from '@mui/material';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <Box
    sx={{
      px: 3,
      py: 6,
      textAlign: 'center',
      borderRadius: 2,
      border: '1px dashed',
      borderColor: 'divider',
    }}
  >
    {icon && <Box sx={{ mb: 2, color: 'text.secondary' }}>{icon}</Box>}
    <Typography variant="h6" gutterBottom>
      {title}
    </Typography>
    {description && (
      <Typography variant="body2" color="text.secondary" sx={{ mb: action ? 2.5 : 0 }}>
        {description}
      </Typography>
    )}
    {action && (
      <Button variant="contained" onClick={action.onClick}>
        {action.label}
      </Button>
    )}
  </Box>
);
