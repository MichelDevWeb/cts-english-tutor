-- D1 ignores PRAGMA foreign_keys; defer checks instead (as in 0001). Dropping ai_jobs fires
-- ai_usage.job_id ON DELETE SET NULL, harmless here: no jobs existed before this migration.
PRAGMA defer_foreign_keys = on;--> statement-breakpoint
CREATE TABLE `__new_ai_jobs` (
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
	`output` text,
	`workflow_instance_id` text,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "ai_jobs_type_ck" CHECK("__new_ai_jobs"."type" in ('extract', 'analyze', 'lesson_plan', 'grammar', 'material', 'exercises', 'test', 'verify', 'grade_writing', 'sample')),
	CONSTRAINT "ai_jobs_status_ck" CHECK("__new_ai_jobs"."status" in ('queued', 'running', 'succeeded', 'failed', 'waiting_budget'))
);
--> statement-breakpoint
INSERT INTO `__new_ai_jobs`("id", "created_at", "updated_at", "owner_id", "type", "input", "status", "progress", "error", "attempts", "output", "workflow_instance_id") SELECT "id", "created_at", "updated_at", "owner_id", "type", "input", "status", "progress", "error", "attempts", NULL, "workflow_instance_id" FROM `ai_jobs`;--> statement-breakpoint
DROP TABLE `ai_jobs`;--> statement-breakpoint
ALTER TABLE `__new_ai_jobs` RENAME TO `ai_jobs`;--> statement-breakpoint
PRAGMA defer_foreign_keys = off;--> statement-breakpoint
CREATE INDEX `ai_jobs_owner_status_idx` ON `ai_jobs` (`owner_id`,`status`);