import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import {
  attemptStatusEnum,
  contentStatusEnum,
  difficultyLevelEnum,
  paperModeEnum,
  questionOriginEnum,
  subjectTypeEnum,
  userRoleEnum,
} from "./enums";

export interface QuestionOption {
  id: string;
  markdown: string;
}

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").unique(),
  phone: text("phone").unique(),
  authProviderIds: jsonb("auth_provider_ids")
    .$type<Record<string, string>>()
    .notNull()
    .default({}),
  role: userRoleEnum("role").notNull().default("STUDENT"),
  targetYear: smallint("target_year"),
  preferredRotationStart: subjectTypeEnum("preferred_rotation_start")
    .notNull()
    .default("PHYSICS"),
  reminderTimeLocal: time("reminder_time_local"),
  timezone: text("timezone").notNull().default("Asia/Kolkata"),
  memeOptOut: boolean("meme_opt_out").notNull().default(false),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const examConfigs = pgTable(
  "exam_configs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    version: integer("version").notNull(),
    positiveMarks: numeric("positive_marks", { precision: 5, scale: 2 }).notNull(),
    negativeMarks: numeric("negative_marks", { precision: 5, scale: 2 }).notNull(),
    unattemptedMarks: numeric("unattempted_marks", { precision: 5, scale: 2 })
      .notNull()
      .default("0"),
    durationMinutes: integer("duration_minutes").notNull(),
    rulesMetadata: jsonb("rules_metadata")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    disclaimerText: text("disclaimer_text").notNull(),
    isActive: boolean("is_active").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("idx_exam_configs_name_version").on(table.name, table.version),
    uniqueIndex("idx_exam_configs_single_active")
      .on(table.isActive)
      .where(sql`${table.isActive} = true`),
  ],
);

export const syllabusNodes = pgTable(
  "syllabus_nodes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    subject: subjectTypeEnum("subject").notNull(),
    chapter: text("chapter").notNull(),
    subtopic: text("subtopic"),
    parentId: uuid("parent_id").references((): AnyPgColumn => syllabusNodes.id, {
      onDelete: "cascade",
    }),
    orderIndex: integer("order_index").notNull().default(0),
  },
  (table) => [index("idx_syllabus_subject_order").on(table.subject, table.orderIndex)],
);

