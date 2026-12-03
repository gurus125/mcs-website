ALTER TABLE `dl_notifications` ADD `attempts` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `dl_share_links` ADD `token_enc` text;