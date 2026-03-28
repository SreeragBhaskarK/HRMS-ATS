CREATE TABLE `lead_assignees` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`userId` int NOT NULL,
	`assignedAt` timestamp NOT NULL DEFAULT (now()),
	`assignedBy` int,
	CONSTRAINT `lead_assignees_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `lead_assignees` ADD CONSTRAINT `lead_assignees_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_assignees` ADD CONSTRAINT `lead_assignees_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_assignees` ADD CONSTRAINT `lead_assignees_assignedBy_users_id_fk` FOREIGN KEY (`assignedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `la_leadId_idx` ON `lead_assignees` (`leadId`);--> statement-breakpoint
CREATE INDEX `la_userId_idx` ON `lead_assignees` (`userId`);