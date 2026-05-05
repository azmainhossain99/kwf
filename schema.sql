-- ============================================================
-- KWF Schema v2 — Run this FULL script in Neon SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS ticket_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price INTEGER NOT NULL,
  food_qty INTEGER NOT NULL DEFAULT 1,
  available_qty INTEGER,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS registrations (
  id SERIAL PRIMARY KEY,
  reg_id VARCHAR(20) UNIQUE NOT NULL,
  ticket_type_id INTEGER REFERENCES ticket_types(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  full_name VARCHAR(200) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(200),
  payment_method VARCHAR(20) NOT NULL DEFAULT 'bkash',
  payment_number VARCHAR(30),
  transaction_id VARCHAR(100),
  amount_paid INTEGER NOT NULL,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  payment_confirmed_at TIMESTAMPTZ,
  payment_confirmed_by VARCHAR(100),
  qr_token VARCHAR(100) UNIQUE NOT NULL,
  food_total INTEGER NOT NULL DEFAULT 1,
  food_served INTEGER NOT NULL DEFAULT 0,
  is_checked_in BOOLEAN DEFAULT FALSE,
  checked_in_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS food_logs (
  id SERIAL PRIMARY KEY,
  registration_id INTEGER REFERENCES registrations(id),
  qty_served INTEGER NOT NULL DEFAULT 1,
  served_by VARCHAR(100),
  notes TEXT,
  served_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(200) NOT NULL,
  role VARCHAR(20) DEFAULT 'staff',
  is_approved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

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

-- Fix duplicate ticket types
DELETE FROM ticket_types;
INSERT INTO ticket_types (name, description, price, food_qty, available_qty) VALUES
  ('Solo Pass', 'Single entry with 1 food portion', 500, 1, 200),
  ('Duo Pack', 'Entry for 2 with 2 food portions', 900, 2, 100),
  ('Family Pack', 'Entry for up to 4 with 3 food portions', 1500, 3, 50),
  ('VIP Pass', 'Priority entry + 2 food portions + exclusive zone access', 2500, 2, 30);

-- Super admin seed (password: kwf-super-2025)
INSERT INTO admin_users (username, password_hash, role, is_approved)
VALUES ('superadmin', 'kwf-super-2025', 'superadmin', TRUE)
ON CONFLICT (username) DO NOTHING;

-- Add quantity column if missing (for existing DBs)
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS quantity INTEGER NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_registrations_reg_id ON registrations(reg_id);
CREATE INDEX IF NOT EXISTS idx_registrations_qr_token ON registrations(qr_token);
CREATE INDEX IF NOT EXISTS idx_registrations_payment_status ON registrations(payment_status);
CREATE INDEX IF NOT EXISTS idx_food_logs_registration_id ON food_logs(registration_id);
