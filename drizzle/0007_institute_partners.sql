CREATE TABLE `partner_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`name` text NOT NULL,
	`designation` text,
	`phone` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`institute_id` text,
	`claim_institute_id` text,
	`application` text NOT NULL,
	`staff_note` text,
	`reviewed_by` text,
	`reviewed_at` integer,
	`last_login_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`institute_id`) REFERENCES `institutes`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`claim_institute_id`) REFERENCES `institutes`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `partner_accounts_email_unique` ON `partner_accounts` (`email`);--> statement-breakpoint
CREATE INDEX `partner_institute` ON `partner_accounts` (`institute_id`);--> statement-breakpoint
CREATE INDEX `partner_status` ON `partner_accounts` (`status`);--> statement-breakpoint
CREATE TABLE `partner_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `partner_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `partner_sessions_token_hash_unique` ON `partner_sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `partner_sessions_account` ON `partner_sessions` (`account_id`);--> statement-breakpoint
ALTER TABLE `bookings` ADD `institute_reply` text;--> statement-breakpoint
ALTER TABLE `bookings` ADD `institute_reply_at` integer;