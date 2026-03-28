CREATE TABLE `profile_section_fields` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sectionId` int NOT NULL,
	`fieldKey` varchar(64),
	`customFieldId` int,
	`label` varchar(128) NOT NULL,
	`sortOrder` int NOT NULL DEFAULT 0,
	`isRequired` boolean NOT NULL DEFAULT false,
	`isVisible` boolean NOT NULL DEFAULT true,
	`isLocked` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `profile_section_fields_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `profile_sections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(64) NOT NULL,
	`sortOrder` int NOT NULL DEFAULT 0,
	`isSystem` boolean NOT NULL DEFAULT false,
	`isActive` boolean NOT NULL DEFAULT true,
	`visibleToRoles` json NOT NULL DEFAULT ('["admin","staff","trainer","customer"]'),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `profile_sections_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `profile_section_fields` ADD CONSTRAINT `profile_section_fields_sectionId_profile_sections_id_fk` FOREIGN KEY (`sectionId`) REFERENCES `profile_sections`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profile_section_fields` ADD CONSTRAINT `profile_section_fields_customFieldId_lead_field_definitions_id_fk` FOREIGN KEY (`customFieldId`) REFERENCES `lead_field_definitions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `psf_sectionId_idx` ON `profile_section_fields` (`sectionId`);--> statement-breakpoint
CREATE INDEX `psf_customFieldId_idx` ON `profile_section_fields` (`customFieldId`);