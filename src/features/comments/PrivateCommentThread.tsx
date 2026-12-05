import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import {
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import SendIcon from '@mui/icons-material/Send';
import { db } from '../../firebase/config';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { PrivateComment } from '../../shared/types';
import { formatRelative } from '../../shared/utils/date';
import { getInitials } from '../../shared/utils/formatting';

export interface PrivateCommentThreadProps {
  classroomId: string;
  assignmentId: string;
  submissionId: string;
}

export const PrivateCommentThread: React.FC<PrivateCommentThreadProps> = ({
  classroomId,
  assignmentId,
  submissionId,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [comments, setComments] = useState<PrivateComment[]>([]);
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!classroomId || !assignmentId || !submissionId) return;
    const col = collection(
      db,
      'classrooms',
      classroomId,
      'assignments',
      assignmentId,
      'submissions',
      submissionId,
      'comments'
    );
    const q = query(col, orderBy('createdAt', 'asc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setComments(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PrivateComment, 'id'>) }))
        );
      },
      (err) => {
        toast.error(err.message || 'Unable to load private comments');
      }
    );
    return () => unsub();
  }, [classroomId, assignmentId, submissionId, toast]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !content.trim()) return;
    setSending(true);
    try {
      const col = collection(
        db,
        'classrooms',
        classroomId,
        'assignments',
        assignmentId,
        'submissions',
        submissionId,
        'comments'
      );
      await addDoc(col, {
        submissionId,
        assignmentId,
        classroomId,
        authorId: user.uid,
        authorName: user.displayName || 'User',
        authorRole: user.role || 'student',
        content: content.trim(),
        createdAt: serverTimestamp(),
      });
      setContent('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send private comment');
    } finally {
      setSending(false);
    }
  };

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
          <LockIcon fontSize="small" color="action" />
          <Typography variant="subtitle1" fontWeight={600}>
            Private Comments
          </Typography>
          <Chip label="Student & Instructor Only" size="small" variant="outlined" />
        </Stack>

        {comments.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            No private comments yet. Messages here are only visible to the student and instructor.
          </Typography>
        ) : (
          <Stack spacing={1.5} sx={{ mb: 2, maxHeight: 300, overflowY: 'auto' }}>
            {comments.map((c) => (
              <Stack key={c.id} direction="row" spacing={1.25} alignItems="flex-start">
                <Avatar sx={{ width: 28, height: 28, fontSize: 12 }}>
                  {getInitials(c.authorName)}
                </Avatar>
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="caption" fontWeight={600}>
                      {c.authorName}
                    </Typography>
                    <Chip
                      label={c.authorRole === 'teacher' ? 'Instructor' : 'Student'}
                      size="small"
                      sx={{ height: 18, fontSize: '0.68rem' }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {formatRelative(c.createdAt)}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                    {c.content}
                  </Typography>
                </Box>
              </Stack>
            ))}
          </Stack>
        )}

        <Box component="form" onSubmit={(e) => { void handleSend(e); }} sx={{ display: 'flex', gap: 1 }}>
          <TextField
            size="small"
            fullWidth
            placeholder="Write a private message..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <IconButton type="submit" color="primary" disabled={sending || !content.trim()}>
            <SendIcon fontSize="small" />
          </IconButton>
        </Box>
      </CardContent>
    </Card>
  );
};
