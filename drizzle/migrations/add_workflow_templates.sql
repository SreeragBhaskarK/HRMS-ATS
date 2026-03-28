-- Create workflow_templates table
CREATE TABLE IF NOT EXISTS `workflow_templates` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` varchar(255) NOT NULL,
  `description` text,
  `icon` varchar(50) NOT NULL DEFAULT 'layers',
  `isActive` boolean NOT NULL DEFAULT true,
  `data` json NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert preset workflow templates
INSERT INTO `workflow_templates` (`name`, `description`, `icon`, `isActive`, `data`) VALUES
('Sales Pipeline', 'Standard sales pipeline with leads, negotiations, and closures', 'trending-up', true, JSON_OBJECT(
  'categories', JSON_ARRAY(
    JSON_OBJECT('name', 'Pipeline', 'position', 0),
    JSON_OBJECT('name', 'Onboarded', 'position', 1),
    JSON_OBJECT('name', 'Backout', 'position', 2),
    JSON_OBJECT('name', 'Placed', 'position', 3)
  ),
  'statuses', JSON_ARRAY(
    JSON_OBJECT('categoryName', 'Pipeline', 'name', 'New Lead', 'color', '#3B82F6', 'position', 0),
    JSON_OBJECT('categoryName', 'Pipeline', 'name', 'Follow Up', 'color', '#8B5CF6', 'position', 1),
    JSON_OBJECT('categoryName', 'Pipeline', 'name', 'Negotiation', 'color', '#F59E0B', 'position', 2),
    JSON_OBJECT('categoryName', 'Onboarded', 'name', 'In Training', 'color', '#10B981', 'position', 0),
    JSON_OBJECT('categoryName', 'Onboarded', 'name', 'In Marketing', 'color', '#06B6D4', 'position', 1),
    JSON_OBJECT('categoryName', 'Backout', 'name', 'Lost', 'color', '#EF4444', 'position', 0),
    JSON_OBJECT('categoryName', 'Placed', 'name', 'Placed', 'color', '#14B8A6', 'position', 0)
  ),
  'backoutReasons', JSON_ARRAY(
    JSON_OBJECT('name', 'Budget Constraints', 'position', 0),
    JSON_OBJECT('name', 'Timing Issues', 'position', 1),
    JSON_OBJECT('name', 'Competitor Selected', 'position', 2),
    JSON_OBJECT('name', 'No Response', 'position', 3),
    JSON_OBJECT('name', 'Changed Requirements', 'position', 4),
    JSON_OBJECT('name', 'Other', 'position', 5)
  )
)),
('Recruitment', 'Recruitment workflow for hiring processes', 'users', true, JSON_OBJECT(
  'categories', JSON_ARRAY(
    JSON_OBJECT('name', 'Pipeline', 'position', 0),
    JSON_OBJECT('name', 'Onboarded', 'position', 1),
    JSON_OBJECT('name', 'Backout', 'position', 2),
    JSON_OBJECT('name', 'Placed', 'position', 3)
  ),
  'statuses', JSON_ARRAY(
    JSON_OBJECT('categoryName', 'Pipeline', 'name', 'Applied', 'color', '#3B82F6', 'position', 0),
    JSON_OBJECT('categoryName', 'Pipeline', 'name', 'Screening', 'color', '#8B5CF6', 'position', 1),
    JSON_OBJECT('categoryName', 'Pipeline', 'name', 'Interview', 'color', '#F59E0B', 'position', 2),
    JSON_OBJECT('categoryName', 'Onboarded', 'name', 'Offer Extended', 'color', '#10B981', 'position', 0),
    JSON_OBJECT('categoryName', 'Backout', 'name', 'Rejected', 'color', '#EF4444', 'position', 0),
    JSON_OBJECT('categoryName', 'Placed', 'name', 'Hired', 'color', '#14B8A6', 'position', 0)
  ),
  'backoutReasons', JSON_ARRAY(
    JSON_OBJECT('name', 'Overqualified', 'position', 0),
    JSON_OBJECT('name', 'Underqualified', 'position', 1),
    JSON_OBJECT('name', 'Cultural Fit', 'position', 2),
    JSON_OBJECT('name', 'Salary Mismatch', 'position', 3),
    JSON_OBJECT('name', 'Accepted Other Offer', 'position', 4),
    JSON_OBJECT('name', 'Other', 'position', 5)
  )
)),
('Support Tickets', 'Support ticket management workflow', 'headset', true, JSON_OBJECT(
  'categories', JSON_ARRAY(
    JSON_OBJECT('name', 'Pipeline', 'position', 0),
    JSON_OBJECT('name', 'Onboarded', 'position', 1),
    JSON_OBJECT('name', 'Backout', 'position', 2),
    JSON_OBJECT('name', 'Placed', 'position', 3)
  ),
  'statuses', JSON_ARRAY(
    JSON_OBJECT('categoryName', 'Pipeline', 'name', 'New Ticket', 'color', '#3B82F6', 'position', 0),
    JSON_OBJECT('categoryName', 'Pipeline', 'name', 'In Progress', 'color', '#8B5CF6', 'position', 1),
    JSON_OBJECT('categoryName', 'Pipeline', 'name', 'Waiting for Customer', 'color', '#F59E0B', 'position', 2),
    JSON_OBJECT('categoryName', 'Onboarded', 'name', 'Resolved', 'color', '#10B981', 'position', 0),
    JSON_OBJECT('categoryName', 'Backout', 'name', 'Closed', 'color', '#EF4444', 'position', 0),
    JSON_OBJECT('categoryName', 'Placed', 'name', 'Escalated', 'color', '#14B8A6', 'position', 0)
  ),
  'backoutReasons', JSON_ARRAY(
    JSON_OBJECT('name', 'Duplicate Ticket', 'position', 0),
    JSON_OBJECT('name', 'Invalid Request', 'position', 1),
    JSON_OBJECT('name', 'User Error', 'position', 2),
    JSON_OBJECT('name', 'Out of Scope', 'position', 3),
    JSON_OBJECT('name', 'Cannot Reproduce', 'position', 4),
    JSON_OBJECT('name', 'Other', 'position', 5)
  )
));