export const diagramAssets = pgTable("diagram_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  storageKey: text("storage_key").notNull(),
  mimeType: text("mime_type").notNull(),
  altText: text("alt_text").notNull(),
  widthPx: integer("width_px"),
  heightPx: integer("height_px"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const importBatches = pgTable("import_batches", {
  id: uuid("id").defaultRandom().primaryKey(),
  importedBy: uuid("imported_by")
    .notNull()
    .references(() => users.id),
  sourceLabel: text("source_label").notNull(),
  itemCount: integer("item_count").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    syllabusNodeId: uuid("syllabus_node_id")
      .notNull()
      .references(() => syllabusNodes.id),
    origin: questionOriginEnum("origin").notNull(),
    pyqYear: smallint("pyq_year"),
    pyqShiftOrSource: text("pyq_shift_or_source"),
    stemMarkdown: text("stem_markdown").notNull(),
    optionsJson: jsonb("options_json").$type<QuestionOption[]>().notNull(),
    correctOptionId: text("correct_option_id").notNull(),
    explanationMarkdown: text("explanation_markdown").notNull(),
    diagramAssetId: uuid("diagram_asset_id").references(() => diagramAssets.id),
    difficulty: difficultyLevelEnum("difficulty").notNull().default("MEDIUM"),
    status: contentStatusEnum("status").notNull().default("DRAFT"),
    isSampleFixture: boolean("is_sample_fixture").notNull().default(false),
    importBatchId: uuid("import_batch_id").references(() => importBatches.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_questions_node_status").on(table.syllabusNodeId, table.status),
    check(
      "chk_pyq_has_year",
      sql`${table.origin} <> 'PYQ' OR (${table.pyqYear} IS NOT NULL AND ${table.pyqShiftOrSource} IS NOT NULL)`,
    ),
  ],
);

export const papers = pgTable(
  "papers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    mode: paperModeEnum("mode").notNull(),
    subjectScope: subjectTypeEnum("subject_scope").array().notNull(),
    examConfigId: uuid("exam_config_id")
      .notNull()
      .references(() => examConfigs.id),
    questionIdsOrdered: uuid("question_ids_ordered").array().notNull(),
    scheduledDate: date("scheduled_date"),
    status: contentStatusEnum("status").notNull().default("DRAFT"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_papers_scheduled").on(table.scheduledDate, table.mode, table.status),
  ],
);

export const testAttempts = pgTable(
  "test_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    paperId: uuid("paper_id")
      .notNull()
      .references(() => papers.id),
    status: attemptStatusEnum("status").notNull().default("IDLE"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    lastResumedAt: timestamp("last_resumed_at", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    elapsedSeconds: integer("elapsed_seconds").notNull().default(0),
    rawScore: numeric("raw_score", { precision: 7, scale: 2 }),
    accuracyPct: numeric("accuracy_pct", { precision: 5, scale: 2 }),
    submitIdempotencyKey: text("submit_idempotency_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_attempts_user_status").on(table.userId, table.status),
    uniqueIndex("idx_attempts_idempotency").on(
      table.userId,
      table.paperId,
      table.submitIdempotencyKey,
    ),
  ],
);

export const attemptAnswers = pgTable(
  "attempt_answers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => testAttempts.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id),
    selectedOptionId: text("selected_option_id"),
    isMarkedReview: boolean("is_marked_review").notNull().default(false),
    isVisited: boolean("is_visited").notNull().default(false),
    dwellMs: integer("dwell_ms").notNull().default(0),
    isCorrect: boolean("is_correct"),
    marksAwarded: numeric("marks_awarded", { precision: 5, scale: 2 }),
    clientUpdatedAt: timestamp("client_updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("idx_attempt_answer_unique").on(table.attemptId, table.questionId)],
);

export const popupMcqs = pgTable("popup_mcqs", {
  id: uuid("id").defaultRandom().primaryKey(),
  syllabusNodeId: uuid("syllabus_node_id")
    .notNull()
    .references(() => syllabusNodes.id),
  prompt: text("prompt").notNull(),
  optionsJson: jsonb("options_json").$type<QuestionOption[]>().notNull(),
  correctOptionId: text("correct_option_id").notNull(),
  explanation: text("explanation").notNull(),
  sourceTag: text("source_tag").notNull(),
  status: contentStatusEnum("status").notNull().default("DRAFT"),
});

export const memes = pgTable("memes", {
  id: uuid("id").defaultRandom().primaryKey(),
  imageUrl: text("image_url").notNull(),
  caption: text("caption").notNull(),
  subjectTag: subjectTypeEnum("subject_tag"),
  isSfw: boolean("is_sfw").notNull().default(true),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mindmaps = pgTable(
  "mindmaps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    syllabusNodeId: uuid("syllabus_node_id")
      .notNull()
      .references(() => syllabusNodes.id),
    nodesJson: jsonb("nodes_json").$type<unknown[]>().notNull(),
    edgesJson: jsonb("edges_json").$type<unknown[]>().notNull(),
    version: integer("version").notNull().default(1),
  },
  (table) => [uniqueIndex("idx_mindmap_node_version").on(table.syllabusNodeId, table.version)],
);

export const cruxSheets = pgTable(
  "crux_sheets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    syllabusNodeId: uuid("syllabus_node_id")
      .notNull()
      .references(() => syllabusNodes.id),
    title: text("title").notNull(),
    weekTag: text("week_tag").notNull(),
    contentJson: jsonb("content_json").$type<Record<string, unknown>>().notNull(),
    pdfUrl: text("pdf_url"),
    pageCountVerified: smallint("page_count_verified").notNull().default(0),
    status: contentStatusEnum("status").notNull().default("DRAFT"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "chk_crux_published_one_page",
      sql`${table.status} <> 'PUBLISHED' OR ${table.pageCountVerified} = 1`,
    ),
  ],
);

export const userStreaks = pgTable("user_streaks", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  currentStreak: integer("current_streak").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  lastQualifyingDate: date("last_qualifying_date"),
  timezone: text("timezone").notNull().default("Asia/Kolkata"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const weakTopicStats = pgTable(
  "weak_topic_stats",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    syllabusNodeId: uuid("syllabus_node_id")
      .notNull()
      .references(() => syllabusNodes.id, { onDelete: "cascade" }),
    attemptsCount: integer("attempts_count").notNull().default(0),
    correctCount: integer("correct_count").notNull().default(0),
    avgDwellMs: integer("avg_dwell_ms").notNull().default(0),
    masteryScore: numeric("mastery_score", { precision: 5, scale: 2 })
      .notNull()
      .default("0"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.syllabusNodeId] })],
);
