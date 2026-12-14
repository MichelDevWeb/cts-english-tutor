PRAGMA defer_foreign_keys = on;--> statement-breakpoint
CREATE TABLE `__new_lessons` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`unit_id` text NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`order` integer NOT NULL,
	FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "lessons_type_ck" CHECK("__new_lessons"."type" in ('lesson_1', 'lesson_2', 'lesson_3', 'getting_started', 'closer_look_1', 'closer_look_2', 'communication', 'skills_1', 'skills_2', 'looking_back_project', 'language', 'reading', 'speaking', 'listening', 'writing', 'communication_culture', 'looking_back', 'project', 'other'))
);
--> statement-breakpoint
INSERT INTO `__new_lessons`("id", "created_at", "updated_at", "unit_id", "type", "title", "order") SELECT "id", "created_at", "updated_at", "unit_id", "type", "title", "order" FROM `lessons`;--> statement-breakpoint
DROP TABLE `lessons`;--> statement-breakpoint
ALTER TABLE `__new_lessons` RENAME TO `lessons`;--> statement-breakpoint
PRAGMA defer_foreign_keys = off;--> statement-breakpoint
CREATE UNIQUE INDEX `lessons_unit_order_uq` ON `lessons` (`unit_id`,`order`);