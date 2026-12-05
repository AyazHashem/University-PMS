import React from 'react';
import type { AvatarProps } from '@mui/material';
import { Avatar as MuiAvatar } from '@mui/material';

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(({ sx, ...props }, ref) => (
  <MuiAvatar ref={ref} sx={sx} {...props} />
));
Avatar.displayName = 'Avatar';
