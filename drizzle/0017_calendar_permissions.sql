-- Alter calendar_events table to add new columns and rename userId to createdBy
ALTER TABLE `calendar_events` 
RENAME COLUMN `userId` TO `createdBy`,
ADD COLUMN `attendees` TEXT AFTER `location`,
ADD COLUMN `visibility` ENUM('public', 'private', 'shared') NOT NULL DEFAULT 'private' AFTER `attendees`,
ADD COLUMN `googleCalendarId` VARCHAR(256) AFTER `googleEventId`,
ADD COLUMN `isSyncedFromGoogle` BOOLEAN NOT NULL DEFAULT false AFTER `googleCalendarId`,
ADD COLUMN `isRecurring` BOOLEAN NOT NULL DEFAULT false AFTER `isSyncedFromGoogle`,
ADD COLUMN `recurrenceRule` TEXT AFTER `isRecurring`,
ADD COLUMN `color` VARCHAR(32) DEFAULT 'blue' AFTER `recurrenceRule`,
ADD INDEX `calendar_events_startTime_idx` (`startTime`),
ADD INDEX `calendar_events_visibility_idx` (`visibility`),
ADD INDEX `calendar_events_googleEventId_idx` (`googleEventId`);

-- Create calendar_event_permissions table
CREATE TABLE IF NOT EXISTS `calendar_event_permissions` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `eventId` INT NOT NULL,
  `userId` INT NOT NULL,
  `permission` ENUM('view', 'edit', 'admin') NOT NULL DEFAULT 'view',
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`eventId`) REFERENCES `calendar_events`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `calendar_event_permissions_eventId_idx` (`eventId`),
  INDEX `calendar_event_permissions_userId_idx` (`userId`)
);

-- Create calendar_subscriptions table
CREATE TABLE IF NOT EXISTS `calendar_subscriptions` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `subscriberId` INT NOT NULL,
  `calendarOwnerId` INT NOT NULL,
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`subscriberId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`calendarOwnerId`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `calendar_subscriptions_subscriberId_idx` (`subscriberId`),
  INDEX `calendar_subscriptions_calendarOwnerId_idx` (`calendarOwnerId`)
);
