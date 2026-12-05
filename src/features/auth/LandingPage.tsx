import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import AssignmentIcon from '@mui/icons-material/Assignment';
import ForumIcon from '@mui/icons-material/Forum';
import GradingIcon from '@mui/icons-material/Grading';
import { useAuth } from '../../shared/hooks/useAuth';

export const LandingPage: React.FC = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (!loading && user) {
    if (user.role === 'teacher') return <Navigate to="/teacher/dashboard" replace />;
    if (user.role === 'student') return <Navigate to="/student/dashboard" replace />;
    return <Navigate to="/role-select" replace />;
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 8 }}>
      <Container maxWidth="lg">
        <Stack spacing={4} alignItems="center" textAlign="center" sx={{ mb: 8 }}>
          <Box
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              display: 'inline-flex',
            }}
          >
            <SchoolIcon sx={{ fontSize: 44 }} />
          </Box>
          <Typography variant="h1" component="h1" sx={{ maxWidth: 720 }}>
            University Project Management System
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 640, fontWeight: 400 }}>
            A streamlined, Google Classroom-inspired platform for university courses, sections,
            announcements, assignments, submissions, and grading.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button variant="contained" size="large" onClick={() => navigate('/signup')}>
              Get Started
            </Button>
            <Button variant="outlined" size="large" onClick={() => navigate('/login')}>
              Sign In
            </Button>
          </Stack>
        </Stack>

        <Grid container spacing={3}>
          {[
            {
              icon: <SchoolIcon color="primary" fontSize="large" />,
              title: 'Courses & Sections',
              desc: 'Instructors organize courses into sections with unique join codes; students enroll in one section per course.',
            },
            {
              icon: <ForumIcon color="primary" fontSize="large" />,
              title: 'Classroom Stream',
              desc: 'Share announcements, distribute learning materials, post student queries, and discuss in real time.',
            },
            {
              icon: <AssignmentIcon color="primary" fontSize="large" />,
              title: 'Assignments, Quizzes & Exams',
              desc: 'Support homework, projects, MCQs, and written questions with strict backend deadline enforcement.',
            },
            {
              icon: <GradingIcon color="primary" fontSize="large" />,
              title: 'Grading & Private Feedback',
              desc: 'Question-level grading with audit history, controlled grade release, and private student-instructor threads.',
            },
          ].map((item) => (
            <Grid item xs={12} sm={6} md={3} key={item.title}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Box sx={{ mb: 1.5 }}>{item.icon}</Box>
                  <Typography variant="h6" gutterBottom fontWeight={600}>
                    {item.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {item.desc}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};
