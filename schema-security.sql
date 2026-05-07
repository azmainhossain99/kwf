-- ============================================================
-- KWF Security & Event Settings — Run in Neon SQL Editor
-- ============================================================

-- Event settings table
CREATE TABLE IF NOT EXISTS event_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  title VARCHAR(200) DEFAULT 'Khaleque Winter Festival 2025',
  date VARCHAR(50) DEFAULT '',
  time VARCHAR(50) DEFAULT '',
  venue VARCHAR(200) DEFAULT '',
  address TEXT DEFAULT '',
  description TEXT DEFAULT '',
  bkash_number VARCHAR(30) DEFAULT '',
  nagad_number VARCHAR(30) DEFAULT '',
  contact_phone VARCHAR(30) DEFAULT '',
  contact_email VARCHAR(100) DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO event_settings (id) VALUES (1) ON CONFLICT DO NOTHING;

-- Audit log for all sensitive actions
CREATE TABLE IF NOT EXISTS audit_log (
  id SERIAL PRIMARY KEY,
  actor VARCHAR(100),
  action VARCHAR(100) NOT NULL,
  target_table VARCHAR(50),
  target_id INTEGER,
  details JSONB,
  ip_address VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rate limiting table (track failed login attempts)
CREATE TABLE IF NOT EXISTS login_attempts (
  id SERIAL PRIMARY KEY,
  username VARCHAR(100),
  ip_address VARCHAR(50),
  success BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Soft delete for registrations (never actually delete, just mark)
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE;
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS deleted_by VARCHAR(100);

-- Backup view — always shows all data including soft-deleted
CREATE OR REPLACE VIEW registrations_all AS
  SELECT * FROM registrations;

-- Normal view filters deleted
CREATE OR REPLACE VIEW registrations_active AS
  SELECT * FROM registrations WHERE is_deleted = FALSE;

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_audit_log_created ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_attempts_username ON login_attempts(username, created_at);

-- Verify
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;

-- Add schedule column to event_settings
ALTER TABLE event_settings ADD COLUMN IF NOT EXISTS schedule JSONB DEFAULT '[]';
