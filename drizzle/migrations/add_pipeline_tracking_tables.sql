-- Add department field to candidates table
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS department VARCHAR(50);

-- Create candidate_journey table
CREATE TABLE IF NOT EXISTS candidate_journey (
  id INT PRIMARY KEY AUTO_INCREMENT,
  candidate_id INT NOT NULL,
  department VARCHAR(50) NOT NULL,
  current_stage VARCHAR(100) NOT NULL,
  stage_entered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  stage_exited_at TIMESTAMP NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'in_progress', -- in_progress, completed, backout
  backout_reason VARCHAR(255) NULL,
  backout_date TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  INDEX idx_candidate_id (candidate_id),
  INDEX idx_department (department),
  INDEX idx_status (status),
  INDEX idx_stage_entered_at (stage_entered_at)
);

-- Create recruitment_activities table
CREATE TABLE IF NOT EXISTS recruitment_activities (
  id INT PRIMARY KEY AUTO_INCREMENT,
  candidate_id INT NOT NULL,
  agent_id INT NOT NULL,
  activity_type VARCHAR(50) NOT NULL, -- pitch, agreement_sent, agreement_signed, onboarded
  activity_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  outcome VARCHAR(100) NULL, -- interested, not_interested, no_answer, signed, rejected
  notes TEXT NULL,
  call_duration INT NULL, -- in minutes
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (agent_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_candidate_id (candidate_id),
  INDEX idx_agent_id (agent_id),
  INDEX idx_activity_type (activity_type),
  INDEX idx_activity_date (activity_date)
);

-- Create training_activities table
CREATE TABLE IF NOT EXISTS training_activities (
  id INT PRIMARY KEY AUTO_INCREMENT,
  candidate_id INT NOT NULL,
  trainer_id INT NOT NULL,
  training_start_date TIMESTAMP NULL,
  training_end_date TIMESTAMP NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'not_started', -- not_started, in_progress, completed, failed, backout
  score INT NULL, -- 0-100
  notes TEXT NULL,
  backout_reason VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_candidate_id (candidate_id),
  INDEX idx_trainer_id (trainer_id),
  INDEX idx_status (status),
  INDEX idx_training_start_date (training_start_date)
);

-- Create marketing_activities table
CREATE TABLE IF NOT EXISTS marketing_activities (
  id INT PRIMARY KEY AUTO_INCREMENT,
  candidate_id INT NOT NULL,
  agent_id INT NOT NULL,
  shift VARCHAR(20) NOT NULL, -- day, night
  activity_type VARCHAR(50) NOT NULL, -- screening, interview, placement
  activity_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  outcome VARCHAR(100) NULL, -- passed, failed, scheduled, completed, placed
  notes TEXT NULL,
  duration INT NULL, -- in minutes
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (agent_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_candidate_id (candidate_id),
  INDEX idx_agent_id (agent_id),
  INDEX idx_shift (shift),
  INDEX idx_activity_type (activity_type),
  INDEX idx_activity_date (activity_date)
);

-- Create activity_log table (unified logging)
CREATE TABLE IF NOT EXISTS activity_log (
  id INT PRIMARY KEY AUTO_INCREMENT,
  candidate_id INT NOT NULL,
  user_id INT NOT NULL,
  department VARCHAR(50) NOT NULL,
  activity_type VARCHAR(100) NOT NULL,
  action VARCHAR(255) NOT NULL,
  shift VARCHAR(20) NULL, -- for marketing department
  details JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_candidate_id (candidate_id),
  INDEX idx_user_id (user_id),
  INDEX idx_department (department),
  INDEX idx_created_at (created_at)
);

-- Create backout_reasons table
CREATE TABLE IF NOT EXISTS backout_reasons (
  id INT PRIMARY KEY AUTO_INCREMENT,
  candidate_id INT NOT NULL,
  department VARCHAR(50) NOT NULL,
  reason VARCHAR(255) NOT NULL,
  backout_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  INDEX idx_candidate_id (candidate_id),
  INDEX idx_department (department),
  INDEX idx_backout_date (backout_date)
);

-- Add shift field to users table if not exists
ALTER TABLE users ADD COLUMN IF NOT EXISTS shift VARCHAR(20) NULL;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_candidates_department ON candidates(department);
CREATE INDEX IF NOT EXISTS idx_candidates_status ON candidates(status);
