import React, { useEffect, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import { authService } from '../auth/authService';
import { storageSvc } from '../../shared/services/storage';
import { getInitials } from '../../shared/utils/formatting';
import { LoadingButton } from '../../shared/components/ui';

export const ProfilePage: React.FC = () => {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (user?.displayName) {
      setDisplayName(user.displayName);
    }
  }, [user?.displayName]);

  if (!user) return null;

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error('Display name cannot be empty');
      return;
    }
    setSaving(true);
    try {
      await authService.updateDisplayName(user.uid, displayName.trim());
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    setUploading(true);
    try {
      const url = await storageSvc.uploadFile(`users/${user.uid}/avatar`, file);
      await authService.updatePhotoUrl(user.uid, url);
      toast.success('Avatar updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload avatar');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <Box maxWidth="md" mx="auto">
      <Typography variant="h4" fontWeight={700} gutterBottom>
        My Profile
      </Typography>
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems="center" sx={{ mb: 3 }}>
            <Avatar src={user.photoURL} sx={{ width: 80, height: 80, fontSize: 28 }}>
              {getInitials(user.displayName)}
            </Avatar>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                <Typography variant="h6" fontWeight={600}>
                  {user.displayName}
                </Typography>
                <Chip
                  label={user.role === 'teacher' ? 'Teacher' : 'Student'}
                  color={user.role === 'teacher' ? 'primary' : 'secondary'}
                  size="small"
                />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                {user.email}
              </Typography>
              <Button
                component="label"
                variant="outlined"
                size="small"
                startIcon={<PhotoCameraIcon />}
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : 'Change Avatar'}
                <input type="file" hidden accept="image/*" onChange={(e) => { void handleAvatarChange(e); }} />
              </Button>
            </Box>
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Box component="form" onSubmit={(e) => { void handleSaveName(e); }}>
            <Stack spacing={2} maxWidth="sm">
              <TextField
                label="Full Name"
                size="small"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <TextField label="Email" size="small" value={user.email} disabled />
              <Box>
                <LoadingButton type="submit" variant="contained" loading={saving}>
                  Save Changes
                </LoadingButton>
              </Box>
            </Stack>
          </Box>

          {profile && (
            <>
              <Divider sx={{ my: 3 }} />
              <Typography variant="subtitle2" color="text.secondary">
                {user.role === 'teacher'
                  ? `Taught Courses: ${profile.taughtCourseIds?.length ?? 0}`
                  : `Enrolled Sections: ${profile.enrolledSectionIds?.length ?? 0}`}
              </Typography>
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};
