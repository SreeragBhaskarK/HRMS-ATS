CREATE TABLE `notification_deliveries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`notificationEventId` int NOT NULL,
	`recipientId` int NOT NULL,
	`channel` enum('websocket','email','sms','in_app') NOT NULL,
	`status` enum('pending','sent','delivered','failed','read') NOT NULL DEFAULT 'pending',
	`deliveredAt` timestamp,
	`readAt` timestamp,
	`failureReason` text,
	`retryCount` int NOT NULL DEFAULT 0,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `notification_deliveries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notification_engagement` (
	`id` int AUTO_INCREMENT NOT NULL,
	`notificationEventId` int NOT NULL,
	`userId` int NOT NULL,
	`action` enum('viewed','clicked','dismissed','archived') NOT NULL,
	`actionUrl` text,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notification_engagement_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notification_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`notificationId` varchar(64) NOT NULL,
	`type` enum('stage_changed','bottleneck_detected','shift_change','placement_success') NOT NULL,
	`department` enum('recruitment','training','marketing') NOT NULL,
	`severity` enum('low','medium','high') NOT NULL,
	`title` text NOT NULL,
	`message` text NOT NULL,
	`senderId` int,
	`candidateId` int,
	`candidateName` varchar(255),
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notification_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `notification_events_notificationId_unique` UNIQUE(`notificationId`)
);
--> statement-breakpoint
CREATE TABLE `notification_stats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`date` varchar(10) NOT NULL,
	`department` enum('recruitment','training','marketing') NOT NULL,
	`totalSent` int NOT NULL DEFAULT 0,
	`totalDelivered` int NOT NULL DEFAULT 0,
	`totalRead` int NOT NULL DEFAULT 0,
	`totalClicked` int NOT NULL DEFAULT 0,
	`totalFailed` int NOT NULL DEFAULT 0,
	`averageReadTime` int NOT NULL DEFAULT 0,
	`engagementRate` decimal(5,2) NOT NULL DEFAULT '0.00',
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `notification_stats_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `notification_deliveries` ADD CONSTRAINT `notification_deliveries_notificationEventId_notification_events_id_fk` FOREIGN KEY (`notificationEventId`) REFERENCES `notification_events`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_deliveries` ADD CONSTRAINT `notification_deliveries_recipientId_users_id_fk` FOREIGN KEY (`recipientId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_engagement` ADD CONSTRAINT `notification_engagement_notificationEventId_notification_events_id_fk` FOREIGN KEY (`notificationEventId`) REFERENCES `notification_events`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_engagement` ADD CONSTRAINT `notification_engagement_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_events` ADD CONSTRAINT `notification_events_senderId_users_id_fk` FOREIGN KEY (`senderId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `nd_notificationEventId_idx` ON `notification_deliveries` (`notificationEventId`);--> statement-breakpoint
CREATE INDEX `nd_recipientId_idx` ON `notification_deliveries` (`recipientId`);--> statement-breakpoint
CREATE INDEX `nd_channel_idx` ON `notification_deliveries` (`channel`);--> statement-breakpoint
CREATE INDEX `nd_status_idx` ON `notification_deliveries` (`status`);--> statement-breakpoint
CREATE INDEX `nd_createdAt_idx` ON `notification_deliveries` (`createdAt`);--> statement-breakpoint
CREATE INDEX `neng_notificationEventId_idx` ON `notification_engagement` (`notificationEventId`);--> statement-breakpoint
CREATE INDEX `neng_userId_idx` ON `notification_engagement` (`userId`);--> statement-breakpoint
CREATE INDEX `neng_action_idx` ON `notification_engagement` (`action`);--> statement-breakpoint
CREATE INDEX `neng_createdAt_idx` ON `notification_engagement` (`createdAt`);--> statement-breakpoint
CREATE INDEX `ne_type_idx` ON `notification_events` (`type`);--> statement-breakpoint
CREATE INDEX `ne_department_idx` ON `notification_events` (`department`);--> statement-breakpoint
CREATE INDEX `ne_severity_idx` ON `notification_events` (`severity`);--> statement-breakpoint
CREATE INDEX `ne_createdAt_idx` ON `notification_events` (`createdAt`);--> statement-breakpoint
CREATE INDEX `ns_date_idx` ON `notification_stats` (`date`);--> statement-breakpoint
CREATE INDEX `ns_department_idx` ON `notification_stats` (`department`);--> statement-breakpoint
CREATE INDEX `ns_date_department_idx` ON `notification_stats` (`date`,`department`);