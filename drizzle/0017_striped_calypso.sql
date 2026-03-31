CREATE TABLE IF NOT EXISTS `backout_reasons` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `backout_reasons_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `calendar_event_permissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`userId` int NOT NULL,
	`permission` enum('view','edit','admin') NOT NULL DEFAULT 'view',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `calendar_event_permissions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `calendar_sharing` (
	`id` int AUTO_INCREMENT NOT NULL,
	`calendarOwnerId` int NOT NULL,
	`sharedWithUserId` int NOT NULL,
	`permission` enum('view','edit') NOT NULL DEFAULT 'view',
	`isPublic` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `calendar_sharing_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `calendar_subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subscriberId` int NOT NULL,
	`calendarOwnerId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `calendar_subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `candidate_journey` (
	`id` int AUTO_INCREMENT NOT NULL,
	`candidateId` int NOT NULL,
	`department` enum('recruitment','training','marketing') NOT NULL,
	`stage` varchar(128) NOT NULL,
	`stageEnteredAt` timestamp NOT NULL DEFAULT (now()),
	`stageExitedAt` timestamp,
	`assignedToId` int,
	`backoutReasonId` int,
	`backoutNotes` text,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `candidate_journey_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `department_activity_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`candidateJourneyId` int NOT NULL,
	`department` enum('recruitment','training','marketing') NOT NULL,
	`agentId` int NOT NULL,
	`action` varchar(255) NOT NULL,
	`details` text,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `department_activity_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `marketing_activities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`candidateJourneyId` int NOT NULL,
	`agentId` int NOT NULL,
	`shift` enum('day','night') NOT NULL,
	`activityType` enum('screening','interview','client_meeting','placement_offer','placement_confirmed','placement_failed') NOT NULL,
	`duration` int,
	`clientName` varchar(256),
	`jobTitle` varchar(256),
	`salary` decimal(12,2),
	`outcome` enum('pending','success','rejected','withdrawn') NOT NULL DEFAULT 'pending',
	`notes` text,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `marketing_activities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `recruitment_activities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`candidateJourneyId` int NOT NULL,
	`agentId` int NOT NULL,
	`activityType` enum('pitch','interested','not_interested','no_answer','agreement_sent','agreement_signed','onboarded') NOT NULL,
	`duration` int,
	`notes` text,
	`callRecordingUrl` varchar(512),
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `recruitment_activities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `resume_audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`action` enum('upload','replace','delete','restore') NOT NULL,
	`userId` int NOT NULL,
	`oldResumeKey` varchar(255),
	`newResumeKey` varchar(255),
	`reason` text,
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `resume_audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `resume_parsing_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fileName` varchar(255) NOT NULL,
	`fileSize` int NOT NULL,
	`fileType` varchar(50) NOT NULL,
	`parsingStatus` enum('success','partial','failed') NOT NULL,
	`fieldsExtracted` json,
	`extractionAccuracy` decimal(5,2) NOT NULL,
	`errorMessage` text,
	`parsingDuration` int NOT NULL,
	`userId` int NOT NULL,
	`leadId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `resume_parsing_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `resume_versions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`resumeUrl` text NOT NULL,
	`resumeKey` varchar(255) NOT NULL,
	`versionNumber` int NOT NULL,
	`isCurrent` boolean NOT NULL DEFAULT false,
	`uploadedBy` int NOT NULL,
	`uploadedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `resume_versions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `statuses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`categoryId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`color` varchar(7) NOT NULL DEFAULT '#3B82F6',
	`position` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `statuses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `team_calendar_members` (
	`id` int AUTO_INCREMENT NOT NULL,
	`calendarId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('member','editor','admin') NOT NULL DEFAULT 'member',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `team_calendar_members_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `team_calendars` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(128) NOT NULL,
	`description` text,
	`ownerId` int NOT NULL,
	`departmentId` int,
	`isActive` boolean NOT NULL DEFAULT true,
	`color` varchar(7) DEFAULT '#3b82f6',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `team_calendars_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `training_activities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`candidateJourneyId` int NOT NULL,
	`trainerId` int NOT NULL,
	`sessionType` enum('orientation','classroom','hands_on','assessment','placement_prep') NOT NULL,
	`duration` int,
	`completionStatus` enum('pending','in_progress','completed','failed') NOT NULL DEFAULT 'pending',
	`score` decimal(5,2),
	`notes` text,
	`certificateUrl` varchar(512),
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `training_activities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `user_calendar_visibility` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`isPublic` boolean NOT NULL DEFAULT false,
	`showBusyOnly` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_calendar_visibility_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_calendar_visibility_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `workflow_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`icon` varchar(50) NOT NULL DEFAULT 'layers',
	`isActive` boolean NOT NULL DEFAULT true,
	`data` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `workflow_templates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `calendar_events` DROP FOREIGN KEY `calendar_events_userId_users_id_fk`;
--> statement-breakpoint
DROP INDEX `calendar_events_userId_idx` ON `calendar_events`;--> statement-breakpoint
ALTER TABLE `calendar_events` MODIFY COLUMN `title` varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE `calendar_events` MODIFY COLUMN `location` varchar(255);--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('admin','staff','trainer','customer','manager','team_lead','agent') NOT NULL DEFAULT 'customer';--> statement-breakpoint
ALTER TABLE `calendar_events` ADD `createdBy` int NOT NULL;--> statement-breakpoint
ALTER TABLE `calendar_events` ADD `attendees` text;--> statement-breakpoint
ALTER TABLE `calendar_events` ADD `visibility` enum('public','private','shared') DEFAULT 'private' NOT NULL;--> statement-breakpoint
ALTER TABLE `calendar_events` ADD `googleCalendarId` varchar(256);--> statement-breakpoint
ALTER TABLE `calendar_events` ADD `isSyncedFromGoogle` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `calendar_events` ADD `isRecurring` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `calendar_events` ADD `recurrenceRule` text;--> statement-breakpoint
ALTER TABLE `calendar_events` ADD `color` varchar(32) DEFAULT 'blue';--> statement-breakpoint
ALTER TABLE `leads` ADD `resumeUrl` text;--> statement-breakpoint
ALTER TABLE `leads` ADD `resumeKey` varchar(512);--> statement-breakpoint
ALTER TABLE `leads` ADD `resumeUploadedAt` timestamp;--> statement-breakpoint
ALTER TABLE `leads` ADD `categoryId` int DEFAULT 1;--> statement-breakpoint
ALTER TABLE `leads` ADD `statusId` int;--> statement-breakpoint
ALTER TABLE `leads` ADD `backoutReasonId` int;--> statement-breakpoint
ALTER TABLE `meetings` ADD `zoomPasscode` varchar(64);--> statement-breakpoint
ALTER TABLE `meetings` ADD `zoomAutoRecording` enum('none','local','cloud') DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `meetings` ADD `zoomRecordingUrl` text;--> statement-breakpoint
ALTER TABLE `meetings` ADD `zoomRecordingStatus` enum('not_recorded','recording','completed','processing','failed') DEFAULT 'not_recorded' NOT NULL;--> statement-breakpoint
ALTER TABLE `team_members` ADD `hierarchicalRole` enum('manager','team_lead','agent');--> statement-breakpoint
ALTER TABLE `team_members` ADD `managerId` int;--> statement-breakpoint
ALTER TABLE `users` ADD `managerId` int;--> statement-breakpoint
ALTER TABLE `calendar_event_permissions` ADD CONSTRAINT `calendar_event_permissions_eventId_calendar_events_id_fk` FOREIGN KEY (`eventId`) REFERENCES `calendar_events`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `calendar_event_permissions` ADD CONSTRAINT `calendar_event_permissions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `calendar_sharing` ADD CONSTRAINT `calendar_sharing_calendarOwnerId_users_id_fk` FOREIGN KEY (`calendarOwnerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `calendar_sharing` ADD CONSTRAINT `calendar_sharing_sharedWithUserId_users_id_fk` FOREIGN KEY (`sharedWithUserId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `calendar_subscriptions` ADD CONSTRAINT `calendar_subscriptions_subscriberId_users_id_fk` FOREIGN KEY (`subscriberId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `calendar_subscriptions` ADD CONSTRAINT `calendar_subscriptions_calendarOwnerId_users_id_fk` FOREIGN KEY (`calendarOwnerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `candidate_journey` ADD CONSTRAINT `candidate_journey_candidateId_candidates_id_fk` FOREIGN KEY (`candidateId`) REFERENCES `candidates`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `candidate_journey` ADD CONSTRAINT `candidate_journey_assignedToId_users_id_fk` FOREIGN KEY (`assignedToId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `candidate_journey` ADD CONSTRAINT `candidate_journey_backoutReasonId_backout_reasons_id_fk` FOREIGN KEY (`backoutReasonId`) REFERENCES `backout_reasons`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `department_activity_log` ADD CONSTRAINT `dal_candidateJourneyId_cj_id_fk` FOREIGN KEY (`candidateJourneyId`) REFERENCES `candidate_journey`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `department_activity_log` ADD CONSTRAINT `department_activity_log_agentId_users_id_fk` FOREIGN KEY (`agentId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `marketing_activities` ADD CONSTRAINT `marketing_activities_candidateJourneyId_candidate_journey_id_fk` FOREIGN KEY (`candidateJourneyId`) REFERENCES `candidate_journey`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `marketing_activities` ADD CONSTRAINT `marketing_activities_agentId_users_id_fk` FOREIGN KEY (`agentId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `recruitment_activities` ADD CONSTRAINT `ra_candidateJourneyId_cj_id_fk` FOREIGN KEY (`candidateJourneyId`) REFERENCES `candidate_journey`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `recruitment_activities` ADD CONSTRAINT `recruitment_activities_agentId_users_id_fk` FOREIGN KEY (`agentId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resume_audit_logs` ADD CONSTRAINT `resume_audit_logs_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resume_audit_logs` ADD CONSTRAINT `resume_audit_logs_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resume_parsing_logs` ADD CONSTRAINT `resume_parsing_logs_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resume_parsing_logs` ADD CONSTRAINT `resume_parsing_logs_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resume_versions` ADD CONSTRAINT `resume_versions_leadId_leads_id_fk` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `resume_versions` ADD CONSTRAINT `resume_versions_uploadedBy_users_id_fk` FOREIGN KEY (`uploadedBy`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `statuses` ADD CONSTRAINT `statuses_categoryId_categories_id_fk` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team_calendar_members` ADD CONSTRAINT `team_calendar_members_calendarId_team_calendars_id_fk` FOREIGN KEY (`calendarId`) REFERENCES `team_calendars`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team_calendar_members` ADD CONSTRAINT `team_calendar_members_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team_calendars` ADD CONSTRAINT `team_calendars_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `training_activities` ADD CONSTRAINT `training_activities_candidateJourneyId_candidate_journey_id_fk` FOREIGN KEY (`candidateJourneyId`) REFERENCES `candidate_journey`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `training_activities` ADD CONSTRAINT `training_activities_trainerId_users_id_fk` FOREIGN KEY (`trainerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_calendar_visibility` ADD CONSTRAINT `user_calendar_visibility_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `calendar_event_permissions_eventId_idx` ON `calendar_event_permissions` (`eventId`);--> statement-breakpoint
CREATE INDEX `calendar_event_permissions_userId_idx` ON `calendar_event_permissions` (`userId`);--> statement-breakpoint
CREATE INDEX `calendar_sharing_calendarOwnerId_idx` ON `calendar_sharing` (`calendarOwnerId`);--> statement-breakpoint
CREATE INDEX `calendar_sharing_sharedWithUserId_idx` ON `calendar_sharing` (`sharedWithUserId`);--> statement-breakpoint
CREATE INDEX `calendar_subscriptions_subscriberId_idx` ON `calendar_subscriptions` (`subscriberId`);--> statement-breakpoint
CREATE INDEX `calendar_subscriptions_calendarOwnerId_idx` ON `calendar_subscriptions` (`calendarOwnerId`);--> statement-breakpoint
CREATE INDEX `cj_candidateId_idx` ON `candidate_journey` (`candidateId`);--> statement-breakpoint
CREATE INDEX `cj_department_idx` ON `candidate_journey` (`department`);--> statement-breakpoint
CREATE INDEX `cj_stage_idx` ON `candidate_journey` (`stage`);--> statement-breakpoint
CREATE INDEX `cj_assignedToId_idx` ON `candidate_journey` (`assignedToId`);--> statement-breakpoint
CREATE INDEX `dal_candidateJourneyId_idx` ON `department_activity_log` (`candidateJourneyId`);--> statement-breakpoint
CREATE INDEX `dal_department_idx` ON `department_activity_log` (`department`);--> statement-breakpoint
CREATE INDEX `dal_agentId_idx` ON `department_activity_log` (`agentId`);--> statement-breakpoint
CREATE INDEX `dal_createdAt_idx` ON `department_activity_log` (`createdAt`);--> statement-breakpoint
CREATE INDEX `ma_candidateJourneyId_idx` ON `marketing_activities` (`candidateJourneyId`);--> statement-breakpoint
CREATE INDEX `ma_agentId_idx` ON `marketing_activities` (`agentId`);--> statement-breakpoint
CREATE INDEX `ma_shift_idx` ON `marketing_activities` (`shift`);--> statement-breakpoint
CREATE INDEX `ma_activityType_idx` ON `marketing_activities` (`activityType`);--> statement-breakpoint
CREATE INDEX `ra_candidateJourneyId_idx` ON `recruitment_activities` (`candidateJourneyId`);--> statement-breakpoint
CREATE INDEX `ra_agentId_idx` ON `recruitment_activities` (`agentId`);--> statement-breakpoint
CREATE INDEX `ra_activityType_idx` ON `recruitment_activities` (`activityType`);--> statement-breakpoint
CREATE INDEX `team_calendar_members_calendarId_idx` ON `team_calendar_members` (`calendarId`);--> statement-breakpoint
CREATE INDEX `team_calendar_members_userId_idx` ON `team_calendar_members` (`userId`);--> statement-breakpoint
CREATE INDEX `team_calendars_ownerId_idx` ON `team_calendars` (`ownerId`);--> statement-breakpoint
CREATE INDEX `ta_candidateJourneyId_idx` ON `training_activities` (`candidateJourneyId`);--> statement-breakpoint
CREATE INDEX `ta_trainerId_idx` ON `training_activities` (`trainerId`);--> statement-breakpoint
CREATE INDEX `ta_sessionType_idx` ON `training_activities` (`sessionType`);--> statement-breakpoint
ALTER TABLE `calendar_events` ADD CONSTRAINT `calendar_events_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `leads` ADD CONSTRAINT `leads_categoryId_categories_id_fk` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `leads` ADD CONSTRAINT `leads_statusId_statuses_id_fk` FOREIGN KEY (`statusId`) REFERENCES `statuses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `leads` ADD CONSTRAINT `leads_backoutReasonId_backout_reasons_id_fk` FOREIGN KEY (`backoutReasonId`) REFERENCES `backout_reasons`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team_members` ADD CONSTRAINT `team_members_managerId_users_id_fk` FOREIGN KEY (`managerId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_managerId_users_id_fk` FOREIGN KEY (`managerId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `calendar_events_createdBy_idx` ON `calendar_events` (`createdBy`);--> statement-breakpoint
CREATE INDEX `calendar_events_startTime_idx` ON `calendar_events` (`startTime`);--> statement-breakpoint
CREATE INDEX `calendar_events_visibility_idx` ON `calendar_events` (`visibility`);--> statement-breakpoint
CREATE INDEX `calendar_events_googleEventId_idx` ON `calendar_events` (`googleEventId`);--> statement-breakpoint
CREATE INDEX `leads_categoryId_idx` ON `leads` (`categoryId`);--> statement-breakpoint
CREATE INDEX `leads_statusId_idx` ON `leads` (`statusId`);--> statement-breakpoint
CREATE INDEX `leads_backoutReasonId_idx` ON `leads` (`backoutReasonId`);--> statement-breakpoint
CREATE INDEX `tm_managerId_idx` ON `team_members` (`managerId`);--> statement-breakpoint
ALTER TABLE `calendar_events` DROP COLUMN `userId`;