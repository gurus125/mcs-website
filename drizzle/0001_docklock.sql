CREATE TABLE `dl_checklist_items` (
	`id` text PRIMARY KEY NOT NULL,
	`checklist_id` text NOT NULL,
	`document_category` text NOT NULL,
	`required` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`checklist_id`) REFERENCES `dl_checklists`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dl_checklist_items_pair` ON `dl_checklist_items` (`checklist_id`,`document_category`);--> statement-breakpoint
CREATE TABLE `dl_checklists` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`purpose` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dl_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `dl_checklists_user` ON `dl_checklists` (`user_id`);--> statement-breakpoint
CREATE TABLE `dl_collection_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`collection_id` text NOT NULL,
	`document_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`collection_id`) REFERENCES `dl_collections`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`document_id`) REFERENCES `dl_documents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dl_collection_documents_pair` ON `dl_collection_documents` (`collection_id`,`document_id`);--> statement-breakpoint
CREATE TABLE `dl_collections` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dl_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `dl_collections_user` ON `dl_collections` (`user_id`);--> statement-breakpoint
CREATE TABLE `dl_custom_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dl_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dl_custom_categories_user_name` ON `dl_custom_categories` (`user_id`,`name`);--> statement-breakpoint
CREATE TABLE `dl_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`document_number` text,
	`issuing_authority` text,
	`issue_date` text,
	`expiry_date` text,
	`notes` text,
	`storage_path` text NOT NULL,
	`original_filename` text NOT NULL,
	`mime_type` text NOT NULL,
	`file_size` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dl_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `dl_documents_user` ON `dl_documents` (`user_id`);--> statement-breakpoint
CREATE INDEX `dl_documents_user_expiry` ON `dl_documents` (`user_id`,`expiry_date`);--> statement-breakpoint
CREATE TABLE `dl_notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`document_id` text NOT NULL,
	`notification_type` text NOT NULL,
	`expiry_date` text NOT NULL,
	`scheduled_for` text NOT NULL,
	`sent_at` integer,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dl_users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`document_id`) REFERENCES `dl_documents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dl_notifications_once` ON `dl_notifications` (`document_id`,`notification_type`,`expiry_date`);--> statement-breakpoint
CREATE INDEX `dl_notifications_user` ON `dl_notifications` (`user_id`);--> statement-breakpoint
CREATE TABLE `dl_password_resets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dl_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dl_password_resets_token_hash_unique` ON `dl_password_resets` (`token_hash`);--> statement-breakpoint
CREATE INDEX `dl_resets_user` ON `dl_password_resets` (`user_id`);--> statement-breakpoint
CREATE TABLE `dl_profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`full_name` text NOT NULL,
	`phone` text,
	`rank` text,
	`department` text,
	`avatar_path` text,
	`expiry_warning_days` integer DEFAULT 90 NOT NULL,
	`reminder_emails` integer DEFAULT true NOT NULL,
	`onboarded_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dl_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `dl_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dl_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dl_sessions_token_hash_unique` ON `dl_sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `dl_sessions_user` ON `dl_sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `dl_share_access_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`share_link_id` text NOT NULL,
	`event_type` text NOT NULL,
	`document_id` text,
	`metadata` text DEFAULT '{}' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`share_link_id`) REFERENCES `dl_share_links`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `dl_share_logs_link` ON `dl_share_access_logs` (`share_link_id`);--> statement-breakpoint
CREATE TABLE `dl_share_links` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`token_hint` text NOT NULL,
	`purpose` text,
	`expires_at` integer,
	`revoked_at` integer,
	`last_accessed_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dl_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dl_share_links_token_hash_unique` ON `dl_share_links` (`token_hash`);--> statement-breakpoint
CREATE INDEX `dl_share_links_user` ON `dl_share_links` (`user_id`);--> statement-breakpoint
CREATE TABLE `dl_shared_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`share_link_id` text NOT NULL,
	`document_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`share_link_id`) REFERENCES `dl_share_links`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`document_id`) REFERENCES `dl_documents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dl_shared_documents_pair` ON `dl_shared_documents` (`share_link_id`,`document_id`);--> statement-breakpoint
CREATE TABLE `dl_users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`email_verified_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dl_users_email_unique` ON `dl_users` (`email`);