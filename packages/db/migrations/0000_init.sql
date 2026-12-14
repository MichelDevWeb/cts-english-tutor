CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`role` text NOT NULL,
	`name` text NOT NULL,
	`username` text,
	`email` text,
	CONSTRAINT "users_role_ck" CHECK("users"."role" in ('admin', 'teacher', 'student', 'parent'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_username_uq` ON `users` (`username`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_uq` ON `users` (`email`);--> statement-breakpoint
CREATE INDEX `users_role_idx` ON `users` (`role`);--> statement-breakpoint
CREATE TABLE `exam_blueprints` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`kind` text NOT NULL,
	`grade_id` text NOT NULL,
	`province` text,
	`name` text NOT NULL,
	`duration_min` integer,
	`sections` text NOT NULL,
	FOREIGN KEY (`grade_id`) REFERENCES `grades`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "exam_blueprints_kind_ck" CHECK("exam_blueprints"."kind" in ('giua_ky_1', 'cuoi_ky_1', 'giua_ky_2', 'cuoi_ky_2', 'vao_10'))
);
--> statement-breakpoint
CREATE INDEX `exam_blueprints_grade_kind_idx` ON `exam_blueprints` (`grade_id`,`kind`);--> statement-breakpoint
CREATE TABLE `grades` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`level` integer NOT NULL,
	`stage` text NOT NULL,
	CONSTRAINT "grades_level_range" CHECK("grades"."level" between 1 and 12),
	CONSTRAINT "grades_stage_ck" CHECK("grades"."stage" in ('tieu_hoc', 'thcs', 'thpt'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `grades_level_uq` ON `grades` (`level`);--> statement-breakpoint
CREATE TABLE `grammar_points` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`name_vi` text,
	`level_min` integer NOT NULL,
	`level_max` integer NOT NULL,
	CONSTRAINT "grammar_points_level_range" CHECK("grammar_points"."level_min" between 1 and "grammar_points"."level_max")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `grammar_points_code_uq` ON `grammar_points` (`code`);--> statement-breakpoint
CREATE TABLE `lessons` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`unit_id` text NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`order` integer NOT NULL,
	FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "lessons_type_ck" CHECK("lessons"."type" in ('getting_started', 'closer_look_1', 'closer_look_2', 'communication', 'skills_1', 'skills_2', 'looking_back_project', 'other'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lessons_unit_order_uq` ON `lessons` (`unit_id`,`order`);--> statement-breakpoint
CREATE TABLE `textbook_series` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`publisher` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `textbook_series_code_uq` ON `textbook_series` (`code`);--> statement-breakpoint
CREATE TABLE `textbooks` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`series_id` text NOT NULL,
	`grade_id` text NOT NULL,
	`volume` integer DEFAULT 1 NOT NULL,
	`title` text NOT NULL,
	FOREIGN KEY (`series_id`) REFERENCES `textbook_series`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`grade_id`) REFERENCES `grades`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `textbooks_series_grade_volume_uq` ON `textbooks` (`series_id`,`grade_id`,`volume`);--> statement-breakpoint
CREATE TABLE `units` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`textbook_id` text NOT NULL,
	`number` integer NOT NULL,
	`title` text NOT NULL,
	`topic` text,
	FOREIGN KEY (`textbook_id`) REFERENCES `textbooks`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `units_textbook_number_uq` ON `units` (`textbook_id`,`number`);--> statement-breakpoint
CREATE TABLE `ai_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`owner_id` text NOT NULL,
	`type` text NOT NULL,
	`input` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`progress` real DEFAULT 0 NOT NULL,
	`error` text,
	`attempts` integer DEFAULT 0 NOT NULL,
	`workflow_instance_id` text,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "ai_jobs_type_ck" CHECK("ai_jobs"."type" in ('extract', 'analyze', 'lesson_plan', 'grammar', 'material', 'exercises', 'test', 'verify', 'grade_writing')),
	CONSTRAINT "ai_jobs_status_ck" CHECK("ai_jobs"."status" in ('queued', 'running', 'succeeded', 'failed', 'waiting_budget'))
);
--> statement-breakpoint
CREATE INDEX `ai_jobs_owner_status_idx` ON `ai_jobs` (`owner_id`,`status`);--> statement-breakpoint
CREATE TABLE `ai_usage` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`job_id` text,
	`user_id` text,
	`model` text NOT NULL,
	`input_tokens` integer NOT NULL,
	`output_tokens` integer NOT NULL,
	`cache_read_tokens` integer DEFAULT 0 NOT NULL,
	`cost_micro_usd` integer NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `ai_jobs`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `ai_usage_created_idx` ON `ai_usage` (`created_at`);--> statement-breakpoint
CREATE INDEX `ai_usage_user_idx` ON `ai_usage` (`user_id`);--> statement-breakpoint
CREATE TABLE `document_chunks` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`document_id` text NOT NULL,
	`page_from` integer NOT NULL,
	`page_to` integer NOT NULL,
	`content` text NOT NULL,
	`vector_id` text,
	FOREIGN KEY (`document_id`) REFERENCES `source_documents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `document_chunks_doc_idx` ON `document_chunks` (`document_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `document_chunks_vector_uq` ON `document_chunks` (`vector_id`);--> statement-breakpoint
CREATE TABLE `document_pages` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`document_id` text NOT NULL,
	`page_no` integer NOT NULL,
	`image_key` text,
	`has_text_layer` integer DEFAULT false NOT NULL,
	`ocr_markdown` text,
	`ocr_confidence` real,
	`edited_markdown` text,
	`layout` text,
	FOREIGN KEY (`document_id`) REFERENCES `source_documents`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "document_pages_confidence_range" CHECK("document_pages"."ocr_confidence" is null or "document_pages"."ocr_confidence" between 0 and 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_pages_doc_page_uq` ON `document_pages` (`document_id`,`page_no`);--> statement-breakpoint
CREATE TABLE `source_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`owner_id` text NOT NULL,
	`title` text NOT NULL,
	`kind` text NOT NULL,
	`unit_id` text,
	`status` text DEFAULT 'uploaded' NOT NULL,
	`page_count` integer,
	`storage_key` text NOT NULL,
	`sha256` text NOT NULL,
	`size_bytes` integer,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "source_documents_kind_ck" CHECK("source_documents"."kind" in ('pdf', 'images')),
	CONSTRAINT "source_documents_status_ck" CHECK("source_documents"."status" in ('uploaded', 'extracting', 'review', 'ready', 'failed'))
);
--> statement-breakpoint
CREATE INDEX `source_documents_owner_idx` ON `source_documents` (`owner_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `source_documents_owner_sha_uq` ON `source_documents` (`owner_id`,`sha256`);--> statement-breakpoint
CREATE TABLE `content_item_sources` (
	`content_item_id` text NOT NULL,
	`document_id` text NOT NULL,
	PRIMARY KEY(`content_item_id`, `document_id`),
	FOREIGN KEY (`content_item_id`) REFERENCES `content_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`document_id`) REFERENCES `source_documents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `content_items` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`owner_id` text NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`unit_id` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`current_version_id` text,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`current_version_id`) REFERENCES `content_versions`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "content_items_type_ck" CHECK("content_items"."type" in ('lesson_plan', 'grammar_sheet', 'vocab_list', 'reading_material', 'exercise_set', 'test')),
	CONSTRAINT "content_items_status_ck" CHECK("content_items"."status" in ('draft', 'approved', 'archived'))
);
--> statement-breakpoint
CREATE INDEX `content_items_owner_type_idx` ON `content_items` (`owner_id`,`type`);--> statement-breakpoint
CREATE INDEX `content_items_unit_idx` ON `content_items` (`unit_id`);--> statement-breakpoint
CREATE TABLE `content_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`item_id` text NOT NULL,
	`version_no` integer NOT NULL,
	`body` text NOT NULL,
	`created_by` text NOT NULL,
	`prompt_ref` text,
	FOREIGN KEY (`item_id`) REFERENCES `content_items`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "content_versions_author_ck" CHECK("content_versions"."created_by" in ('ai', 'teacher'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `content_versions_item_version_uq` ON `content_versions` (`item_id`,`version_no`);--> statement-breakpoint
CREATE TABLE `lesson_plan_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`schema` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lesson_plan_templates_code_uq` ON `lesson_plan_templates` (`code`);--> statement-breakpoint
CREATE TABLE `question_grammar_points` (
	`question_id` text NOT NULL,
	`grammar_point_id` text NOT NULL,
	PRIMARY KEY(`question_id`, `grammar_point_id`),
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`grammar_point_id`) REFERENCES `grammar_points`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `question_set_items` (
	`set_id` text NOT NULL,
	`question_id` text NOT NULL,
	`order` integer NOT NULL,
	`points` real DEFAULT 1 NOT NULL,
	PRIMARY KEY(`set_id`, `question_id`),
	FOREIGN KEY (`set_id`) REFERENCES `question_sets`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `question_set_items_order_uq` ON `question_set_items` (`set_id`,`order`);--> statement-breakpoint
CREATE TABLE `question_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`content_item_id` text NOT NULL,
	`title` text NOT NULL,
	`time_limit_min` integer,
	`shuffle` integer DEFAULT false NOT NULL,
	`blueprint_id` text,
	FOREIGN KEY (`content_item_id`) REFERENCES `content_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`blueprint_id`) REFERENCES `exam_blueprints`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `questions` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`owner_id` text NOT NULL,
	`type` text NOT NULL,
	`stem` text NOT NULL,
	`options` text,
	`answer` text NOT NULL,
	`explanation_vi` text,
	`skill` text NOT NULL,
	`unit_id` text,
	`difficulty` text NOT NULL,
	`source_ref` text,
	`status` text DEFAULT 'draft' NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "questions_type_ck" CHECK("questions"."type" in ('mcq', 'fill_blank', 'verb_form', 'reorder', 'rewrite', 'reading', 'error_id', 'pronunciation', 'stress', 'writing', 'speaking')),
	CONSTRAINT "questions_skill_ck" CHECK("questions"."skill" in ('vocabulary', 'grammar', 'pronunciation', 'reading', 'listening', 'writing', 'speaking')),
	CONSTRAINT "questions_difficulty_ck" CHECK("questions"."difficulty" in ('nhan_biet', 'thong_hieu', 'van_dung', 'van_dung_cao')),
	CONSTRAINT "questions_status_ck" CHECK("questions"."status" in ('draft', 'approved', 'archived'))
);
--> statement-breakpoint
CREATE INDEX `questions_owner_idx` ON `questions` (`owner_id`);--> statement-breakpoint
CREATE INDEX `questions_unit_type_idx` ON `questions` (`unit_id`,`type`);--> statement-breakpoint
CREATE TABLE `vocab_items` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`owner_id` text NOT NULL,
	`unit_id` text,
	`word` text NOT NULL,
	`ipa` text,
	`pos` text,
	`meaning_vi` text NOT NULL,
	`example` text,
	`audio_key` text,
	`status` text DEFAULT 'draft' NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "vocab_items_status_ck" CHECK("vocab_items"."status" in ('draft', 'approved', 'archived'))
);
--> statement-breakpoint
CREATE INDEX `vocab_items_unit_idx` ON `vocab_items` (`unit_id`);--> statement-breakpoint
CREATE TABLE `answers` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`attempt_id` text NOT NULL,
	`question_id` text NOT NULL,
	`response` text NOT NULL,
	`is_correct` integer,
	`points` real,
	`ai_feedback` text,
	`teacher_override` real,
	FOREIGN KEY (`attempt_id`) REFERENCES `attempts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `answers_attempt_question_uq` ON `answers` (`attempt_id`,`question_id`);--> statement-breakpoint
CREATE TABLE `assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`set_id` text NOT NULL,
	`student_id` text NOT NULL,
	`assigned_by` text NOT NULL,
	`due_at` integer,
	`mode` text DEFAULT 'practice' NOT NULL,
	`status` text DEFAULT 'assigned' NOT NULL,
	FOREIGN KEY (`set_id`) REFERENCES `question_sets`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assigned_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "assignments_mode_ck" CHECK("assignments"."mode" in ('practice', 'test')),
	CONSTRAINT "assignments_status_ck" CHECK("assignments"."status" in ('assigned', 'in_progress', 'submitted', 'graded'))
);
--> statement-breakpoint
CREATE INDEX `assignments_student_status_idx` ON `assignments` (`student_id`,`status`);--> statement-breakpoint
CREATE TABLE `attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`assignment_id` text,
	`student_id` text NOT NULL,
	`set_id` text NOT NULL,
	`started_at` integer NOT NULL,
	`submitted_at` integer,
	`score` real,
	`max_score` real,
	FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`set_id`) REFERENCES `question_sets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `attempts_student_idx` ON `attempts` (`student_id`);--> statement-breakpoint
CREATE TABLE `consents` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`student_id` text NOT NULL,
	`parent_name` text NOT NULL,
	`parent_contact` text NOT NULL,
	`granted_at` integer NOT NULL,
	`revoked_at` integer,
	`scope` text NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `consents_student_idx` ON `consents` (`student_id`);--> statement-breakpoint
CREATE TABLE `mastery` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`student_id` text NOT NULL,
	`grammar_point_id` text,
	`skill` text,
	`score` real NOT NULL,
	`last_seen_at` integer NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`grammar_point_id`) REFERENCES `grammar_points`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "mastery_one_target" CHECK(("mastery"."grammar_point_id" is null) <> ("mastery"."skill" is null)),
	CONSTRAINT "mastery_score_range" CHECK("mastery"."score" between 0 and 1),
	CONSTRAINT "mastery_skill_ck" CHECK("mastery"."skill" is null or "mastery"."skill" in ('vocabulary', 'grammar', 'pronunciation', 'reading', 'listening', 'writing', 'speaking'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `mastery_student_grammar_uq` ON `mastery` (`student_id`,`grammar_point_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `mastery_student_skill_uq` ON `mastery` (`student_id`,`skill`);--> statement-breakpoint
CREATE TABLE `srs_cards` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`student_id` text NOT NULL,
	`vocab_item_id` text,
	`question_id` text,
	`due` integer NOT NULL,
	`stability` real DEFAULT 0 NOT NULL,
	`difficulty` real DEFAULT 0 NOT NULL,
	`reps` integer DEFAULT 0 NOT NULL,
	`lapses` integer DEFAULT 0 NOT NULL,
	`state` integer DEFAULT 0 NOT NULL,
	`last_review` integer,
	FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`vocab_item_id`) REFERENCES `vocab_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "srs_cards_one_target" CHECK(("srs_cards"."vocab_item_id" is null) <> ("srs_cards"."question_id" is null))
);
--> statement-breakpoint
CREATE INDEX `srs_cards_student_due_idx` ON `srs_cards` (`student_id`,`due`);--> statement-breakpoint
CREATE TABLE `student_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`user_id` text NOT NULL,
	`teacher_id` text NOT NULL,
	`grade_id` text NOT NULL,
	`textbook_series_id` text,
	`school` text,
	`province` text,
	`goals` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`teacher_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`grade_id`) REFERENCES `grades`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`textbook_series_id`) REFERENCES `textbook_series`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `student_profiles_user_uq` ON `student_profiles` (`user_id`);--> statement-breakpoint
CREATE INDEX `student_profiles_teacher_idx` ON `student_profiles` (`teacher_id`);