-- Notification Preferences Table
CREATE TABLE IF NOT EXISTS `notification_preferences` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `userId` int NOT NULL UNIQUE,
  `emailNotifications` boolean DEFAULT true,
  `toastNotifications` boolean DEFAULT true,
  `stageChangeAlerts` boolean DEFAULT true,
  `bottleneckAlerts` boolean DEFAULT true,
  `shiftChangeAlerts` boolean DEFAULT true,
  `placementAlerts` boolean DEFAULT true,
  `quietHoursEnabled` boolean DEFAULT false,
  `quietHoursStart` varchar(5),
  `quietHoursEnd` varchar(5),
  `notificationFrequency` enum('instant', 'hourly', 'daily') DEFAULT 'instant',
  `createdAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create index for faster lookups
CREATE INDEX `notification_preferences_userId_idx` ON `notification_preferences`(`userId`);
