'use client';

import { useMemo, useState, type KeyboardEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Lightbulb,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { api, getErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import type {
  ErrorDiagnosticEvent,
  LabProblem,
  SubmissionCreateResponse,
} from '@/types';
import { DifficultyBadge, SubmissionStatusBadge } from './StatusBadge';
import { ErrorDiagnosticCard } from './ErrorDiagnosticCard';

interface CodeEditorPanelProps {
  value: string;
  onChange?: (next: string) => void;
  language?: string;
  label?: string;
  placeholder?: string;
  readOnly?: boolean;
  minHeightClass?: string;
  onReset?: () => void;
  footer?: React.ReactNode;
}

/**
 * Reusable, SSR-safe monospace code editor with line numbers, Tab indentation,
 * copy button, language badge, and optional read-only preview mode.
 */
export function CodeEditorPanel({
  value,
  onChange,
  language = 'python',
  label = 'Code Editor',
  placeholder = 'Write your Python code here...',
  readOnly = false,
  minHeightClass = 'min-h-[300px]',
  onReset,
  footer,
}: CodeEditorPanelProps) {
  const toast = useToast();

  const lineNumbers = useMemo(() => {
    const count = Math.max((value || '').split('\n').length, readOnly ? 6 : 12);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [value, readOnly]);

  const displayLanguage = (language || 'python').trim();
  const formattedLanguage =
    displayLanguage.charAt(0).toUpperCase() + displayLanguage.slice(1).toLowerCase();

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (readOnly || !onChange) return;
    if (event.key === 'Tab') {
      event.preventDefault();
      const target = event.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${value.slice(0, start)}    ${value.slice(end)}`;
      onChange(updated);
      window.requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success('Copied', 'Code copied to clipboard.');
    } catch {
      toast.error('Copy failed', 'Unable to access clipboard.');
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 dark:border-slate-800 dark:bg-slate-950/80">
        <div className="flex items-center gap-2">
          <Code2 className="h-4 w-4 text-indigo-500" />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {label}
          </span>
          <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
            {formattedLanguage}
          </span>
          {readOnly && (
            <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              Read-only
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            leftIcon={<Copy className="h-3.5 w-3.5" />}
          >
            Copy
          </Button>
          {!readOnly && onReset && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset Code
            </Button>
          )}
        </div>
      </div>

      {/* Line-numbered monospace editor surface */}
      <div className="relative flex bg-slate-950 font-mono text-sm">
        <div
          aria-hidden="true"
          className="hidden select-none border-r border-slate-800 bg-slate-900/60 px-3 py-3.5 text-right text-xs leading-6 text-slate-500 sm:block"
        >
          {lineNumbers.map((num) => (
            <div key={num}>{num}</div>
          ))}
        </div>
        <textarea
          aria-label={label}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          readOnly={readOnly}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`${minHeightClass} w-full flex-1 resize-y bg-transparent p-3.5 text-sm leading-6 text-slate-100 placeholder:text-slate-600 focus:outline-none ${readOnly ? 'cursor-default text-slate-200' : ''}`}
        />
      </div>

      {footer && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          {footer}
        </div>
      )}
    </div>
  );
}

interface InteractiveCodeWorkspaceProps {
  lab: LabProblem;
  initialDiagnostics: ErrorDiagnosticEvent[];
  onSubmissionCreated?: (submission: SubmissionCreateResponse) => void;
  readOnly?: false;
}

interface ReadOnlyCodeWorkspaceProps {
  code: string;
  language?: string;
  label?: string;
  readOnly: true;
  minHeightClass?: string;
}

export type CodeWorkspaceProps = InteractiveCodeWorkspaceProps | ReadOnlyCodeWorkspaceProps;

export function CodeWorkspace(props: CodeWorkspaceProps) {
  if (props.readOnly) {
    return (
      <CodeEditorPanel
        value={props.code}
        language={props.language ?? 'python'}
        label={props.label ?? 'Submitted Code Preview'}
        readOnly
        minHeightClass={props.minHeightClass ?? 'min-h-[220px]'}
      />
    );
  }

  return <StudentCodeWorkspace {...props} />;
}

function StudentCodeWorkspace({
  lab,
  initialDiagnostics,
  onSubmissionCreated,
}: InteractiveCodeWorkspaceProps) {
  const toast = useToast();
  const [code, setCode] = useState(lab.starter_code || '');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<SubmissionCreateResponse | null>(null);
  const [diagnostics, setDiagnostics] = useState<ErrorDiagnosticEvent[]>(initialDiagnostics);
  const [openHints, setOpenHints] = useState<number[]>([0]);

  const toggleHint = (index: number) => {
    setOpenHints((prev) =>
      prev.includes(index) ? prev.filter((item) => item !== index) : [...prev, index]
    );
  };

  const handleReset = () => {
    setCode(lab.starter_code || '');
    toast.info('Editor reset', 'Restored the starter code template.');
  };

  const handleSubmit = async () => {
    if (!code.trim()) {
      setSubmitError('Please enter your solution code before submitting.');
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    try {
      const result = await api.submissions.create({
        lab_problem_id: lab.id,
        code,
      });
      setLastResult(result);
      if (result.diagnostic_event) {
        setDiagnostics((prev) => [result.diagnostic_event!, ...prev]);
      } else {
        try {
          const freshDiag = await api.diagnostics.list({ lab_problem_id: lab.id });
          setDiagnostics(freshDiag);
        } catch {
          // Ignore if diagnostics endpoint is unavailable
        }
      }

      if (result.status === 'passed') {
        toast.success('All tests passed!', `Score: ${result.score ?? 100}`);
      } else if (result.status === 'failed') {
        toast.warning('Submission failed', 'Review the feedback and adaptive diagnostics below.');
      } else {
        toast.info('Submission received', 'Your code is queued for evaluation.');
      }
      onSubmissionCreated?.(result);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to submit code.');
      setSubmitError(msg);
      toast.error('Submission failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const hints = Array.isArray(lab.adaptive_hints) ? lab.adaptive_hints : [];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Left Pane: Problem Description & Adaptive Hints */}
      <div className="min-w-0 space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-2">
            <DifficultyBadge difficulty={lab.difficulty} />
            <Badge variant="indigo">{(lab.language || 'python').toUpperCase()}</Badge>
            {lab.topic_tag && <Badge variant="default">{lab.topic_tag}</Badge>}
            {lab.course_title && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {lab.course_title}
              </span>
            )}
          </div>

          <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-100">
            {lab.title}
          </h2>

          <div className="mt-4 space-y-3 text-sm leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-300">
            {lab.description}
          </div>

          {lab.expected_output && (
            <div className="mt-5">
              <p className="mb-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Expected Output
              </p>
              <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {lab.expected_output}
              </pre>
            </div>
          )}

          {lab.test_cases && lab.test_cases.length > 0 && (
            <div className="mt-5 space-y-2.5">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Sample Test Cases
              </p>
              {lab.test_cases
                .filter((tc) => !tc.is_hidden)
                .map((tc, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    {tc.description && (
                      <p className="mb-1.5 font-medium text-slate-700 dark:text-slate-300">
                        {tc.description}
                      </p>
                    )}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase">
                          Input
                        </span>
                        <pre className="mt-0.5 font-mono text-slate-800 dark:text-slate-200">
                          {tc.input || '(none)'}
                        </pre>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase">
                          Output
                        </span>
                        <pre className="mt-0.5 font-mono text-emerald-700 dark:text-emerald-400">
                          {tc.expected_output}
                        </pre>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Adaptive Hints Accordion */}
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <Lightbulb className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Adaptive Hints
            </h3>
            <Badge variant="warning" className="ml-auto">
              {hints.length} {hints.length === 1 ? 'hint' : 'hints'}
            </Badge>
          </div>
          {hints.length === 0 ? (
            <p className="px-5 py-4 text-sm text-slate-500 dark:text-slate-400">
              No hints configured for this lab yet. Submit your solution to receive diagnostic
              feedback.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {hints.map((hint, idx) => {
                const isOpen = openHints.includes(idx);
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => toggleHint(idx)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between px-5 py-3 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/50"
                    >
                      <span>Hint {idx + 1}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="bg-amber-50/40 px-5 py-3 text-sm text-slate-700 dark:bg-amber-950/20 dark:text-slate-300">
                        {hint}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Pane: Code Editor, Output/Feedback, Diagnostics */}
      <div className="min-w-0 space-y-5">
        <CodeEditorPanel
          value={code}
          onChange={setCode}
          language={lab.language || 'python'}
          label="Solution Editor"
          minHeightClass="min-h-[340px]"
          onReset={handleReset}
          footer={
            <>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Press{' '}
                <kbd className="rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">
                  Tab
                </kbd>{' '}
                to indent (4 spaces). Submissions trigger adaptive error diagnostics.
              </p>
              <Button
                onClick={handleSubmit}
                isLoading={submitting}
                leftIcon={<Play className="h-4 w-4" />}
              >
                Run / Submit Code
              </Button>
            </>
          }
        />

        {/* Submit Error Banner */}
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Output & Adaptive Error Feedback Panel */}
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-slate-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Output &amp; Adaptive Error Feedback
              </h3>
            </div>
            {lastResult && <SubmissionStatusBadge status={lastResult.status} />}
          </div>
          <div className="p-5">
            {!lastResult ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Click <strong>Run / Submit Code</strong> to evaluate your solution and view
                score, output, and adaptive error diagnostics here.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  {lastResult.status === 'passed' ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Passed
                    </span>
                  ) : lastResult.status === 'failed' ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-700 dark:text-rose-400">
                      <XCircle className="h-4 w-4" />
                      Failed
                    </span>
                  ) : (
                    <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                      Pending evaluation
                    </span>
                  )}
                  {lastResult.score !== null && lastResult.score !== undefined && (
                    <Badge variant={lastResult.score >= 70 ? 'success' : 'warning'}>
                      Score: {lastResult.score} / 100
                    </Badge>
                  )}
                  <span className="text-xs text-slate-400">Submission #{lastResult.id}</span>
                </div>
                <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                  {lastResult.feedback || 'No detailed feedback returned by the evaluator.'}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Recent Error Diagnostics */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Error Diagnostic Events
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {diagnostics.length} {diagnostics.length === 1 ? 'event' : 'events'}
            </span>
          </div>
          {diagnostics.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-5 py-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
              No diagnostic error events recorded for this lab yet.
            </div>
          ) : (
            <div className="space-y-3">
              {diagnostics.slice(0, 5).map((event) => (
                <ErrorDiagnosticCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
