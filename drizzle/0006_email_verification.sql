CREATE TABLE `dl_email_verifications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`email` text NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dl_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dl_email_verifications_token_hash_unique` ON `dl_email_verifications` (`token_hash`);--> statement-breakpoint
CREATE INDEX `dl_email_verifications_user` ON `dl_email_verifications` (`user_id`);--> statement-breakpoint
ALTER TABLE `bookings` ADD `source` text DEFAULT 'WEBSITE' NOT NULL;