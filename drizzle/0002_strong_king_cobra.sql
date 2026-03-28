CREATE TABLE `lead_assignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`userId` int NOT NULL,
	`assignmentRole` enum('recruiter','trainer','marketing','other') NOT NULL DEFAULT 'other',
	`assignedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `lead_assignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lead_field_definitions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(64) NOT NULL,
	`label` varchar(128) NOT NULL,
	`fieldType` enum('text','number','date','dropdown','file','textarea') NOT NULL,
	`options` json,
	`isRequired` boolean NOT NULL DEFAULT false,
	`isActive` boolean NOT NULL DEFAULT true,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lead_field_definitions_id` PRIMARY KEY(`id`),
	CONSTRAINT `lead_field_definitions_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `lead_field_values` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`fieldDefinitionId` int NOT NULL,
	`value` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lead_field_values_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `lead_assignments` ADD CONSTRAINT `lead_assignments_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_assignments` ADD CONSTRAINT `lead_assignments_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_field_values` ADD CONSTRAINT `lead_field_values_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lead_field_values` ADD CONSTRAINT `lead_field_values_fieldDefinitionId_lead_field_definitions_id_fk` FOREIGN KEY (`fieldDefinitionId`) REFERENCES `lead_field_definitions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `lead_assignments_leadId_idx` ON `lead_assignments` (`leadId`);--> statement-breakpoint
CREATE INDEX `lead_assignments_userId_idx` ON `lead_assignments` (`userId`);--> statement-breakpoint
CREATE INDEX `lead_field_values_leadId_idx` ON `lead_field_values` (`leadId`);--> statement-breakpoint
CREATE INDEX `lead_field_values_fieldDef_idx` ON `lead_field_values` (`fieldDefinitionId`);