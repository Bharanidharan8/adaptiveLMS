'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Play,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { api, getErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { CodeEditorPanel } from '@/components/domain/CodeWorkspace';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import type { ExecuteLanguage, ExecuteResponse } from '@/types';

interface LanguageConfig {
  label: string;
  extension: string;
  starter: string;
}

const LANGUAGES: Record<ExecuteLanguage, LanguageConfig> = {
  python: {
    label: 'Python 3',
    extension: 'py',
    starter: `# Adaptive LMS Multi-Language Playground (Python)\nname = input().strip() or "Learner"\nprint(f"Hello, {name}! Welcome to Adaptive LMS.")\nfor i in range(1, 4):\n    print(f"Step {i}: keep coding!")\n`,
  },
  javascript: {
    label: 'JavaScript (Node.js)',
    extension: 'js',
    starter: `// Adaptive LMS Multi-Language Playground (JavaScript)\nconst nums = [1, 2, 3, 4, 5];\nconst sum = nums.reduce((acc, n) => acc + n, 0);\nconsole.log("Sum:", sum);\n`,
  },
  typescript: {
    label: 'TypeScript (Node.js)',
    extension: 'ts',
    starter: `// Adaptive LMS Multi-Language Playground (TypeScript)\nfunction greet(name: string): string {\n  return \`Hello, \${name}!\`;\n}\n\nconsole.log(greet("Adaptive LMS"));\n`,
  },
  java: {
    label: 'Java',
    extension: 'java',
    starter: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java on Adaptive LMS!");\n    }\n}\n`,
  },
  c: {
    label: 'C (GCC)',
    extension: 'c',
    starter: `#include <stdio.h>\n\nint main() {\n    printf("Hello from C on Adaptive LMS!\\n");\n    return 0;\n}\n`,
  },
  cpp: {
    label: 'C++ 17 (G++)',
    extension: 'cpp',
    starter: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello from C++ on Adaptive LMS!" << endl;\n    return 0;\n}\n`,
  },
  sql: {
    label: 'SQL (SQLite in-memory)',
    extension: 'sql',
    starter: `CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, score INTEGER);\nINSERT INTO students (name, score) VALUES ('Ada', 98), ('Grace', 95), ('Linus', 91);\nSELECT name, score FROM students ORDER BY score DESC;\n`,
  },
  bash: {
    label: 'Bash / Shell',
    extension: 'sh',
    starter: `#!/usr/bin/env bash\necho "Hello from Bash on Adaptive LMS!"\nfor i in 1 2 3; do\n  echo "Iteration $i"\ndone\n`,
  },
};

