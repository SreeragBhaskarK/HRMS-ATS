CREATE TABLE `ats_candidate_attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`candidateId` int NOT NULL,
	`uploaderId` int NOT NULL,
	`filename` varchar(255) NOT NULL,
	`fileUrl` text NOT NULL,
	`fileKey` varchar(512) NOT NULL,
	`mimeType` varchar(128) NOT NULL DEFAULT 'application/octet-stream',
	`fileSize` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ats_candidate_attachments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ats_candidate_notes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`candidateId` int NOT NULL,
	`authorId` int NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `ats_candidate_notes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ats_candidates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fullName` varchar(256) NOT NULL,
	`email` varchar(320),
	`phone` varchar(32),
	`currentTitle` varchar(256),
	`currentCompany` varchar(256),
	`location` varchar(256),
	`yearsOfExperience` int,
	`skills` text,
	`education` text,
	`expectedSalary` varchar(128),
	`availability` timestamp,
	`noticePeriod` varchar(128),
	`resumeUrl` text,
	`resumeKey` varchar(512),
	`status` enum('new','screening','interview','offer','onboarded','rejected','hired') NOT NULL DEFAULT 'new',
	`source` varchar(128) NOT NULL DEFAULT 'resume_upload',
	`internalNotes` text,
	`convertedToLeadId` int,
	`convertedAt` timestamp,
	`convertedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `ats_candidates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `ats_candidate_attachments` ADD CONSTRAINT `ats_candidate_attachments_candidateId_ats_candidates_id_fk` FOREIGN KEY (`candidateId`) REFERENCES `ats_candidates`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ats_candidate_attachments` ADD CONSTRAINT `ats_candidate_attachments_uploaderId_users_id_fk` FOREIGN KEY (`uploaderId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ats_candidate_notes` ADD CONSTRAINT `ats_candidate_notes_candidateId_ats_candidates_id_fk` FOREIGN KEY (`candidateId`) REFERENCES `ats_candidates`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ats_candidate_notes` ADD CONSTRAINT `ats_candidate_notes_authorId_users_id_fk` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ats_candidates` ADD CONSTRAINT `ats_candidates_convertedToLeadId_leads_id_fk` FOREIGN KEY (`convertedToLeadId`) REFERENCES `leads`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ats_candidates` ADD CONSTRAINT `ats_candidates_convertedBy_users_id_fk` FOREIGN KEY (`convertedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `ats_candidate_attachments_candidateId_idx` ON `ats_candidate_attachments` (`candidateId`);--> statement-breakpoint
CREATE INDEX `ats_candidate_notes_candidateId_idx` ON `ats_candidate_notes` (`candidateId`);--> statement-breakpoint
CREATE INDEX `ats_candidate_notes_authorId_idx` ON `ats_candidate_notes` (`authorId`);--> statement-breakpoint
CREATE INDEX `ats_candidates_email_idx` ON `ats_candidates` (`email`);--> statement-breakpoint
CREATE INDEX `ats_candidates_status_idx` ON `ats_candidates` (`status`);--> statement-breakpoint
CREATE INDEX `ats_candidates_convertedToLeadId_idx` ON `ats_candidates` (`convertedToLeadId`);