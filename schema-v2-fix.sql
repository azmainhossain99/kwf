-- Run this in Neon SQL Editor to fix duplicates and add missing column

-- 1. Add is_approved column if missing
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT FALSE;

-- 2. Add admin_requests table if missing
CREATE TABLE IF NOT EXISTS admin_requests (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(200) NOT NULL,
  email VARCHAR(200) NOT NULL,
  reason TEXT,
  status VARCHAR(20) DEFAULT 'pending',
  username VARCHAR(50),
  password_hash VARCHAR(200),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Add quantity column if missing
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS quantity INTEGER NOT NULL DEFAULT 1;

-- 4. Fix duplicate ticket types
DELETE FROM ticket_types WHERE id NOT IN (
  SELECT MIN(id) FROM ticket_types GROUP BY name
);

-- 5. Make sure superadmin exists and is approved
INSERT INTO admin_users (username, password_hash, role, is_approved)
VALUES ('superadmin', 'kwf-super-2025', 'superadmin', TRUE)
ON CONFLICT (username) DO UPDATE SET is_approved = TRUE, role = 'superadmin';

-- Verify: should show 4 ticket types
SELECT id, name, price FROM ticket_types ORDER BY price;
