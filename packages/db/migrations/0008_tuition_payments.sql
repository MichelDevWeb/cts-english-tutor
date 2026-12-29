CREATE TABLE `tuition_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`teacher_id` text NOT NULL,
	`student_id` text NOT NULL,
	`month` text NOT NULL,
	`amount` integer NOT NULL,
	`paid_on` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`teacher_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "tuition_payments_amount_ck" CHECK("tuition_payments"."amount" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tuition_payments_student_month_uq` ON `tuition_payments` (`student_id`,`month`);--> statement-breakpoint
CREATE INDEX `tuition_payments_teacher_month_idx` ON `tuition_payments` (`teacher_id`,`month`);