import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Stack, TextField, Typography } from '@mui/material';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { Classroom, Course, Section } from '../../shared/types';
import { courseService } from '../course/services/courseService';
import { generateJoinCode } from '../../shared/utils/formatting';
import { Button, LoadingButton, Select } from '../../shared/components/ui';

export interface ClassroomFormProps {
  onSave: (classroom: Classroom) => void;
  onClose: () => void;
  initialSectionId?: string;
}

export const ClassroomForm: React.FC<ClassroomFormProps> = ({
  onSave,
  onClose,
  initialSectionId,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [existingClassrooms, setExistingClassrooms] = useState<Classroom[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState(initialSectionId || '');
  const [description, setDescription] = useState('');
  const [joinCode, setJoinCode] = useState(() => generateJoinCode(8));
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    setLoadingData(true);
    Promise.all([
      courseService.getCoursesByTeacher(user.uid),
      courseService.getSectionsByTeacher(user.uid),
      courseService.getClassroomsByTeacher(user.uid),
    ])
      .then(([courseList, sectionList, classroomList]) => {
        setCourses(courseList);
        setSections(sectionList);
        setExistingClassrooms(classroomList);
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load sections'))
      .finally(() => setLoadingData(false));
  }, [user?.uid, toast]);

  const availableSections = useMemo(() => {
    const usedSectionIds = new Set(existingClassrooms.map((c) => c.sectionId));
    return sections.filter((s) => !usedSectionIds.has(s.id));
  }, [sections, existingClassrooms]);

  const selectedSection = useMemo(
    () => availableSections.find((s) => s.id === selectedSectionId) || null,
    [availableSections, selectedSectionId]
  );

  const selectedCourse = useMemo(
    () => (selectedSection ? courses.find((c) => c.id === selectedSection.courseId) || null : null),
    [selectedSection, courses]
  );

  const generatedName =
    selectedCourse && selectedSection
      ? `${selectedCourse.code}-${selectedSection.code} ${selectedSection.semester}`
      : '';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedSection || !selectedCourse) {
      toast.error('Please select a section');
      return;
    }

    setSaving(true);
    try {
      const created = await courseService.createClassroomFromSection({
        section: selectedSection,
        course: selectedCourse,
        teacherId: user.uid,
        teacherName: user.displayName || 'Instructor',
        description,
        customJoinCode: joinCode,
      });
      toast.success(`Classroom "${created.name}" created`);
      onSave(created);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create classroom');
    } finally {
      setSaving(false);
    }
  };

  if (loadingData) {
    return <Typography variant="body2">Loading your courses and sections...</Typography>;
  }

  if (availableSections.length === 0) {
    return (
      <Stack spacing={2}>
        <Alert severity="info">
          {sections.length === 0
            ? 'You need to create a course and a section first before creating a classroom.'
            : 'All of your existing sections already have classrooms. Create a new section under Courses to add another classroom.'}
        </Alert>
        <Box display="flex" justifyContent="flex-end">
          <Button variant="outlined" onClick={onClose}>
            Close
          </Button>
        </Box>
      </Stack>
    );
  }

  return (
    <Box component="form" onSubmit={(e) => { void handleSave(e); }}>
      <Stack spacing={2} sx={{ pt: 0.5 }}>
        <Select
          label="Course Section"
          value={selectedSectionId}
          onChange={setSelectedSectionId}
          options={availableSections.map((s) => {
            const c = courses.find((course) => course.id === s.courseId);
            return {
              value: s.id,
              label: `${c?.code || 'Course'} - Section ${s.code} (${s.semester})`,
            };
          })}
        />
        <TextField
          label="Classroom Name (auto-generated)"
          value={generatedName}
          size="small"
          disabled
          helperText="Generated from Course Code, Section Code, and Semester"
        />
        <TextField
          label="Join Code"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          size="small"
          inputProps={{ maxLength: 12 }}
          required
        />
        <TextField
          label="Description (optional)"
          multiline
          rows={2}
          size="small"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button variant="text" onClick={onClose}>
            Cancel
          </Button>
          <LoadingButton
            type="submit"
            variant="contained"
            loading={saving}
            disabled={!selectedSectionId}
          >
            Create Classroom
          </LoadingButton>
        </Stack>
      </Stack>
    </Box>
  );
};