export default function StandaloneCodeEditorPage() {
  const toast = useToast();
  const [language, setLanguage] = useState<ExecuteLanguage>('python');
  const [codeByLang, setCodeByLang] = useState<Record<ExecuteLanguage, string>>({
    python: LANGUAGES.python.starter,
    javascript: LANGUAGES.javascript.starter,
    typescript: LANGUAGES.typescript.starter,
    java: LANGUAGES.java.starter,
    c: LANGUAGES.c.starter,
    cpp: LANGUAGES.cpp.starter,
    sql: LANGUAGES.sql.starter,
    bash: LANGUAGES.bash.starter,
  });
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecuteResponse | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const currentCode = codeByLang[language];

  const handleCodeChange = (next: string) => {
    setCodeByLang((prev) => ({ ...prev, [language]: next }));
  };

  const handleReset = () => {
    setCodeByLang((prev) => ({ ...prev, [language]: LANGUAGES[language].starter }));
    toast.info('Code reset', `Restored default ${LANGUAGES[language].label} snippet.`);
  };

  const handleDownload = () => {
    const ext = LANGUAGES[language].extension;
    const blob = new Blob([currentCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `main.${ext}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleRun = async () => {
    if (!currentCode.trim()) {
      setRunError('Please enter some code before running.');
      return;
    }
    setRunning(true);
    setRunError(null);
    try {
      const res = await api.execute.run({
        language,
        code: currentCode,
        stdin: language === 'sql' ? '' : stdin,
      });
      setResult(res);
      if (res.exit_code === 0 && !res.timed_out) {
        toast.success('Executed successfully', `Finished in ${res.execution_time_ms} ms`);
      } else {
        toast.warning('Execution finished with errors', `Exit code ${res.exit_code}`);
      }
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to execute code.');
      setRunError(msg);
      toast.error('Execution error', msg);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Code Editor"
        description="Write, test, and run code in Python, JavaScript, TypeScript, Java, C, C++, SQL, or Bash."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-56">
              <Select
                aria-label="Select programming language"
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value as ExecuteLanguage);
                  setRunError(null);
                }}
                options={(Object.entries(LANGUAGES) as [ExecuteLanguage, LanguageConfig][]).map(
                  ([key, cfg]) => ({ value: key, label: cfg.label })
                )}
              />
            </div>
            <Button
              variant="outline"
              size="md"
              onClick={handleDownload}
              leftIcon={<Download className="h-4 w-4" />}
            >
              Download
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Main Editor Pane */}
        <div className="space-y-4 xl:col-span-8">
          <CodeEditorPanel
            label={`main.${LANGUAGES[language].extension}`}
            language={LANGUAGES[language].label}
            value={currentCode}
            onChange={handleCodeChange}
            onReset={handleReset}
            onRunShortcut={() => void handleRun()}
            minHeightClass="min-h-[460px]"
            placeholder={`Write your ${LANGUAGES[language].label} code here...`}
            footer={
              <>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Press{' '}
                  <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-zinc-700 dark:bg-zinc-800">
                    Ctrl+Enter
                  </kbd>{' '}
                  to run &middot; 5s timeout.
                </p>
                <Button
                  onClick={() => void handleRun()}
                  isLoading={running}
                  leftIcon={<Play className="h-4 w-4" />}
                >
                  Run Code
                </Button>
              </>
            }
          />
        </div>

        {/* Side Pane: Stdin + Terminal Output */}
        <div className="space-y-4 xl:col-span-4">
          {language !== 'sql' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <Textarea
                label="Standard Input (stdin)"
                placeholder="Optional input passed to your program..."
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                rows={4}
                className="font-mono text-xs"
              />
            </div>
          )}

          <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-indigo-500" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Output Console
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {result && (
                  <Badge variant={result.exit_code === 0 && !result.timed_out ? 'success' : 'danger'}>
                    {result.timed_out ? 'Timed Out' : `Exit ${result.exit_code}`}
                  </Badge>
                )}
                {result && (
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setRunError(null);
                    }}
                    aria-label="Clear output"
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="min-h-[280px] flex-1 space-y-3 bg-[#0c0c10] p-4 font-mono text-sm leading-relaxed">
              {running ? (
                <p className="animate-pulse text-indigo-300">
                  Running {LANGUAGES[language].label}...
                </p>
              ) : runError ? (
                <div className="flex items-start gap-2 text-rose-400">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <pre className="whitespace-pre-wrap">{runError}</pre>
                </div>
              ) : !result ? (
                <p className="text-slate-500">
                  Click &ldquo;Run Code&rdquo; to execute your program and see stdout/stderr here.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-800 pb-2 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      {result.exit_code === 0 && !result.timed_out ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-rose-400" />
                      )}
                      {result.exit_code === 0 && !result.timed_out ? 'Success' : 'Failed'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {result.execution_time_ms} ms
                    </span>
                  </div>

                  {result.stdout && (
                    <div>
                      <p className="mb-1 text-[10px] font-semibold tracking-wider text-emerald-400 uppercase">
                        stdout
                      </p>
                      <pre className="overflow-x-auto whitespace-pre-wrap text-slate-100">
                        {result.stdout}
                      </pre>
                    </div>
                  )}

                  {result.stderr && (
                    <div>
                      <p className="mb-1 text-[10px] font-semibold tracking-wider text-rose-400 uppercase">
                        stderr
                      </p>
                      <pre className="overflow-x-auto whitespace-pre-wrap text-rose-300">
                        {result.stderr}
                      </pre>
                    </div>
                  )}

                  {!result.stdout && !result.stderr && (
                    <p className="text-slate-500">(Program produced no output)</p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
