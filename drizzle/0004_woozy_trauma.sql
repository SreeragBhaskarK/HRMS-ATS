CREATE TABLE `subscription_invoices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subscriptionId` int NOT NULL,
	`customerId` int NOT NULL,
	`amount` int NOT NULL DEFAULT 0,
	`type` enum('monthly','extra','manual') NOT NULL DEFAULT 'monthly',
	`status` enum('pending','paid','overdue','cancelled') NOT NULL DEFAULT 'pending',
	`stripeInvoiceId` varchar(255),
	`stripePaymentIntentId` varchar(255),
	`dueDate` timestamp NOT NULL,
	`paidAt` timestamp,
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `subscription_invoices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`customerId` int NOT NULL,
	`userId` int,
	`title` varchar(255) NOT NULL,
	`totalAmount` int NOT NULL DEFAULT 0,
	`monthlyAmount` int NOT NULL DEFAULT 0,
	`paidAmount` int NOT NULL DEFAULT 0,
	`remainingBalance` int NOT NULL DEFAULT 0,
	`durationMonths` int NOT NULL DEFAULT 12,
	`stripeSubscriptionId` varchar(255),
	`stripeCustomerId` varchar(255),
	`status` enum('active','paused','cancelled','completed') NOT NULL DEFAULT 'active',
	`startDate` timestamp NOT NULL,
	`nextDueDate` timestamp,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `subscription_invoices` ADD CONSTRAINT `subscription_invoices_subscriptionId_subscriptions_id_fk` FOREIGN KEY (`subscriptionId`) REFERENCES `subscriptions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subscription_invoices` ADD CONSTRAINT `subscription_invoices_customerId_customers_id_fk` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_customerId_customers_id_fk` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `sub_invoices_subscriptionId_idx` ON `subscription_invoices` (`subscriptionId`);--> statement-breakpoint
CREATE INDEX `sub_invoices_customerId_idx` ON `subscription_invoices` (`customerId`);--> statement-breakpoint
CREATE INDEX `sub_invoices_status_idx` ON `subscription_invoices` (`status`);--> statement-breakpoint
CREATE INDEX `sub_invoices_dueDate_idx` ON `subscription_invoices` (`dueDate`);--> statement-breakpoint
CREATE INDEX `subscriptions_customerId_idx` ON `subscriptions` (`customerId`);--> statement-breakpoint
CREATE INDEX `subscriptions_status_idx` ON `subscriptions` (`status`);