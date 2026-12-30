'use client';

import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { CodeEditorPanel } from '@/components/domain/CodeWorkspace';
import { api, getErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import type { Course, Difficulty, LabProblem, LabTestCase } from '@/types';

interface LabFormModalProps {
  open: boolean;
  lab?: LabProblem | null;
  courses: Course[];
  onClose: () => void;
  onSaved: (lab: LabProblem, isNew: boolean) => void;
}

export function LabFormModal({ open, lab, courses, onClose, onSaved }: LabFormModalProps) {
  const toast = useToast();
  const isEditing = Boolean(lab);

  const [courseId, setCourseId] = useState(
    lab ? String(lab.course_id) : courses[0] ? String(courses[0].id) : ''
  );
  const [title, setTitle] = useState(lab?.title ?? '');
  const [description, setDescription] = useState(lab?.description ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty>(lab?.difficulty ?? 'medium');
  const [language, setLanguage] = useState(lab?.language ?? 'python');
  const [topicTag, setTopicTag] = useState(lab?.topic_tag ?? '');
  const [starterCode, setStarterCode] = useState(lab?.starter_code ?? '');
  const [expectedOutput, setExpectedOutput] = useState(lab?.expected_output ?? '');
  const [hints, setHints] = useState<string[]>(
    lab?.adaptive_hints && lab.adaptive_hints.length > 0 ? lab.adaptive_hints : ['']
  );
  const [testCases, setTestCases] = useState<LabTestCase[]>(lab?.test_cases ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseId) {
      setError('Please select a parent course.');
      return;
    }
    if (!title.trim() || !description.trim()) {
      setError('Title and problem description are required.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const cleanedHints = hints.map((h) => h.trim()).filter(Boolean);
      const cleanedTests = testCases.filter((tc) => tc.expected_output.trim() || tc.input.trim());
      const numericCourseId = Number(courseId);
      const payload = {
        course_id: Number.isNaN(numericCourseId) ? courseId : numericCourseId,
        title: title.trim(),
        description: description.trim(),
        difficulty,
        language: language.trim() || undefined,
        topic_tag: topicTag.trim() || undefined,
        starter_code: starterCode,
        expected_output: expectedOutput,
        adaptive_hints: cleanedHints,
        test_cases: cleanedTests.length > 0 ? cleanedTests : undefined,
      };
      const saved = isEditing && lab
        ? await api.labs.update(lab.id, payload)
        : await api.labs.create(payload);
      toast.success(
        isEditing ? 'Lab problem updated' : 'Lab problem created',
        `"${saved.title}" has been saved.`
      );
      onSaved(saved, !isEditing);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save lab problem.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Lab Problem' : 'Create Lab Problem'}
      description="Author the problem statement, starter code, test cases, and adaptive hints."
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="lab-form" isLoading={saving}>
            {isEditing ? 'Save Changes' : 'Create Lab'}
          </Button>
        </>
      }
    >
      <form id="lab-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Lab Title"
            required
            placeholder="e.g., Reverse a Linked List"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Select
            label="Course"
            required
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            placeholder="Select a course..."
            options={courses.map((c) => ({ value: String(c.id), label: c.title }))}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
          <Select
            label="Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            options={[
              { value: 'python', label: 'Python' },
              { value: 'java', label: 'Java' },
              { value: 'sql', label: 'SQL' },
              { value: 'javascript', label: 'JavaScript' },
            ]}
          />
          <Input
            label="Topic Tag"
            placeholder="e.g., Loops & Recursion"
            value={topicTag}
            onChange={(e) => setTopicTag(e.target.value)}
          />
        </div>

        <Textarea
          label="Problem Prompt / Description"
          required
          placeholder="Explain the task, input/output format, constraints, and examples..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CodeEditorPanel
            label="Starter Code"
            language={language || 'python'}
            value={starterCode}
            onChange={setStarterCode}
            placeholder={'def solve():\n    # Your code here\n    pass'}
            minHeightClass="min-h-[180px]"
            onReset={() => setStarterCode('')}
          />
          <CodeEditorPanel
            label="Expected Output"
            language="text"
            value={expectedOutput}
            onChange={setExpectedOutput}
            placeholder="Exact expected stdout output..."
            minHeightClass="min-h-[180px]"
            onReset={() => setExpectedOutput('')}
          />
        </div>

        {/* Adaptive Hints */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Adaptive Hints
            </label>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setHints((prev) => [...prev, ''])}
            >
              Add Hint
            </Button>
          </div>
          <div className="space-y-2">
            {hints.map((hint, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <Input
                  aria-label={`Adaptive hint ${idx + 1}`}
                  placeholder={`Hint ${idx + 1}: guide the student without giving away the answer...`}
                  value={hint}
                  onChange={(e) =>
                    setHints((prev) => prev.map((item, i) => (i === idx ? e.target.value : item)))
                  }
                />
                {hints.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove hint ${idx + 1}`}
                    onClick={() => setHints((prev) => prev.filter((_, i) => i !== idx))}
                    className="mt-0.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Test Cases */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Test Cases (Optional)
            </label>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() =>
                setTestCases((prev) => [
                  ...prev,
                  { input: '', expected_output: '', description: '', is_hidden: false },
                ])
              }
            >
              Add Test Case
            </Button>
          </div>
          {testCases.length > 0 && (
            <div className="space-y-3">
              {testCases.map((tc, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Test Case #{idx + 1}
                    </span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                        <input
                          type="checkbox"
                          checked={Boolean(tc.is_hidden)}
                          onChange={(e) =>
                            setTestCases((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, is_hidden: e.target.checked } : item
                              )
                            )
                          }
                        />
                        Hidden
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setTestCases((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-xs text-rose-600 hover:underline dark:text-rose-400"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Input
                      placeholder="Input"
                      value={tc.input}
                      onChange={(e) =>
                        setTestCases((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, input: e.target.value } : item
                          )
                        )
                      }
                      className="font-mono text-xs"
                    />
                    <Input
                      placeholder="Expected output"
                      value={tc.expected_output}
                      onChange={(e) =>
                        setTestCases((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, expected_output: e.target.value } : item
                          )
                        )
                      }
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
