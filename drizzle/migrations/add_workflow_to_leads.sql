-- Add workflow integration columns to leads table
ALTER TABLE leads
ADD COLUMN categoryId INT DEFAULT 1,
ADD COLUMN statusId INT,
ADD COLUMN backoutReasonId INT,
ADD CONSTRAINT leads_categoryId_fk FOREIGN KEY (categoryId) REFERENCES categories(id),
ADD CONSTRAINT leads_statusId_fk FOREIGN KEY (statusId) REFERENCES statuses(id),
ADD CONSTRAINT leads_backoutReasonId_fk FOREIGN KEY (backoutReasonId) REFERENCES backout_reasons(id),
ADD INDEX leads_categoryId_idx (categoryId),
ADD INDEX leads_statusId_idx (statusId),
ADD INDEX leads_backoutReasonId_idx (backoutReasonId);
