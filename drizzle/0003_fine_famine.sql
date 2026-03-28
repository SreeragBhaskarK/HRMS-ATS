CREATE TABLE `lead_attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`uploaderId` int NOT NULL,
	`filename` varchar(255) NOT NULL,
	`fileUrl` text NOT NULL,
	`fileKey` varchar(512) NOT NULL,
	`mimeType` varchar(128) NOT NULL DEFAULT 'application/octet-stream',
	`fileSize` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `lead_attachments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lead_notes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`authorId` int NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lead_notes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lead_reminders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`createdBy` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`dueAt` timestamp NOT NULL,
	`isCompleted` boolean NOT NULL DEFAULT false,
	`notified` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lead_reminders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lead_tab_definitions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`label` varchar(64) NOT NULL,
	`icon` varchar(32) NOT NULL DEFAULT 'file',
	`sortOrder` int NOT NULL DEFAULT 0,
	`isDefault` boolean NOT NULL DEFAULT false,
	`isActive` boolean NOT NULL DEFAULT true,
	`visibleToRoles` json NOT NULL DEFAULT ('["admin","staff","trainer","customer"]'),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lead_tab_definitions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `note_mentions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`noteId` int NOT NULL,
	`userId` int NOT NULL,
	`notifiedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `note_mentions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `note_read_status` (
	`id` int AUTO_INCREMENT NOT NULL,
	`noteId` int NOT NULL,
	`userId` int NOT NULL,
	`deliveredAt` timestamp NOT NULL DEFAULT (now()),
	`seenAt` timestamp,
	CONSTRAINT `note_read_status_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `lead_attachments` ADD CONSTRAINT `lead_attachments_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_attachments` ADD CONSTRAINT `lead_attachments_uploaderId_users_id_fk` FOREIGN KEY (`uploaderId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_notes` ADD CONSTRAINT `lead_notes_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_notes` ADD CONSTRAINT `lead_notes_authorId_users_id_fk` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_reminders` ADD CONSTRAINT `lead_reminders_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_reminders` ADD CONSTRAINT `lead_reminders_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `note_mentions` ADD CONSTRAINT `note_mentions_noteId_lead_notes_id_fk` FOREIGN KEY (`noteId`) REFERENCES `lead_notes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `note_mentions` ADD CONSTRAINT `note_mentions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `note_read_status` ADD CONSTRAINT `note_read_status_noteId_lead_notes_id_fk` FOREIGN KEY (`noteId`) REFERENCES `lead_notes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `note_read_status` ADD CONSTRAINT `note_read_status_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `lead_attachments_leadId_idx` ON `lead_attachments` (`leadId`);--> statement-breakpoint
CREATE INDEX `lead_notes_leadId_idx` ON `lead_notes` (`leadId`);--> statement-breakpoint
CREATE INDEX `lead_notes_authorId_idx` ON `lead_notes` (`authorId`);--> statement-breakpoint
CREATE INDEX `lead_reminders_leadId_idx` ON `lead_reminders` (`leadId`);--> statement-breakpoint
CREATE INDEX `lead_reminders_dueAt_idx` ON `lead_reminders` (`dueAt`);--> statement-breakpoint
CREATE INDEX `note_mentions_noteId_idx` ON `note_mentions` (`noteId`);--> statement-breakpoint
CREATE INDEX `note_mentions_userId_idx` ON `note_mentions` (`userId`);--> statement-breakpoint
CREATE INDEX `note_read_status_noteId_idx` ON `note_read_status` (`noteId`);--> statement-breakpoint
CREATE INDEX `note_read_status_userId_idx` ON `note_read_status` (`userId`);