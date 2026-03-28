CREATE TABLE `integration_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`integrationName` varchar(64) NOT NULL,
	`encryptedConfig` text NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`lastUpdatedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `integration_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `integration_settings_integrationName_unique` UNIQUE(`integrationName`)
);
--> statement-breakpoint
ALTER TABLE `integration_settings` ADD CONSTRAINT `integration_settings_lastUpdatedBy_users_id_fk` FOREIGN KEY (`lastUpdatedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;