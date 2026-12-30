-- 0001_initial_schema.sql
-- Phase 1 foundation schema for NEET (UG) Daily Practice & Revision Platform

CREATE TYPE user_role AS ENUM ('STUDENT', 'CONTENT_EDITOR', 'ADMIN');
CREATE TYPE subject_type AS ENUM ('PHYSICS', 'CHEMISTRY', 'BIOLOGY');
CREATE TYPE question_origin AS ENUM ('PYQ', 'PRACTICE');
CREATE TYPE difficulty_level AS ENUM ('EASY', 'MEDIUM', 'HARD');
CREATE TYPE content_status AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE paper_mode AS ENUM ('DAILY_SUBJECT', 'FULL_LENGTH');
CREATE TYPE attempt_status AS ENUM (
  'IDLE', 'LOADING', 'IN_PROGRESS', 'PAUSED', 'SUBMITTING', 'REVIEWED'
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  auth_provider_ids JSONB NOT NULL DEFAULT '{}',
  role user_role NOT NULL DEFAULT 'STUDENT',
  target_year SMALLINT,
  preferred_rotation_start subject_type NOT NULL DEFAULT 'PHYSICS',
  reminder_time_local TIME,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  meme_opt_out BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE exam_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  version INTEGER NOT NULL,
  positive_marks NUMERIC(5,2) NOT NULL,
  negative_marks NUMERIC(5,2) NOT NULL,
  unattempted_marks NUMERIC(5,2) NOT NULL DEFAULT 0,
  duration_minutes INTEGER NOT NULL,
  rules_metadata JSONB NOT NULL DEFAULT '{}',
  disclaimer_text TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_exam_configs_name_version ON exam_configs (name, version);
CREATE UNIQUE INDEX idx_exam_configs_single_active ON exam_configs (is_active) WHERE is_active = TRUE;

CREATE TABLE syllabus_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject subject_type NOT NULL,
  chapter TEXT NOT NULL,
  subtopic TEXT,
  parent_id UUID REFERENCES syllabus_nodes(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_syllabus_subject_order ON syllabus_nodes (subject, order_index);

CREATE TABLE diagram_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_key TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  width_px INTEGER,
  height_px INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE import_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  imported_by UUID NOT NULL REFERENCES users(id),
  source_label TEXT NOT NULL,
  item_count INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  syllabus_node_id UUID NOT NULL REFERENCES syllabus_nodes(id),
  origin question_origin NOT NULL,
  pyq_year SMALLINT,
  pyq_shift_or_source TEXT,
  stem_markdown TEXT NOT NULL,
  options_json JSONB NOT NULL,
  correct_option_id TEXT NOT NULL,
  explanation_markdown TEXT NOT NULL,
  diagram_asset_id UUID REFERENCES diagram_assets(id),
  difficulty difficulty_level NOT NULL DEFAULT 'MEDIUM',
  status content_status NOT NULL DEFAULT 'DRAFT',
  is_sample_fixture BOOLEAN NOT NULL DEFAULT FALSE,
  import_batch_id UUID REFERENCES import_batches(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_pyq_has_year CHECK (
    origin <> 'PYQ' OR (pyq_year IS NOT NULL AND pyq_shift_or_source IS NOT NULL)
  )
);
CREATE INDEX idx_questions_node_status ON questions (syllabus_node_id, status);

CREATE TABLE papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  mode paper_mode NOT NULL,
  subject_scope subject_type[] NOT NULL,
  exam_config_id UUID NOT NULL REFERENCES exam_configs(id),
  question_ids_ordered UUID[] NOT NULL,
  scheduled_date DATE,
  status content_status NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_papers_scheduled ON papers (scheduled_date, mode, status);

CREATE TABLE test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  paper_id UUID NOT NULL REFERENCES papers(id),
  status attempt_status NOT NULL DEFAULT 'IDLE',
  started_at TIMESTAMPTZ,
  last_resumed_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  elapsed_seconds INTEGER NOT NULL DEFAULT 0,
  raw_score NUMERIC(7,2),
  accuracy_pct NUMERIC(5,2),
  submit_idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_attempts_user_status ON test_attempts (user_id, status);
CREATE UNIQUE INDEX idx_attempts_idempotency ON test_attempts (user_id, paper_id, submit_idempotency_key);

CREATE TABLE attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id),
  selected_option_id TEXT,
  is_marked_review BOOLEAN NOT NULL DEFAULT FALSE,
  is_visited BOOLEAN NOT NULL DEFAULT FALSE,
  dwell_ms INTEGER NOT NULL DEFAULT 0,
  is_correct BOOLEAN,
  marks_awarded NUMERIC(5,2),
  client_updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_attempt_answer_unique ON attempt_answers (attempt_id, question_id);

CREATE TABLE popup_mcqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  syllabus_node_id UUID NOT NULL REFERENCES syllabus_nodes(id),
  prompt TEXT NOT NULL,
  options_json JSONB NOT NULL,
  correct_option_id TEXT NOT NULL,
  explanation TEXT NOT NULL,
  source_tag TEXT NOT NULL,
  status content_status NOT NULL DEFAULT 'DRAFT'
);

CREATE TABLE memes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url TEXT NOT NULL,
  caption TEXT NOT NULL,
  subject_tag subject_type,
  is_sfw BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE mindmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  syllabus_node_id UUID NOT NULL REFERENCES syllabus_nodes(id),
  nodes_json JSONB NOT NULL,
  edges_json JSONB NOT NULL,
  version INTEGER NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX idx_mindmap_node_version ON mindmaps (syllabus_node_id, version);

CREATE TABLE crux_sheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  syllabus_node_id UUID NOT NULL REFERENCES syllabus_nodes(id),
  title TEXT NOT NULL,
  week_tag TEXT NOT NULL,
  content_json JSONB NOT NULL,
  pdf_url TEXT,
  page_count_verified SMALLINT NOT NULL DEFAULT 0,
  status content_status NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_crux_published_one_page CHECK (
    status <> 'PUBLISHED' OR page_count_verified = 1
  )
);

CREATE TABLE user_streaks (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_qualifying_date DATE,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE weak_topic_stats (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  syllabus_node_id UUID NOT NULL REFERENCES syllabus_nodes(id) ON DELETE CASCADE,
  attempts_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  avg_dwell_ms INTEGER NOT NULL DEFAULT 0,
  mastery_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, syllabus_node_id)
);
