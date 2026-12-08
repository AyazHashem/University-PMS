import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  Collapse,
  Divider,
  IconButton,
  Link,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CampaignIcon from '@mui/icons-material/Campaign';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import DeleteIcon from '@mui/icons-material/Delete';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CommentIcon from '@mui/icons-material/Comment';
import SendIcon from '@mui/icons-material/Send';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { ClassroomPost, Comment, PostTypeValue } from '../../shared/types';
import { streamService } from './streamService';
import { openRouter } from '../ai/openRouterService';
import { checkExistingAnswersForQuery } from '../ai/studentAiService';
import type { SmartQueryCheckResult } from '../ai/types';
import { PostQuestionClustersPanel } from '../ai/components/PostQuestionClustersPanel';
import { formatRelative } from '../../shared/utils/date';
import { formatFileSize, getInitials } from '../../shared/utils/formatting';
import { Button, EmptyState, LoadingButton, Select, Skeleton } from '../../shared/components/ui';
import { FileUploader } from '../../shared/components/forms/FileUploader';

const PostComments: React.FC<{
  classroomId: string;
  postId: string;
  isTeacher: boolean;
}> = ({ classroomId, postId, isTeacher }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [comments, setComments] = useState<Comment[]>([]);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsub = streamService.subscribeComments(classroomId, postId, setComments);
    return () => unsub();
  }, [classroomId, postId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !content.trim()) return;
    setSubmitting(true);
    try {
      await streamService.addComment(classroomId, postId, {
        content,
        authorId: user.uid,
        authorName: user.displayName || 'User',
        authorRole: user.role || 'student',
      });
      setContent('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await streamService.deleteComment(classroomId, postId, commentId);
      toast.success('Comment deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete comment');
    }
  };

  return (
    <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
      <Stack spacing={1.25} sx={{ mb: 1.5 }}>
        {comments.map((comment) => {
          const canDelete = isTeacher || comment.authorId === user?.uid;
          return (
            <Stack
              key={comment.id}
              direction="row"
              spacing={1.25}
              alignItems="flex-start"
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={1.25} alignItems="flex-start">
                <Avatar sx={{ width: 28, height: 28, fontSize: 12 }}>
                  {getInitials(comment.authorName)}
                </Avatar>
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="caption" fontWeight={600}>
                      {comment.authorName}
                    </Typography>
                    <Chip
                      label={comment.authorRole === 'teacher' ? 'Instructor' : 'Student'}
                      size="small"
                      sx={{ height: 18, fontSize: '0.68rem' }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {formatRelative(comment.createdAt)}
                    </Typography>
                  </Stack>
                  <Typography variant="body2">{comment.content}</Typography>
                </Box>
              </Stack>
              {canDelete && (
                <IconButton size="small" onClick={() => { void handleDelete(comment.id); }}>
                  <DeleteIcon fontSize="inherit" />
                </IconButton>
              )}
            </Stack>
          );
        })}
      </Stack>

      <Box component="form" onSubmit={(e) => { void handleAdd(e); }} sx={{ display: 'flex', gap: 1 }}>
        <TextField
          size="small"
          fullWidth
          placeholder="Add a class comment..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <IconButton type="submit" color="primary" disabled={submitting || !content.trim()}>
          <SendIcon fontSize="small" />
        </IconButton>
      </Box>
    </Box>
  );
};

