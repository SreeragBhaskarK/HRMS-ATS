-- Add hierarchical team structure support to users table
-- This migration adds manager_id field and updates role enum to include manager, team_lead, and agent

-- Step 1: Modify the role enum to include new roles
ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'staff', 'trainer', 'customer', 'manager', 'team_lead', 'agent') NOT NULL DEFAULT 'customer';

-- Step 2: Add managerId field to users table
ALTER TABLE users ADD COLUMN managerId INT AFTER role;

-- Step 3: Add foreign key constraint for managerId
ALTER TABLE users ADD CONSTRAINT fk_users_managerId FOREIGN KEY (managerId) REFERENCES users(id) ON DELETE SET NULL;

-- Step 4: Create index on managerId for better query performance
CREATE INDEX idx_users_managerId ON users(managerId);

-- Step 5: Create team_members table for tracking team relationships
CREATE TABLE IF NOT EXISTS team_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  teamId INT NOT NULL,
  memberId INT NOT NULL,
  role ENUM('manager', 'team_lead', 'agent') NOT NULL,
  joinedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (teamId) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (memberId) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_team_member (teamId, memberId),
  INDEX idx_teamId (teamId),
  INDEX idx_memberId (memberId)
);

-- Step 6: Create team_hierarchy table for tracking manager-team_lead-agent relationships
CREATE TABLE IF NOT EXISTS team_hierarchy (
  id INT AUTO_INCREMENT PRIMARY KEY,
  managerId INT NOT NULL,
  teamLeadId INT,
  agentId INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (managerId) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (teamLeadId) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (agentId) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_managerId (managerId),
  INDEX idx_teamLeadId (teamLeadId),
  INDEX idx_agentId (agentId)
);
