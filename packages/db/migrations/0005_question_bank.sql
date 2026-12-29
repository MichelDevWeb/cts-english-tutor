-- T1.12: full question body (questionSchema) and one assignment per set and student.
ALTER TABLE `questions` ADD `body` text;--> statement-breakpoint
CREATE UNIQUE INDEX `assignments_set_student_uq` ON `assignments` (`set_id`,`student_id`);