import React, { useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import RefreshIcon from '@mui/icons-material/Refresh';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import type { ClassroomPost } from '../../../shared/types';
import { streamService } from '../../stream/streamService';
import { clusterPostQuestions } from '../teacherAiService';
import { openRouter } from '../openRouterService';
import { useToast } from '../../../shared/hooks/useToast';
import type { PostQuestionClustersResult, QuestionCluster } from '../types';

interface PostQuestionClustersPanelProps {
  classroomId: string;
  post: ClassroomPost;
}

export const PostQuestionClustersPanel: React.FC<PostQuestionClustersPanelProps> = ({
  classroomId,
  post,
}) => {
  const { toast } = useToast();
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localResult, setLocalResult] = useState<PostQuestionClustersResult | null>(null);

  const isConfigured = openRouter.isConfigured();
  const result: PostQuestionClustersResult | null = localResult ?? post.aiQuestionClusters ?? null;

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setError(null);
    try {
      const allComments = await streamService.getComments(classroomId, post.id);
      const studentComments = allComments
        .filter((c) => c.authorRole === 'student')
        .map((c) => ({
          id: c.id,
          authorName: c.authorName,
          content: c.content,
        }));

      if (studentComments.length === 0) {
        toast.info('No student comments on this post to analyze yet.');
        setAnalyzing(false);
        return;
      }

      const clustered = await clusterPostQuestions(
        post.title,
        post.description,
        studentComments
      );

      setLocalResult(clustered);
      await streamService.updatePost(classroomId, post.id, {
        aiQuestionClusters: clustered,
      });
      toast.success(
        `Grouped ${studentComments.length} student comment(s) into ${clustered.clusters.length} common question(s)`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze student questions';
      setError(msg);
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCopyCluster = async (cluster: QuestionCluster) => {
    const text = [
      `Common Question: ${cluster.title} [${cluster.tag}] (${cluster.count} student${cluster.count === 1 ? '' : 's'})`,
      ...cluster.comments.map(
        (c) =>
          `- ${c.authorName}: "${c.content}"${c.extraContext ? ` (${c.extraContext})` : ''}`
      ),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied grouped questions to clipboard');
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

  if (!isConfigured) {
    return null;
  }

  return (
    <Box
      sx={{
        mt: 1.5,
        p: 1.5,
        borderRadius: 2,
        bgcolor: 'action.hover',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={1}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <AutoAwesomeIcon color="primary" fontSize="small" />
          <Typography variant="subtitle2" fontWeight={700}>
            Common Student Questions (AI)
          </Typography>
          {result && (
            <Typography variant="caption" color="text.secondary">
              • {result.analyzedCommentCount} comment(s) analyzed
            </Typography>
          )}
        </Stack>

        <Button
          size="small"
          variant={result ? 'text' : 'outlined'}
          startIcon={
            analyzing ? (
              <CircularProgress size={14} color="inherit" />
            ) : result ? (
              <RefreshIcon fontSize="small" />
            ) : (
              <AutoAwesomeIcon fontSize="small" />
            )
          }
          disabled={analyzing}
          onClick={() => {
            void handleAnalyze();
          }}
        >
          {analyzing ? 'Analyzing...' : result ? 'Refresh Analysis' : 'Analyze Questions'}
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      )}

      {result && result.clusters.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          No distinct student questions were found in the comments on this post.
        </Typography>
      )}

      {result && result.clusters.length > 0 && (
        <Stack spacing={1} sx={{ mt: 1.5 }}>
          {result.clusters.map((cluster) => (
            <Accordion
              key={cluster.id}
              disableGutters
              elevation={0}
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '8px !important',
                '&:before': { display: 'none' },
              }}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  flexWrap="wrap"
                  useFlexGap
                  sx={{ width: '100%', pr: 1 }}
                >
                  <QuestionAnswerIcon fontSize="small" color="action" />
                  <Typography variant="body2" fontWeight={600} sx={{ flexGrow: 1 }}>
                    {cluster.title}
                  </Typography>
                  <Chip label={cluster.tag} size="small" variant="outlined" />
                  <Chip
                    label={`${cluster.count} ${cluster.count === 1 ? 'student' : 'students'}`}
                    size="small"
                    color="primary"
                  />
                </Stack>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <Stack spacing={1}>
                  <Box display="flex" justifyContent="flex-end">
                    <Tooltip title="Copy cluster summary & exact questions">
                      <IconButton
                        size="small"
                        onClick={() => {
                          void handleCopyCluster(cluster);
                        }}
                      >
                        <ContentCopyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                  {cluster.comments.map((c) => (
                    <Box
                      key={c.commentId}
                      sx={{
                        p: 1.25,
                        borderRadius: 1.5,
                        bgcolor: 'background.default',
                        borderLeft: '3px solid',
                        borderColor: c.extraContext ? 'warning.main' : 'primary.main',
                      }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                        <Typography variant="caption" fontWeight={700}>
                          {c.authorName}
                        </Typography>
                        {c.extraContext && (
                          <Chip
                            label={c.extraContext}
                            size="small"
                            color="warning"
                            variant="outlined"
                            sx={{ height: 20, fontSize: '0.7rem' }}
                          />
                        )}
                      </Stack>
                      <Typography variant="body2" sx={{ mt: 0.25 }}>
                        &ldquo;{c.content}&rdquo;
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </AccordionDetails>
            </Accordion>
          ))}
        </Stack>
      )}
    </Box>
  );
};
