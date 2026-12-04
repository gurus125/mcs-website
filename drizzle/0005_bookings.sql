CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`ref` text NOT NULL,
	`batch_id` text,
	`offering_id` text,
	`course_title` text NOT NULL,
	`course_code` text NOT NULL,
	`institute_name` text NOT NULL,
	`institute_city` text NOT NULL,
	`batch_date` integer NOT NULL,
	`fee` integer,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`email` text,
	`rank` text,
	`message` text,
	`status` text DEFAULT 'REQUESTED' NOT NULL,
	`amount_paid` integer,
	`commission` integer,
	`notes` text,
	`assigned_to_id` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`batch_id`) REFERENCES `batches`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`offering_id`) REFERENCES `offerings`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`assigned_to_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_ref_unique` ON `bookings` (`ref`);--> statement-breakpoint
CREATE INDEX `booking_status` ON `bookings` (`status`);--> statement-breakpoint
CREATE INDEX `booking_batch` ON `bookings` (`batch_id`);