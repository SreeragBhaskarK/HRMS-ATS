CREATE TABLE `candidates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fullName` varchar(256) NOT NULL,
	`email` varchar(320) NOT NULL,
	`phone` varchar(32),
	`location` varchar(256),
	`currentTitle` varchar(256),
	`currentCompany` varchar(256),
	`yearsExperience` int,
	`skills` json,
	`expectedSalary` decimal(12,2),
	`availability` varchar(64),
	`degree` varchar(256),
	`university` varchar(256),
	`graduationYear` int,
	`status` enum('screening','interview','offer','onboarding','converted','rejected') NOT NULL DEFAULT 'screening',
	`screeningNotes` text,
	`resumeUrl` text,
	`resumeKey` varchar(512),
	`source` varchar(128) NOT NULL DEFAULT 'resume_upload',
	`convertedToLeadId` int,
	`convertedAt` timestamp,
	`convertedBy` int,
	`internalNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `candidates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `candidates` ADD CONSTRAINT `candidates_convertedToLeadId_leads_id_fk` FOREIGN KEY (`convertedToLeadId`) REFERENCES `leads`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `candidates` ADD CONSTRAINT `candidates_convertedBy_users_id_fk` FOREIGN KEY (`convertedBy`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `candidates_email_idx` ON `candidates` (`email`);--> statement-breakpoint
CREATE INDEX `candidates_status_idx` ON `candidates` (`status`);--> statement-breakpoint
CREATE INDEX `candidates_convertedToLeadId_idx` ON `candidates` (`convertedToLeadId`);