'use client';

import { useState, type FormEvent } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { api, getErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import type { Course, Difficulty } from '@/types';

interface CourseFormModalProps {
  open: boolean;
  course?: Course | null;
  onClose: () => void;
  onSaved: (course: Course, isNew: boolean) => void;
}

export function CourseFormModal({ open, course, onClose, onSaved }: CourseFormModalProps) {
  const toast = useToast();
  const isEditing = Boolean(course);

  const [title, setTitle] = useState(course?.title ?? '');
  const [description, setDescription] = useState(course?.description ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty>(course?.difficulty ?? 'medium');
  const [isPublished, setIsPublished] = useState<boolean>(course?.is_published ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Course title is required.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        difficulty,
        is_published: isPublished,
      };
      const saved = isEditing && course
        ? await api.courses.update(course.id, payload)
        : await api.courses.create(payload);
      toast.success(
        isEditing ? 'Course updated' : 'Course created',
        `"${saved.title}" has been saved.`
      );
      onSaved(saved, !isEditing);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save course.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Course' : 'Create Course'}
      description="Configure course metadata, difficulty level, and publishing status."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="course-form" isLoading={saving}>
            {isEditing ? 'Save Changes' : 'Create Course'}
          </Button>
        </>
      }
    >
      <form id="course-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Course Title"
          required
          placeholder="e.g., Python Foundations & Adaptive Debugging"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Textarea
          label="Description"
          placeholder="Describe learning objectives, core topics, and prerequisites..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
        />
        <Select
          label="Difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as Difficulty)}
          options={[
            { value: 'easy', label: 'Easy' },
            { value: 'medium', label: 'Medium' },
            { value: 'hard', label: 'Hard' },
          ]}
        />
        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm dark:border-slate-800 dark:bg-slate-950/60">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <div>
            <p className="font-medium text-slate-900 dark:text-slate-100">Publish immediately</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Published courses are visible to students and educators for batch assignment.
            </p>
          </div>
        </label>
        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
