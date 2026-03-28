CREATE TABLE `email_template_attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`templateId` int NOT NULL,
	`filename` varchar(500) NOT NULL,
	`fileUrl` text NOT NULL,
	`fileKey` varchar(500) NOT NULL,
	`mimeType` varchar(100) NOT NULL,
	`size` int NOT NULL,
	`uploadedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `email_template_attachments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `email_template_attachments` ADD CONSTRAINT `email_template_attachments_templateId_email_templates_id_fk` FOREIGN KEY (`templateId`) REFERENCES `email_templates`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `email_template_attachments` ADD CONSTRAINT `email_template_attachments_uploadedBy_users_id_fk` FOREIGN KEY (`uploadedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `eta_templateId_idx` ON `email_template_attachments` (`templateId`);