
CREATE TABLE report_evidence (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  report_id     INT NOT NULL,
  evidence_type ENUM('Photo','Document','Receipt','Link') NOT NULL DEFAULT 'Photo',
  file_name     VARCHAR(80) NOT NULL,
  mime_type     VARCHAR(30) NOT NULL,
  size_bytes    INT NOT NULL,
  width         INT NULL,
  height        INT NULL,
  description   VARCHAR(255) NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  INDEX idx_evidence_report (report_id)
);
