CREATE TABLE `institute_photos` (
	`id` text PRIMARY KEY NOT NULL,
	`institute_id` text NOT NULL,
	`url` text NOT NULL,
	`caption` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`institute_id`) REFERENCES `institutes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `institute_photos_inst` ON `institute_photos` (`institute_id`);--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`institute_id` text NOT NULL,
	`course_type_id` text,
	`name` text NOT NULL,
	`email` text,
	`rating` integer NOT NULL,
	`title` text,
	`body` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`moderated_by` text,
	`moderated_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`institute_id`) REFERENCES `institutes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`course_type_id`) REFERENCES `course_types`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `reviews_inst_status` ON `reviews` (`institute_id`,`status`);--> statement-breakpoint
ALTER TABLE `enquiries` ADD `attachment_path` text;--> statement-breakpoint
ALTER TABLE `enquiries` ADD `attachment_name` text;--> statement-breakpoint
ALTER TABLE `enquiries` ADD `attachment_mime` text;