export const StreamPage: React.FC<{ classroomId?: string }> = ({
  classroomId: propClassroomId,
}) => {
  const params = useParams<{ classroomId: string }>();
  const classroomId = propClassroomId || params.classroomId;
  const { user } = useAuth();
  const { toast } = useToast();

  const isTeacher = user?.role === 'teacher';
  const [posts, setPosts] = useState<ClassroomPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [postType, setPostType] = useState<PostTypeValue>(isTeacher ? 'announcement' : 'query');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [creating, setCreating] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [checkingQuery, setCheckingQuery] = useState(false);
  const [smartQueryResult, setSmartQueryResult] = useState<SmartQueryCheckResult | null>(null);
  const [smartQueryError, setSmartQueryError] = useState<string | null>(null);
  const aiConfigured = openRouter.isConfigured();

  useEffect(() => {
    setPostType(isTeacher ? 'announcement' : 'query');
  }, [isTeacher]);

  useEffect(() => {
    if (!classroomId) return;
    setLoading(true);
    const unsub = streamService.subscribePosts(
      classroomId,
      (list) => {
        setPosts(list);
        setLoading(false);
      },
      (err) => {
        toast.error(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [classroomId, toast]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classroomId || !user) return;
    if (!title.trim() || !description.trim()) {
      toast.error('Please enter both a title and description');
      return;
    }
    if (postType === 'material' && files.length === 0) {
      toast.error('Please attach at least one file for a learning material');
      return;
    }

    setCreating(true);
    try {
      await streamService.createPost(classroomId, {
        type: postType,
        title,
        description,
        authorId: user.uid,
        authorName: user.displayName || 'User',
        authorRole: user.role || 'student',
        files,
      });
      setTitle('');
      setDescription('');
      setFiles([]);
      setSmartQueryResult(null);
      setSmartQueryError(null);
      toast.success('Post published to stream');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to publish post');
    } finally {
      setCreating(false);
    }
  };

  const handleCheckExistingAnswers = async () => {
    if (!classroomId) return;
    if (!title.trim() && !description.trim()) {
      toast.error('Enter your question title or details first');
      return;
    }

    setCheckingQuery(true);
    setSmartQueryError(null);
    setSmartQueryResult(null);
    try {
      const relevantPosts = posts.slice(0, 15);
      const streamContext = await Promise.all(
        relevantPosts.map(async (p) => {
          const postComments = await streamService.getComments(classroomId, p.id).catch(() => []);
          const teacherReplies = postComments
            .filter((c) => c.authorRole === 'teacher')
            .map((c) => c.content);
          return {
            postId: p.id,
            postTitle: p.title,
            postType: p.type,
            description: p.description,
            isResolved: p.isResolved,
            teacherReplies,
          };
        })
      );

      const result = await checkExistingAnswersForQuery(
        title.trim() || 'Student Question',
        description.trim() || title.trim(),
        streamContext
      );
      setSmartQueryResult(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to check existing answers';
      setSmartQueryError(msg);
      toast.error(msg);
    } finally {
      setCheckingQuery(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!classroomId || !window.confirm('Delete this post?')) return;
    try {
      await streamService.deletePost(classroomId, postId);
      toast.success('Post deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete post');
    }
  };

  const handleToggleResolved = async (post: ClassroomPost) => {
    if (!classroomId) return;
    try {
      await streamService.updatePost(classroomId, post.id, { isResolved: !post.isResolved });
      toast.success(post.isResolved ? 'Marked unresolved' : 'Query marked as resolved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update query');
    }
  };

  if (!classroomId) return null;

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={600} gutterBottom>
            {isTeacher ? 'Share with your class' : 'Ask a Question / Post Query'}
          </Typography>
          <Box component="form" onSubmit={(e) => { void handleCreatePost(e); }}>
            <Stack spacing={2}>
              {isTeacher && (
                <Select
                  label="Post Type"
                  value={postType}
                  onChange={(v) => setPostType(v as PostTypeValue)}
                  options={[
                    { label: 'Announcement', value: 'announcement' },
                    { label: 'Learning Material', value: 'material' },
                  ]}
                  sx={{ maxWidth: 260 }}
                />
              )}
              <TextField
                label={postType === 'query' ? 'Question Title' : 'Title'}
                size="small"
                fullWidth
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <TextField
                label={
                  postType === 'query'
                    ? 'Describe your question for the class...'
                    : 'Write details or instructions...'
                }
                multiline
                rows={3}
                size="small"
                fullWidth
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {isTeacher && (
                <FileUploader
                  selectedFiles={files}
                  onFilesSelected={(newFiles) => setFiles((prev) => [...prev, ...newFiles])}
                  onRemoveFile={(idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  onError={(msg) => toast.error(msg)}
                  label="Attach Slides / PDF / Documents"
                />
              )}
              {!isTeacher && smartQueryError && (
                <Alert severity="error">{smartQueryError}</Alert>
              )}

              {!isTeacher && smartQueryResult && (
                <Alert
                  severity={smartQueryResult.alreadyAnswered ? 'info' : 'success'}
                  onClose={() => setSmartQueryResult(null)}
                >
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                    {smartQueryResult.alreadyAnswered
                      ? 'This may already be answered in the classroom stream'
                      : 'No duplicate found — looks like a new question!'}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: smartQueryResult.matches.length > 0 ? 1 : 0 }}>
                    {smartQueryResult.summaryAnswer}
                  </Typography>
                  {smartQueryResult.matches.length > 0 && (
                    <Stack spacing={0.75} sx={{ mt: 1 }}>
                      {smartQueryResult.matches.map((m) => (
                        <Box
                          key={m.postId}
                          sx={{
                            p: 1,
                            borderRadius: 1,
                            bgcolor: 'background.paper',
                            border: '1px solid',
                            borderColor: 'divider',
                          }}
                        >
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Chip label={m.postType} size="small" variant="outlined" />
                            <Typography variant="caption" fontWeight={700}>
                              {m.postTitle}
                            </Typography>
                          </Stack>
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
                            {m.excerpt}
                          </Typography>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Alert>
              )}

              <Stack direction="row" spacing={1.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
                {!isTeacher && aiConfigured && (
                  <LoadingButton
                    type="button"
                    variant="outlined"
                    startIcon={<AutoAwesomeIcon />}
                    loading={checkingQuery}
                    disabled={!title.trim() && !description.trim()}
                    onClick={() => {
                      void handleCheckExistingAnswers();
                    }}
                  >
                    Check Existing Answers
                  </LoadingButton>
                )}
                <LoadingButton type="submit" variant="contained" loading={creating}>
                  {postType === 'query' ? 'Post Query' : 'Publish'}
                </LoadingButton>
              </Stack>
            </Stack>
          </Box>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent>
            <Skeleton height={80} />
            <Skeleton height={80} />
          </CardContent>
        </Card>
      ) : posts.length === 0 ? (
        <EmptyState
          title="No stream posts yet"
          description={
            isTeacher
              ? 'Publish an announcement or upload learning materials above.'
              : 'No announcements or queries yet. Start a discussion above!'
          }
        />
      ) : (
        posts.map((post) => {
          const canDelete = isTeacher || post.authorId === user?.uid;
          const icon =
            post.type === 'announcement' ? (
              <CampaignIcon color="primary" fontSize="small" />
            ) : post.type === 'material' ? (
              <FolderOpenIcon color="secondary" fontSize="small" />
            ) : (
              <HelpOutlineIcon color="warning" fontSize="small" />
            );

          return (
            <Card key={post.id}>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar sx={{ bgcolor: 'primary.main' }}>{getInitials(post.authorName)}</Avatar>
                    <Box>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                        <Typography variant="subtitle1" fontWeight={600}>
                          {post.title}
                        </Typography>
                        <Chip
                          icon={icon}
                          label={post.type.charAt(0).toUpperCase() + post.type.slice(1)}
                          size="small"
                          variant="outlined"
                        />
                        {post.type === 'query' && post.isResolved && (
                          <Chip
                            icon={<CheckCircleIcon />}
                            label="Resolved"
                            color="success"
                            size="small"
                          />
                        )}
                      </Stack>
                      <Typography variant="caption" color="text.secondary">
                        {post.authorName} • {formatRelative(post.createdAt)}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={0.5}>
                    {isTeacher && post.type === 'query' && (
                      <Tooltip title={post.isResolved ? 'Mark unresolved' : 'Mark resolved'}>
                        <IconButton
                          size="small"
                          color={post.isResolved ? 'success' : 'default'}
                          onClick={() => { void handleToggleResolved(post); }}
                        >
                          <CheckCircleIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {canDelete && (
                      <Tooltip title="Delete post">
                        <IconButton size="small" color="error" onClick={() => { void handleDeletePost(post.id); }}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                </Stack>

                <Typography variant="body1" sx={{ mt: 2, whiteSpace: 'pre-wrap' }}>
                  {post.description}
                </Typography>

                {post.attachments && post.attachments.length > 0 && (
                  <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
                    {post.attachments.map((att) => (
                      <Chip
                        key={att.id}
                        icon={<AttachFileIcon />}
                        label={`${att.name} (${formatFileSize(att.size)})`}
                        component={Link}
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        clickable
                        variant="outlined"
                      />
                    ))}
                  </Stack>
                )}

                {isTeacher && (post.type === 'announcement' || post.type === 'material') && (
                  <PostQuestionClustersPanel classroomId={classroomId} post={post} />
                )}

                <Divider sx={{ mt: 2 }} />
                <Box sx={{ mt: 1 }}>
                  <Button
                    size="small"
                    variant="text"
                    startIcon={<CommentIcon />}
                    onClick={() =>
                      setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                    }
                  >
                    {expandedComments[post.id] ? 'Hide Comments' : 'Comments'}
                  </Button>
                </Box>

                <Collapse in={Boolean(expandedComments[post.id])} unmountOnExit>
                  <PostComments classroomId={classroomId} postId={post.id} isTeacher={isTeacher} />
                </Collapse>
              </CardContent>
            </Card>
          );
        })
      )}
    </Stack>
  );
};
