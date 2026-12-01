SET @db_name = DATABASE();
SET @sql = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'reports' AND COLUMN_NAME = 'verification_score'),
  'SELECT 1',
  'ALTER TABLE reports ADD COLUMN verification_score TINYINT UNSIGNED NULL'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'reports' AND COLUMN_NAME = 'evidence_score'),
  'SELECT 1',
  'ALTER TABLE reports ADD COLUMN evidence_score TINYINT UNSIGNED NULL'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'reports' AND COLUMN_NAME = 'completeness_score'),
  'SELECT 1',
  'ALTER TABLE reports ADD COLUMN completeness_score TINYINT UNSIGNED NULL'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF(
  EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'reports' AND COLUMN_NAME = 'user_information_score'),
  'SELECT 1',
  'ALTER TABLE reports ADD COLUMN user_information_score TINYINT UNSIGNED NULL'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
