CREATE TABLE `class_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`teacher_id` text NOT NULL,
	`student_id` text NOT NULL,
	`slot_id` text,
	`slot_date` text,
	`date` text NOT NULL,
	`start_minute` integer NOT NULL,
	`duration_minutes` integer NOT NULL,
	`fee` integer NOT NULL,
	`plan` text DEFAULT '' NOT NULL,
	`cancelled` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`teacher_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`slot_id`) REFERENCES `schedule_slots`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "class_sessions_fee_ck" CHECK("class_sessions"."fee" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `class_sessions_slot_date_uq` ON `class_sessions` (`slot_id`,`slot_date`);--> statement-breakpoint
CREATE INDEX `class_sessions_teacher_date_idx` ON `class_sessions` (`teacher_id`,`date`);--> statement-breakpoint
CREATE INDEX `class_sessions_student_date_idx` ON `class_sessions` (`student_id`,`date`);--> statement-breakpoint
CREATE TABLE `schedule_slots` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`teacher_id` text NOT NULL,
	`student_id` text NOT NULL,
	`weekday` integer NOT NULL,
	`start_minute` integer NOT NULL,
	`duration_minutes` integer NOT NULL,
	`fee` integer NOT NULL,
	`starts_on` text NOT NULL,
	`ends_on` text,
	FOREIGN KEY (`teacher_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "schedule_slots_weekday_ck" CHECK("schedule_slots"."weekday" between 1 and 7),
	CONSTRAINT "schedule_slots_fee_ck" CHECK("schedule_slots"."fee" >= 0)
);
--> statement-breakpoint
CREATE INDEX `schedule_slots_teacher_idx` ON `schedule_slots` (`teacher_id`);--> statement-breakpoint
CREATE INDEX `schedule_slots_student_idx` ON `schedule_slots` (`student_id`);--> statement-breakpoint
CREATE TABLE `student_exams` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`teacher_id` text NOT NULL,
	`student_id` text NOT NULL,
	`title` text NOT NULL,
	`date` text NOT NULL,
	`focus` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`teacher_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `student_exams_teacher_date_idx` ON `student_exams` (`teacher_id`,`date`);--> statement-breakpoint
CREATE INDEX `student_exams_student_date_idx` ON `student_exams` (`student_id`,`date`);