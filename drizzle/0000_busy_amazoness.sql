CREATE TABLE `order_activity` (
	`id` text PRIMARY KEY NOT NULL,
	`order_number` text,
	`action_id` text NOT NULL,
	`at` text NOT NULL,
	`actor` text NOT NULL,
	`kind` text NOT NULL,
	`detail_json` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `activity_action_idx` ON `order_activity` (`action_id`);--> statement-breakpoint
CREATE INDEX `activity_order_idx` ON `order_activity` (`order_number`,`at`);--> statement-breakpoint
CREATE TABLE `owner_devices` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`session_id` text NOT NULL,
	`name` text NOT NULL,
	`endpoint_hash` text NOT NULL,
	`subscription_json` text NOT NULL,
	`created_at` text NOT NULL,
	`last_seen` text NOT NULL,
	`revoked_at` text,
	`last_status` text,
	`last_error` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `devices_endpoint_idx` ON `owner_devices` (`endpoint_hash`);--> statement-breakpoint
CREATE INDEX `devices_user_idx` ON `owner_devices` (`user_id`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `enquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`name` text NOT NULL,
	`mobile` text NOT NULL,
	`email` text NOT NULL,
	`enquiry_type` text NOT NULL,
	`message` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `owner_events` (
	`id` text PRIMARY KEY NOT NULL,
	`order_number` text,
	`kind` text NOT NULL,
	`created_at` text NOT NULL,
	`payload_json` text NOT NULL,
	`available_at` text NOT NULL,
	`expanded_at` text
);
--> statement-breakpoint
CREATE INDEX `events_time_idx` ON `owner_events` (`created_at`);--> statement-breakpoint
CREATE INDEX `events_pending_idx` ON `owner_events` (`expanded_at`,`available_at`);--> statement-breakpoint
CREATE TABLE `job_health` (
	`id` text PRIMARY KEY NOT NULL,
	`last_started` text,
	`last_success` text,
	`last_error` text,
	`lease_until` text,
	`lock_token` text
);
--> statement-breakpoint
CREATE TABLE `notification_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`device_id` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`due_at` text NOT NULL,
	`claimed_at` text,
	`lock_token` text,
	`last_error` text,
	`accepted_at` text
);
--> statement-breakpoint
CREATE INDEX `jobs_due_idx` ON `notification_jobs` (`status`,`due_at`);--> statement-breakpoint
CREATE TABLE `owner_members` (
	`email` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`role` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`invited_by` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `members_user_idx` ON `owner_members` (`user_id`);--> statement-breakpoint
CREATE TABLE `message_events` (
	`id` text PRIMARY KEY NOT NULL,
	`provider_id` text NOT NULL,
	`status` text NOT NULL,
	`at` text NOT NULL,
	`received_at` text NOT NULL,
	`error_code` integer,
	`detail_json` text NOT NULL,
	`applied_at` text
);
--> statement-breakpoint
CREATE INDEX `message_events_provider_idx` ON `message_events` (`provider_id`,`at`);--> statement-breakpoint
CREATE TABLE `customer_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`order_number` text NOT NULL,
	`purpose` text NOT NULL,
	`attempt` integer DEFAULT 1 NOT NULL,
	`recipient` text NOT NULL,
	`template` text NOT NULL,
	`language` text NOT NULL,
	`status` text NOT NULL,
	`provider_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`due_at` text NOT NULL,
	`error_code` integer,
	`error_text` text,
	`handled_at` text,
	`handled_by` text,
	`action_id` text NOT NULL,
	FOREIGN KEY (`order_number`) REFERENCES `orders`(`order_number`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `messages_action_idx` ON `customer_messages` (`action_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `messages_provider_idx` ON `customer_messages` (`provider_id`);--> statement-breakpoint
CREATE INDEX `messages_order_idx` ON `customer_messages` (`order_number`,`created_at`);--> statement-breakpoint
CREATE INDEX `messages_queue_idx` ON `customer_messages` (`status`,`due_at`);--> statement-breakpoint
CREATE TABLE `order_operations` (
	`order_number` text PRIMARY KEY NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`acknowledged_at` text,
	`acknowledged_by` text,
	`delivery_at` text,
	`completed_at` text,
	`completed_by` text,
	`updated_at` text NOT NULL,
	`next_reminder_at` text,
	`reminder_count` integer DEFAULT 0 NOT NULL,
	`reminder_generation` integer DEFAULT 0 NOT NULL,
	`reminder_minutes` integer,
	`snoozed_until` text,
	`whatsapp_consent` integer DEFAULT 0 NOT NULL,
	`consent_at` text,
	`consent_version` text,
	`is_test` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`order_number`) REFERENCES `orders`(`order_number`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `operations_due_idx` ON `order_operations` (`next_reminder_at`);--> statement-breakpoint
CREATE INDEX `operations_delivery_idx` ON `order_operations` (`delivery_at`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `orders` (
	`order_number` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`payment_state` text NOT NULL,
	`fulfilment_state` text NOT NULL,
	`order_json` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `orders_created_at_idx` ON `orders` (`created_at`);--> statement-breakpoint
CREATE INDEX `orders_fulfilment_created_idx` ON `orders` (`fulfilment_state`,`created_at`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `payment_events` (
	`event_id` text PRIMARY KEY NOT NULL,
	`received_at` text NOT NULL,
	`provider` text NOT NULL,
	`payload_json` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `owner_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`json` text NOT NULL,
	`version` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `owner_event_reads` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`event_id` text NOT NULL,
	`read_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `order_requests` (
	`request_id` text PRIMARY KEY NOT NULL,
	`payload_hash` text NOT NULL,
	`order_number` text NOT NULL,
	`receipt_hash` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`order_number`) REFERENCES `orders`(`order_number`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `requests_order_idx` ON `order_requests` (`order_number`);--> statement-breakpoint
CREATE TABLE `owner_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`revoked_at` text
);
--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `owner_sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `owner_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`json` text NOT NULL,
	`version` integer DEFAULT 0 NOT NULL
);
