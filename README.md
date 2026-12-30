# NEET Daily — Practice & Revision Platform

A mobile-first & responsive web application for **solo NEET (UG) aspirants**, designed with a warm editorial notebook aesthetic (`#FAF6EE` cream paper, `1px solid #1A1A1A` crisp ink borders, serif typography, monospace timers/metrics, and `#FEF08A` highlighter yellow accents).

## Core Features
- **Daily Subject-Wise Papers & Full-Length Mode:** Subject rotation (`BIOLOGY`, `PHYSICS`, `CHEMISTRY`) with manual override, server-authoritative scoring via versioned `exam_configs`, and pause/resume in full-length mode.
- **Interactive Exam Runner:** KaTeX math rendering, hand-drawn ink SVG diagrams, tap-to-zoom diagram viewer, offline-resilient answer sync queue, mark-for-review, and responsive Question Palette (bottom sheet on mobile, persistent sidebar on desktop).
- **Retention Layer:** Un-timed active-recall pop-up MCQs, moderated SFW break/review memes (with a "Hide memes" toggle), timezone-aware daily streaks, weak-topic mastery tracker, and end-of-day interactive mindmaps.
- **1-Page-Per-Chapter Crux Sheets:** Strict A4 single-page print layout (`/print/crux/[sheetId]`) with pre-publish overflow & page-count verification.
- **RBAC Content Pipeline:** Schema-validated bulk question importer (`POST /api/admin/import/questions`) with `import_batches` provenance tracking.

## Non-Negotiable Integrity Rules
1. **Zero Fabricated PYQs:** Real NEET previous-year questions are never invented or guessed. Every `PYQ` item requires `pyqYear` and `pyqShiftOrSource`; practice questions are badged `PRACTICE`.
2. **Configurable Exam Rules:** Scoring rules live in a versioned `exam_configs` table with an explicit disclaimer to verify exam-day rules against the latest official NTA brochure.
3. **Sample Fixture Isolation:** Local dev fixtures (`src/db/seeds/sample-dev.seed.ts` and `/attempt/demo`) are explicitly labeled `SAMPLE_DO_NOT_USE_AS_PYQ` and gated behind `NODE_ENV !== 'production'` and `ALLOW_SAMPLE_SEED=true`.

## Tech Stack
- **Framework:** Next.js 15 (App Router, TypeScript, React 19)
- **Styling:** Tailwind CSS v4 + KaTeX
- **Database:** PostgreSQL + Drizzle ORM
- **Validation & Testing:** Zod + Vitest

## Project Structure
```text
src/
├── app/
│   ├── (app)/          # Responsive app shell, /today, /attempt/[id], /attempt/demo, /review/[id], /mindmap/[id], /crux, /analytics, /settings
│   ├── (print)/        # Dedicated A4 1-page crux print route (/print/crux/[sheetId])
│   └── api/            # Auth OTP, onboarding, papers, attempts, popups, memes, crux, admin import
├── components/         # ExamRunner, MathText, DiagramViewer, PlantCellSketch, MindmapViewer, CruxSheetPage, Popups
├── db/                 # Drizzle schema, SQL migrations (0001_initial_schema.sql), and seeds
├── lib/                # Offline sync queue & Zod import validation
└── server/             # Auth/RBAC, state machine, scoring, streaks, mastery, mindmap & crux verification
tests/unit/             # Unit tests for Phases 1–4
```

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env with your PostgreSQL DATABASE_URL and AUTH_SESSION_SECRET

# 3. Apply database schema & seed base exam_configs
npm run db:migrate
npm run db:seed:configs

# 4. Run development server
npm run dev
```

Open [http://localhost:3000/today](http://localhost:3000/today). Without a database connected, clicking **Start Today's Paper →** opens the interactive `/attempt/demo` sample practice runner (`SAMPLE_DO_NOT_USE_AS_PYQ`).

## Verification Commands
```bash
npm run typecheck   # TypeScript check
npm test            # Vitest unit tests
npm run build       # Production build
```
