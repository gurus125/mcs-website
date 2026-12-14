CREATE TABLE `partner_password_resets` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `partner_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `partner_password_resets_token_hash_unique` ON `partner_password_resets` (`token_hash`);--> statement-breakpoint
CREATE INDEX `partner_resets_account` ON `partner_password_resets` (`account_id`);