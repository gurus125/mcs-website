PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_offerings` (
	`id` text PRIMARY KEY NOT NULL,
	`course_type_id` text NOT NULL,
	`institute_id` text NOT NULL,
	`fee` integer,
	`fee_note` text,
	`fee_source` text,
	`mode` text,
	`eligibility` text,
	`accreditation` text,
	`description` text,
	`published` integer DEFAULT true NOT NULL,
	`created_by` text,
	`updated_by` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`course_type_id`) REFERENCES `course_types`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`institute_id`) REFERENCES `institutes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_offerings`("id", "course_type_id", "institute_id", "fee", "fee_note", "fee_source", "mode", "eligibility", "accreditation", "description", "published", "created_by", "updated_by", "created_at", "updated_at") SELECT "id", "course_type_id", "institute_id", "fee", "fee_note", NULL, "mode", "eligibility", "accreditation", "description", "published", "created_by", "updated_by", "created_at", "updated_at" FROM `offerings`;--> statement-breakpoint
DROP TABLE `offerings`;--> statement-breakpoint
ALTER TABLE `__new_offerings` RENAME TO `offerings`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `offering_type_institute` ON `offerings` (`course_type_id`,`institute_id`);--> statement-breakpoint
ALTER TABLE `institutes` ADD `mti_number` text;--> statement-breakpoint
ALTER TABLE `institutes` ADD `source_note` text;--> statement-breakpoint
ALTER TABLE `institutes` ADD `checked_at` integer;