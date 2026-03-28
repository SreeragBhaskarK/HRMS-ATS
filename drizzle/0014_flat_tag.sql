ALTER TABLE `users` ADD `passwordHash` text;--> statement-breakpoint
ALTER TABLE `users` ADD `googleAuthEnabled` boolean DEFAULT false NOT NULL;