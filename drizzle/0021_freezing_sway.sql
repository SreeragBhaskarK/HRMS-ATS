ALTER TABLE `users` ADD `teamLeadId` int;--> statement-breakpoint
ALTER TABLE `users` ADD `department` varchar(128);--> statement-breakpoint
ALTER TABLE `users` ADD `inTraining` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `trainingProgram` varchar(256);--> statement-breakpoint
ALTER TABLE `users` ADD `trainingStartDate` timestamp;--> statement-breakpoint
ALTER TABLE `users` ADD `trainingEndDate` timestamp;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_teamLeadId_users_id_fk` FOREIGN KEY (`teamLeadId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;