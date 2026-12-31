# Adaptive LMS

An adaptive learning and coding assessment platform built with a **FastAPI** backend, **PostgreSQL** database (run via Docker Compose), and a responsive **Next.js** frontend. It supports role-based workflows across learners, trainers, subject matter experts, and program managers alongside an interactive code editor with three-stage error diagnostics.

## Key Features

- **Role-Based Dashboards & Lifecycle Flows**
  - **Student:** View assigned courses, practice in coding labs, track progress/streaks, and use AI mentor & error diagnostics.
  - **Educator (Deployed Trainers):** Manage batches, review submissions/alerts, and teach courses aligned with BCAP / CRT / deployed class requirements.
  - **Intern (In-Office Trainees):** Receive courses allotted by SMEs (with Senior Office Trainer guidance) and transition smoothly into the **Educator** role upon deployment while retaining course context.
  - **SME (Subject Matter Experts):** Upload and manage courses, allot training courses to interns, review escalated error diagnostics, and support course requests.
  - **LDM (Learning & Delivery Manager):** Oversee BCAP and CRT program needs, request required courses from SMEs for deployed trainers, and align subjects to classes.
  - **Regional Manager:** Monitor batches, completion metrics, and escalations across cohorts.
- **Multi-Select Batch Course Mapping:** Select multiple SME-assigned courses when creating or updating a batch and automatically map those courses to students enrolled in the batch.
- **Coding Lab & 3-Stage Error Diagnostics:** Split-pane workspace with language selection, font-size controls, draft auto-save, console output, and staged error feedback (initial hint, error diagnosis with MCQ/confidence feedback, and "Fix All" escalation to SMEs).

## Tech Stack

- **Backend:** Python, FastAPI, SQLAlchemy, Pydantic, Uvicorn
- **Database:** PostgreSQL (`adaptive_lms_db`) via Docker Compose (`docker-compose.yml`)
- **Frontend:** Next.js, React, TypeScript, Tailwind CSS (`Inter` for UI, `JetBrains Mono` for code/console)

## Project Structure

```text
adaptive-lms/
├── backend/          # FastAPI app, models, routers, schemas, and Python venv
├── db/               # Database initialization / SQL scripts
├── frontend/         # Next.js App Router frontend
├── docker-compose.yml
└── .gitignore
```
