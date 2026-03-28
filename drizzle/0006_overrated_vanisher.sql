CREATE TABLE `contract_audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contractId` int NOT NULL,
	`event` enum('created','sent','viewed','signed','cancelled') NOT NULL,
	`userId` int,
	`ipAddress` varchar(64) NOT NULL,
	`userAgent` text,
	`country` varchar(128),
	`city` varchar(128),
	`location` varchar(256),
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contract_audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contracts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`title` varchar(256) NOT NULL,
	`content` text NOT NULL,
	`status` enum('draft','sent','viewed','signed','cancelled') NOT NULL DEFAULT 'draft',
	`signingToken` varchar(128),
	`tokenExpiresAt` timestamp,
	`sentAt` timestamp,
	`sentBy` int,
	`sentIp` varchar(64),
	`viewedAt` timestamp,
	`viewedIp` varchar(64),
	`viewedUserAgent` text,
	`viewedLocation` varchar(256),
	`signedAt` timestamp,
	`signedIp` varchar(64),
	`signedUserAgent` text,
	`signedLocation` varchar(256),
	`signatureData` text,
	`certificateUrl` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contracts_id` PRIMARY KEY(`id`),
	CONSTRAINT `contracts_signingToken_unique` UNIQUE(`signingToken`)
);
--> statement-breakpoint
ALTER TABLE `contract_audit_logs` ADD CONSTRAINT `contract_audit_logs_contractId_contracts_id_fk` FOREIGN KEY (`contractId`) REFERENCES `contracts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `contract_audit_logs` ADD CONSTRAINT `contract_audit_logs_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `contracts` ADD CONSTRAINT `contracts_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `contracts` ADD CONSTRAINT `contracts_sentBy_users_id_fk` FOREIGN KEY (`sentBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `cal_contractId_idx` ON `contract_audit_logs` (`contractId`);--> statement-breakpoint
CREATE INDEX `contracts_leadId_idx` ON `contracts` (`leadId`);--> statement-breakpoint
CREATE INDEX `contracts_token_idx` ON `contracts` (`signingToken`);