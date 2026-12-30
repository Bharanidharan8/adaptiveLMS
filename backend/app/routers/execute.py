"""Standalone multi-language code execution router for the sidebar Code Editor."""

import shutil
import sqlite3
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.security import get_current_user
from app.models.user import User

router = APIRouter(prefix="/execute", tags=["Code Execution"])

SupportedLanguage = Literal[
    "python",
    "javascript",
    "typescript",
    "java",
    "c",
    "cpp",
    "sql",
    "bash",
]

EXEC_TIMEOUT_SECONDS = 5


class ExecuteRequest(BaseModel):
    language: SupportedLanguage = "python"
    code: str = Field(..., min_length=1, max_length=50000)
    stdin: str = Field(default="", max_length=10000)


class ExecuteResponse(BaseModel):
    language: str
    stdout: str
    stderr: str
    exit_code: int
    execution_time_ms: int
    timed_out: bool = False


def _run_subprocess(
    cmd: list[str],
    cwd: Path,
    stdin: str = "",
    timeout: int = EXEC_TIMEOUT_SECONDS,
) -> tuple[str, str, int, bool]:
    try:
        proc = subprocess.run(
            cmd,
            input=stdin,
            capture_output=True,
            text=True,
            cwd=str(cwd),
            timeout=timeout,
            check=False,
        )
        return proc.stdout or "", proc.stderr or "", proc.returncode, False
    except subprocess.TimeoutExpired as exc:
        out = exc.stdout if isinstance(exc.stdout, str) else ""
        return (
            out,
            f"Execution timed out after {timeout} seconds.",
            124,
            True,
        )


def _execute_sqlite(code: str) -> tuple[str, str, int]:
    """Execute SQL statements safely in an ephemeral in-memory SQLite database."""
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    outputs: list[str] = []
    try:
        cur = conn.cursor()
        # Split statements sensibly while preserving semicolons inside quotes
        statements: list[str] = []
        buf = ""
        for line in code.splitlines(keepends=True):
            buf += line
            if sqlite3.complete_statement(buf):
                stmt = buf.strip()
                if stmt:
                    statements.append(stmt)
                buf = ""
        if buf.strip():
            statements.append(buf.strip())

        for stmt in statements:
            cur.execute(stmt)
            if cur.description:
                cols = [d[0] for d in cur.description]
                rows = cur.fetchall()
                outputs.append(" | ".join(cols))
                outputs.append("-" * max(len(outputs[-1]), 10))
                if not rows:
                    outputs.append("(0 rows)")
                else:
                    for row in rows:
                        outputs.append(" | ".join("" if v is None else str(v) for v in row))
                outputs.append("")
            elif cur.rowcount is not None and cur.rowcount >= 0:
                outputs.append(f"OK ({cur.rowcount} row(s) affected)")
        conn.commit()
        return "\n".join(outputs).strip() or "Query executed successfully.", "", 0
    except sqlite3.Error as exc:
        return "", f"SQL Error: {exc}", 1
    finally:
        conn.close()


@router.post("", response_model=ExecuteResponse)
def execute_code(
    payload: ExecuteRequest,
    current_user: User = Depends(get_current_user),
) -> ExecuteResponse:
    """Execute code in Python, JavaScript, TypeScript, Java, C, C++, SQL, or Bash."""
    lang = payload.language.lower()
    start = time.perf_counter()

    if lang == "sql":
        stdout, stderr, code_exit = _execute_sqlite(payload.code)
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        return ExecuteResponse(
            language=lang,
            stdout=stdout,
            stderr=stderr,
            exit_code=code_exit,
            execution_time_ms=elapsed_ms,
        )

    with tempfile.TemporaryDirectory(prefix="adaptive_lms_exec_") as tmp_dir:
        workdir = Path(tmp_dir)

        if lang == "python":
            src = workdir / "main.py"
            src.write_text(payload.code, encoding="utf-8")
            stdout, stderr, exit_code, timed_out = _run_subprocess(
                [sys.executable, "-I", str(src)], workdir, payload.stdin
            )

        elif lang == "javascript":
            node_bin = shutil.which("node")
            if not node_bin:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Node.js runtime (`node`) is not installed on the server.",
                )
            src = workdir / "main.js"
            src.write_text(payload.code, encoding="utf-8")
            stdout, stderr, exit_code, timed_out = _run_subprocess(
                [node_bin, str(src)], workdir, payload.stdin
            )

        elif lang == "typescript":
            node_bin = shutil.which("node")
            if not node_bin:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Node.js runtime (`node`) is not installed on the server.",
                )
            src = workdir / "main.ts"
            src.write_text(payload.code, encoding="utf-8")
            stdout, stderr, exit_code, timed_out = _run_subprocess(
                [node_bin, str(src)], workdir, payload.stdin
            )

        elif lang == "c":
            gcc_bin = shutil.which("gcc")
            if not gcc_bin:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="C compiler (`gcc`) is not installed on the server.",
                )
            src = workdir / "main.c"
            out_bin = workdir / ("main.exe" if sys.platform == "win32" else "main")
            src.write_text(payload.code, encoding="utf-8")
            c_out, c_err, c_code, c_to = _run_subprocess(
                [gcc_bin, str(src), "-o", str(out_bin)], workdir
            )
            if c_code != 0 or c_to:
                stdout, stderr, exit_code, timed_out = c_out, c_err, c_code, c_to
            else:
                stdout, stderr, exit_code, timed_out = _run_subprocess(
                    [str(out_bin)], workdir, payload.stdin
                )

        elif lang == "cpp":
            gpp_bin = shutil.which("g++")
            if not gpp_bin:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="C++ compiler (`g++`) is not installed on the server.",
                )
            src = workdir / "main.cpp"
            out_bin = workdir / ("main.exe" if sys.platform == "win32" else "main")
            src.write_text(payload.code, encoding="utf-8")
            c_out, c_err, c_code, c_to = _run_subprocess(
                [gpp_bin, "-std=c++17", str(src), "-o", str(out_bin)], workdir
            )
            if c_code != 0 or c_to:
                stdout, stderr, exit_code, timed_out = c_out, c_err, c_code, c_to
            else:
                stdout, stderr, exit_code, timed_out = _run_subprocess(
                    [str(out_bin)], workdir, payload.stdin
                )

        elif lang == "java":
            javac_bin = shutil.which("javac")
            java_bin = shutil.which("java")
            if not javac_bin or not java_bin:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Java JDK (`javac` and `java`) is not installed on the server.",
                )
            src = workdir / "Main.java"
            src.write_text(payload.code, encoding="utf-8")
            c_out, c_err, c_code, c_to = _run_subprocess([javac_bin, str(src)], workdir)
            if c_code != 0 or c_to:
                stdout, stderr, exit_code, timed_out = c_out, c_err, c_code, c_to
            else:
                stdout, stderr, exit_code, timed_out = _run_subprocess(
                    [java_bin, "-cp", str(workdir), "Main"], workdir, payload.stdin
                )

        elif lang == "bash":
            bash_bin = shutil.which("bash")
            if not bash_bin:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Bash shell (`bash`) is not installed on the server.",
                )
            src = workdir / "script.sh"
            src.write_text(payload.code, encoding="utf-8")
            stdout, stderr, exit_code, timed_out = _run_subprocess(
                [bash_bin, str(src)], workdir, payload.stdin
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported language: {lang}",
            )

    elapsed_ms = int((time.perf_counter() - start) * 1000)
    return ExecuteResponse(
        language=lang,
        stdout=stdout,
        stderr=stderr,
        exit_code=exit_code,
        execution_time_ms=elapsed_ms,
        timed_out=timed_out,
    )
