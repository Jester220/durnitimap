CREATE TABLE report_flags (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  report_id  INT NOT NULL,
  user_id    INT NOT NULL,
  reason     ENUM('Personal information','Harassment or hate','Spam or irrelevant','False or harmful claim','Other') NOT NULL,
  details    VARCHAR(500) NULL,
  status     ENUM('Pending','Reviewed','Dismissed') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_report_flag_user (report_id, user_id),
  INDEX idx_report_flags_status_report (status, report_id)
);
