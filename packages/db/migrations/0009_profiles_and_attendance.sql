CREATE TABLE `teacher_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`user_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`phone` text,
	`bank_name` text,
	`bank_account_number` text,
	`bank_account_holder` text,
	`address` text,
	`bio` text,
	`grade_levels` text DEFAULT '[]' NOT NULL,
	`rejection_reason` text,
	`reviewed_by` text,
	`reviewed_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "teacher_profiles_status_ck" CHECK("teacher_profiles"."status" in ('pending', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teacher_profiles_user_uq` ON `teacher_profiles` (`user_id`);--> statement-breakpoint
CREATE INDEX `teacher_profiles_status_idx` ON `teacher_profiles` (`status`);--> statement-breakpoint
ALTER TABLE `student_profiles` ADD `parent_name` text;--> statement-breakpoint
ALTER TABLE `student_profiles` ADD `parent_phone` text;--> statement-breakpoint
ALTER TABLE `student_profiles` ADD `notes` text;--> statement-breakpoint
ALTER TABLE `class_sessions` ADD `attendance` text DEFAULT 'scheduled' NOT NULL;
