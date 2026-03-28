CREATE TABLE `lead_assignment_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`userId` int NOT NULL,
	`action` enum('assigned','unassigned','role_changed') NOT NULL,
	`role` enum('recruiter','trainer','marketing','other') DEFAULT 'other',
	`previousRole` enum('recruiter','trainer','marketing','other'),
	`assignedBy` int,
	`changedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `lead_assignment_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lead_change_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`userId` int NOT NULL,
	`fieldName` varchar(128) NOT NULL,
	`oldValue` text,
	`newValue` text,
	`changeType` enum('field_edit','assignment_added','assignment_removed','assignment_role_changed') NOT NULL DEFAULT 'field_edit',
	`metadata` json,
	`version` int NOT NULL DEFAULT 1,
	`changedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `lead_change_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lead_edit_locks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`userId` int NOT NULL,
	`lockedAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp NOT NULL,
	`lastHeartbeat` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `lead_edit_locks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `lead_assignment_history` ADD CONSTRAINT `lead_assignment_history_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_assignment_history` ADD CONSTRAINT `lead_assignment_history_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_assignment_history` ADD CONSTRAINT `lead_assignment_history_assignedBy_users_id_fk` FOREIGN KEY (`assignedBy`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_change_history` ADD CONSTRAINT `lead_change_history_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_change_history` ADD CONSTRAINT `lead_change_history_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_edit_locks` ADD CONSTRAINT `lead_edit_locks_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_edit_locks` ADD CONSTRAINT `lead_edit_locks_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `lead_assignment_history_leadId_idx` ON `lead_assignment_history` (`leadId`);--> statement-breakpoint
CREATE INDEX `lead_assignment_history_userId_idx` ON `lead_assignment_history` (`userId`);--> statement-breakpoint
CREATE INDEX `lead_assignment_history_assignedBy_idx` ON `lead_assignment_history` (`assignedBy`);--> statement-breakpoint
CREATE INDEX `lead_assignment_history_changedAt_idx` ON `lead_assignment_history` (`changedAt`);--> statement-breakpoint
CREATE INDEX `lead_change_history_leadId_idx` ON `lead_change_history` (`leadId`);--> statement-breakpoint
CREATE INDEX `lead_change_history_userId_idx` ON `lead_change_history` (`userId`);--> statement-breakpoint
CREATE INDEX `lead_change_history_changedAt_idx` ON `lead_change_history` (`changedAt`);--> statement-breakpoint
CREATE INDEX `lead_edit_locks_leadId_idx` ON `lead_edit_locks` (`leadId`);--> statement-breakpoint
CREATE INDEX `lead_edit_locks_userId_idx` ON `lead_edit_locks` (`userId`);--> statement-breakpoint
CREATE INDEX `lead_edit_locks_expiresAt_idx` ON `lead_edit_locks` (`expiresAt`);