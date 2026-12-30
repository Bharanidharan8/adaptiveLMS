'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Lightbulb,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Terminal,
  WrapText,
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
  onRunShortcut?: () => void;
  footer?: React.ReactNode;
}

const FONT_OPTIONS = [
  { label: 'JetBrains Mono', value: 'var(--font-jetbrains-mono), ui-monospace, monospace' },
  { label: 'Cascadia Code', value: '"Cascadia Code", "Cascadia Mono", ui-monospace, monospace' },
  { label: 'Fira Code', value: '"Fira Code", ui-monospace, monospace' },
  { label: 'System Mono', value: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' },
];

/**
 * Interactive, SSR-safe monospace code editor with live font size controls,
 * font family switcher, word wrap toggle, smart indentation, Ctrl/Cmd+Enter run shortcut,
 * cursor position status bar, and optional read-only preview mode.
 */
export function CodeEditorPanel({
  value,
  onChange,
  language = 'python',
  label = 'Code Editor',
  placeholder = 'Write your code here...',
  readOnly = false,
  minHeightClass = 'min-h-[340px]',
  onReset,
  onRunShortcut,
  footer,
}: CodeEditorPanelProps) {
  const toast = useToast();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [fontSize, setFontSize] = useState(15);
  const [fontFamily, setFontFamily] = useState(FONT_OPTIONS[0].value);
  const [wordWrap, setWordWrap] = useState(false);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });

  const lines = useMemo(() => (value || '').split('\n'), [value]);
  const lineNumbers = useMemo(() => {
    const count = Math.max(lines.length, readOnly ? 6 : 14);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [lines.length, readOnly]);

  const displayLanguage = (language || 'python').trim();
  const formattedLanguage =
    displayLanguage.charAt(0).toUpperCase() + displayLanguage.slice(1).toLowerCase();

  const lineHeightPx = Math.round(fontSize * 1.7);

  const updateCursorPosition = () => {
    const el = textareaRef.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart);
    const split = before.split('\n');
    setCursor({
      line: split.length,
      col: split[split.length - 1].length + 1,
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl/Cmd + Enter triggers Run/Submit shortcut
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && onRunShortcut) {
      event.preventDefault();
      onRunShortcut();
      return;
    }

    if (readOnly || !onChange) return;
    const target = event.currentTarget;
    const start = target.selectionStart;
    const end = target.selectionEnd;

    if (event.key === 'Tab') {
      event.preventDefault();
      if (event.shiftKey) {
        // Outdent up to 4 spaces before cursor
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        const prefix = value.slice(lineStart, start);
        const removeCount = prefix.startsWith('    ')
          ? 4
          : prefix.length - prefix.trimStart().length;
        if (removeCount > 0) {
          const updated = value.slice(0, lineStart) + value.slice(lineStart + removeCount);
          onChange(updated);
          window.requestAnimationFrame(() => {
            target.selectionStart = target.selectionEnd = Math.max(lineStart, start - removeCount);
            updateCursorPosition();
          });
        }
      } else {
        const updated = `${value.slice(0, start)}    ${value.slice(end)}`;
        onChange(updated);
        window.requestAnimationFrame(() => {
          target.selectionStart = target.selectionEnd = start + 4;
          updateCursorPosition();
        });
      }
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const currentLine = value.slice(lineStart, start);
      const leadingIndent = currentLine.match(/^\s*/)?.[0] ?? '';
      const trimmedEnd = currentLine.trimEnd();
      const extraIndent =
        trimmedEnd.endsWith(':') ||
        trimmedEnd.endsWith('{') ||
        trimmedEnd.endsWith('(') ||
        trimmedEnd.endsWith('[')
          ? '    '
          : '';
      const insertion = `\n${leadingIndent}${extraIndent}`;
      const updated = `${value.slice(0, start)}${insertion}${value.slice(end)}`;
      onChange(updated);
      window.requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + insertion.length;
        updateCursorPosition();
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
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-zinc-800 dark:bg-[#111114]">
      {/* Interactive Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200/80 bg-slate-50 px-4 py-2.5 dark:border-zinc-800 dark:bg-[#16161b]">
        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <Code2 className="h-4 w-4 text-[#8b5cf6] sm:ml-1" />
          <span className="text-xs font-bold text-slate-800 dark:text-zinc-100">{label}</span>
          <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-700 dark:text-violet-300">
            {formattedLanguage}
          </span>
          {readOnly && (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
              Read-only
            </span>
          )}
        </div>

        {/* Font Size, Font Family, Wrap, Copy, Reset */}
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Editor font family"
            value={fontFamily}
            onChange={(e) => setFontFamily(e.target.value)}
            className="h-8 cursor-pointer rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-[#1c1c21] dark:text-zinc-200"
          >
            {FONT_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white dark:border-zinc-700 dark:bg-[#1c1c21]">
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(12, s - 1))}
              aria-label="Decrease font size"
              title="Decrease font size"
              className="flex h-full w-7 cursor-pointer items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-10 text-center font-mono text-[11px] font-semibold text-slate-700 dark:text-zinc-200">
              {fontSize}px
            </span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(24, s + 1))}
              aria-label="Increase font size"
              title="Increase font size"
              className="flex h-full w-7 cursor-pointer items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setWordWrap((w) => !w)}
            aria-label="Toggle word wrap"
            title="Toggle word wrap"
            className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors ${
              wordWrap
                ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-zinc-700 dark:bg-[#1c1c21] dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <WrapText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Wrap</span>
          </button>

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
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Line-numbered monospace editor surface */}
      <div className="relative flex overflow-x-auto bg-[#0c0c10] font-mono">
        <div
          aria-hidden="true"
          style={{
            fontFamily,
            fontSize: `${fontSize}px`,
            lineHeight: `${lineHeightPx}px`,
          }}
          className="hidden select-none border-r border-zinc-800/90 bg-[#111116] px-3.5 py-4 text-right text-zinc-500 sm:block"
        >
          {lineNumbers.map((num) => (
            <div
              key={num}
              className={num === cursor.line && !readOnly ? 'font-bold text-violet-400' : ''}
            >
              {num}
            </div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          aria-label={label}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          readOnly={readOnly}
          value={value}
          onChange={(e) => {
            onChange?.(e.target.value);
            updateCursorPosition();
          }}
          onClick={updateCursorPosition}
          onKeyUp={updateCursorPosition}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          style={{
            fontFamily,
            fontSize: `${fontSize}px`,
            lineHeight: `${lineHeightPx}px`,
          }}
          className={`${minHeightClass} w-full flex-1 resize-y bg-transparent p-4 text-zinc-100 caret-violet-400 placeholder:text-zinc-600 focus:outline-none ${
            wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre overflow-x-auto'
          } ${readOnly ? 'cursor-default text-zinc-200' : ''}`}
        />
      </div>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 bg-[#111116] px-4 py-1.5 font-mono text-[11px] text-zinc-400">
        <div className="flex items-center gap-3">
          <span>
            Ln {cursor.line}, Col {cursor.col}
          </span>
          <span>{lines.length} lines</span>
          <span>{value.length} chars</span>
        </div>
        <div className="flex items-center gap-3">
          <span>Tab: 4 spaces</span>
          {onRunShortcut && !readOnly && (
            <span className="text-violet-400">Ctrl+Enter to Run</span>
          )}
        </div>
      </div>

      {footer && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50 px-4 py-3 dark:border-zinc-800 dark:bg-[#16161b]">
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
        minHeightClass={props.minHeightClass ?? 'min-h-[240px]'}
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
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-[#111114]">
          <div className="flex flex-wrap items-center gap-2">
            <DifficultyBadge difficulty={lab.difficulty} />
            <Badge variant="indigo">{(lab.language || 'python').toUpperCase()}</Badge>
            {lab.topic_tag && <Badge variant="default">{lab.topic_tag}</Badge>}
            {lab.course_title && (
              <span className="text-xs text-slate-500 dark:text-zinc-400">
                {lab.course_title}
              </span>
            )}
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            {lab.title}
          </h2>

          <div className="mt-4 space-y-3 text-[15px] leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-zinc-300">
            {lab.description}
          </div>

          {lab.expected_output && (
            <div className="mt-5">
              <p className="mb-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-zinc-400">
                Expected Output
              </p>
              <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-sm text-slate-800 dark:border-zinc-800 dark:bg-[#0c0c10] dark:text-emerald-300">
                {lab.expected_output}
              </pre>
            </div>
          )}

          {lab.test_cases && lab.test_cases.length > 0 && (
            <div className="mt-5 space-y-2.5">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-zinc-400">
                Sample Test Cases
              </p>
              {lab.test_cases
                .filter((tc) => !tc.is_hidden)
                .map((tc, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm dark:border-zinc-800 dark:bg-[#0c0c10]"
                  >
                    {tc.description && (
                      <p className="mb-2 font-medium text-slate-700 dark:text-zinc-300">
                        {tc.description}
                      </p>
                    )}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase">
                          Input
                        </span>
                        <pre className="mt-0.5 font-mono text-xs text-slate-800 dark:text-zinc-200">
                          {tc.input || '(none)'}
                        </pre>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase">
                          Output
                        </span>
                        <pre className="mt-0.5 font-mono text-xs text-emerald-700 dark:text-emerald-400">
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
        <div className="rounded-2xl border border-slate-200/80 bg-white dark:border-zinc-800 dark:bg-[#111114]">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5 dark:border-zinc-800">
            <Lightbulb className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              Adaptive Hints
            </h3>
            <Badge variant="warning" className="ml-auto">
              {hints.length} {hints.length === 1 ? 'hint' : 'hints'}
            </Badge>
          </div>
          {hints.length === 0 ? (
            <p className="px-5 py-4 text-sm text-slate-500 dark:text-zinc-400">
              No hints configured for this lab yet. Submit your solution to receive diagnostic
              feedback.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {hints.map((hint, idx) => {
                const isOpen = openHints.includes(idx);
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => toggleHint(idx)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:text-zinc-200 dark:hover:bg-zinc-900/70"
                    >
                      <span>Hint {idx + 1}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="bg-amber-50/40 px-5 py-3.5 text-sm leading-relaxed text-slate-700 dark:bg-amber-500/10 dark:text-amber-100">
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
          minHeightClass="min-h-[380px]"
          onReset={handleReset}
          onRunShortcut={() => void handleSubmit()}
          footer={
            <>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Smart indent enabled &middot; Press{' '}
                <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-zinc-700 dark:bg-zinc-800">
                  Ctrl+Enter
                </kbd>{' '}
                to submit.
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

        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Output & Adaptive Error Feedback Panel */}
        <div className="rounded-2xl border border-slate-200/80 bg-white dark:border-zinc-800 dark:bg-[#111114]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-violet-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Output &amp; Adaptive Error Feedback
              </h3>
            </div>
            {lastResult && <SubmissionStatusBadge status={lastResult.status} />}
          </div>
          <div className="p-5">
            {!lastResult ? (
              <p className="text-sm text-slate-500 dark:text-zinc-400">
                Click <strong>Run / Submit Code</strong> to evaluate your solution and view
                score, output, and adaptive error diagnostics here.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  {lastResult.status === 'passed' ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Passed
                    </span>
                  ) : lastResult.status === 'failed' ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-700 dark:text-rose-400">
                      <XCircle className="h-4 w-4" />
                      Failed
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-amber-700 dark:text-amber-400">
                      Pending evaluation
                    </span>
                  )}
                  {lastResult.score !== null && lastResult.score !== undefined && (
                    <Badge variant={lastResult.score >= 70 ? 'success' : 'warning'}>
                      Score: {lastResult.score} / 100
                    </Badge>
                  )}
                  <span className="text-xs text-slate-400 dark:text-zinc-500">
                    Submission #{lastResult.id}
                  </span>
                </div>
                <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm whitespace-pre-wrap text-slate-800 dark:border-zinc-800 dark:bg-[#0c0c10] dark:text-zinc-100">
                  {lastResult.feedback || 'No detailed feedback returned by the evaluator.'}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Recent Error Diagnostics */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              Recent Error Diagnostic Events
            </h3>
            <span className="text-xs text-slate-500 dark:text-zinc-400">
              {diagnostics.length} {diagnostics.length === 1 ? 'event' : 'events'}
            </span>
          </div>
          {diagnostics.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 px-5 py-6 text-center text-sm text-slate-500 dark:border-zinc-800 dark:bg-[#111114]/60 dark:text-zinc-500">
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
