-- Add Zoom recording fields to meetings table
ALTER TABLE meetings ADD COLUMN zoomPasscode VARCHAR(64);
ALTER TABLE meetings ADD COLUMN zoomAutoRecording ENUM('none', 'local', 'cloud') NOT NULL DEFAULT 'none';
ALTER TABLE meetings ADD COLUMN zoomRecordingUrl TEXT;
ALTER TABLE meetings ADD COLUMN zoomRecordingStatus ENUM('not_recorded', 'recording', 'completed', 'processing', 'failed') NOT NULL DEFAULT 'not_recorded';
