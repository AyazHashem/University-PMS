import React, { useState } from 'react';
import { Box, Stack, TextField } from '@mui/material';
import { useAuth } from '../../shared/hooks/useAuth';
import { useToast } from '../../shared/hooks/useToast';
import type { Section } from '../../shared/types';
import { courseService } from './services/courseService';
import { Button, LoadingButton } from '../../shared/components/ui';

export interface SectionFormProps {
  courseId: string;
  courseCode?: string;
  onSave: (section: Section) => void;
  onCancel?: () => void;
  initialValues?: Section;
}

export const SectionForm: React.FC<SectionFormProps> = ({
  courseId,
  courseCode,
  onSave,
  onCancel,
  initialValues,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: initialValues?.code || '',
    name: initialValues?.name || '',
    semester: initialValues?.semester || '',
    year: initialValues?.year || new Date().getFullYear(),
    maxStudents: initialValues?.maxStudents ? String(initialValues.maxStudents) : '',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    if (!form.code.trim() || !form.semester.trim()) {
      toast.error('Section code and semester are required');
      return;
    }

    setSaving(true);
    try {
      if (initialValues) {
        await courseService.updateSection(initialValues.id, {
          code: form.code.trim().toUpperCase(),
          name: form.name.trim() || undefined,
          semester: form.semester.trim(),
          year: Number(form.year) || new Date().getFullYear(),
          maxStudents: form.maxStudents ? Number(form.maxStudents) : undefined,
        });
        toast.success('Section updated');
        onSave({
          ...initialValues,
          code: form.code.trim().toUpperCase(),
          name: form.name.trim() || undefined,
          semester: form.semester.trim(),
          year: Number(form.year) || new Date().getFullYear(),
        });
      } else {
        const created = await courseService.createSection({
          courseId,
          courseCode,
          code: form.code,
          name: form.name || undefined,
          semester: form.semester,
          year: Number(form.year) || new Date().getFullYear(),
          teacherIds: [user.uid],
          maxStudents: form.maxStudents ? Number(form.maxStudents) : undefined,
        });
        toast.success('Section created');
        onSave(created);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save section');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box component="form" onSubmit={(e) => { void handleSave(e); }}>
      <Stack spacing={2} sx={{ pt: 0.5 }}>
        <TextField
          label="Section Code"
          placeholder="e.g., A"
          size="small"
          required
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value })}
        />
        <TextField
          label="Section Name (optional)"
          placeholder="e.g., Morning Section"
          size="small"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <TextField
          label="Semester"
          placeholder="e.g., Fall 2026"
          size="small"
          required
          value={form.semester}
          onChange={(e) => setForm({ ...form, semester: e.target.value })}
        />
        <TextField
          label="Year"
          type="number"
          size="small"
          required
          value={form.year}
          onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
        />
        <TextField
          label="Max Students (optional)"
          type="number"
          size="small"
          value={form.maxStudents}
          onChange={(e) => setForm({ ...form, maxStudents: e.target.value })}
        />
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          {onCancel && (
            <Button variant="text" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <LoadingButton type="submit" variant="contained" loading={saving}>
            {initialValues ? 'Update Section' : 'Save Section'}
          </LoadingButton>
        </Stack>
      </Stack>
    </Box>
  );
};
