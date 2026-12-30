import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "STUDENT",
  "CONTENT_EDITOR",
  "ADMIN",
]);

export const subjectTypeEnum = pgEnum("subject_type", [
  "PHYSICS",
  "CHEMISTRY",
  "BIOLOGY",
]);

export const questionOriginEnum = pgEnum("question_origin", [
  "PYQ",
  "PRACTICE",
]);

export const difficultyLevelEnum = pgEnum("difficulty_level", [
  "EASY",
  "MEDIUM",
  "HARD",
]);

export const contentStatusEnum = pgEnum("content_status", [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
]);

export const paperModeEnum = pgEnum("paper_mode", [
  "DAILY_SUBJECT",
  "FULL_LENGTH",
]);

export const attemptStatusEnum = pgEnum("attempt_status", [
  "IDLE",
  "LOADING",
  "IN_PROGRESS",
  "PAUSED",
  "SUBMITTING",
  "REVIEWED",
]);
