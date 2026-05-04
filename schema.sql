-- ============================================================
-- Khaleque Winter Festival — NeonDB Schema
-- Run this in your Neon SQL Editor to initialize the database
-- ============================================================

-- Ticket types (e.g. Solo Pass, Family Pack, etc.)
CREATE TABLE IF NOT EXISTS ticket_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price INTEGER NOT NULL, -- in BDT (paisa or taka, your choice — we use taka)
  food_qty INTEGER NOT NULL DEFAULT 1, -- how many food portions per ticket
  available_qty INTEGER, -- NULL = unlimited
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Registrations — one row per ticket purchased
CREATE TABLE IF NOT EXISTS registrations (
  id SERIAL PRIMARY KEY,
  reg_id VARCHAR(20) UNIQUE NOT NULL, -- e.g. KWF-2025-00001
  ticket_type_id INTEGER REFERENCES ticket_types(id),
  
  -- Attendee info
  full_name VARCHAR(200) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(200),
  
  -- Payment
  payment_method VARCHAR(20) NOT NULL DEFAULT 'bkash', -- bkash | nagad | bank
  payment_number VARCHAR(30), -- number used to send payment
  transaction_id VARCHAR(100), -- TrxID from bKash/Nagad
  amount_paid INTEGER NOT NULL, -- in BDT
  payment_status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | confirmed | rejected
  payment_confirmed_at TIMESTAMPTZ,
  payment_confirmed_by VARCHAR(100), -- admin who confirmed
  
  -- QR
  qr_token VARCHAR(100) UNIQUE NOT NULL, -- used in QR code URL
  
  -- Food tracking
  food_total INTEGER NOT NULL DEFAULT 1, -- copied from ticket_type.food_qty at time of registration
  food_served INTEGER NOT NULL DEFAULT 0,
  
  -- Status
  is_checked_in BOOLEAN DEFAULT FALSE,
  checked_in_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Food serving log — each food handout is a row
CREATE TABLE IF NOT EXISTS food_logs (
  id SERIAL PRIMARY KEY,
  registration_id INTEGER REFERENCES registrations(id),
  qty_served INTEGER NOT NULL DEFAULT 1, -- how many portions given in this handout
  served_by VARCHAR(100), -- optional: who scanned
  notes TEXT,
  served_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admin users (simple, no fancy auth — just hashed passwords)
CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(200) NOT NULL,
  role VARCHAR(20) DEFAULT 'staff', -- admin | staff
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- Seed ticket types
-- ============================================================
INSERT INTO ticket_types (name, description, price, food_qty, available_qty) VALUES
  ('Solo Pass', 'Single entry with 1 food portion', 500, 1, 200),
  ('Duo Pack', 'Entry for 2 with 2 food portions', 900, 2, 100),
  ('Family Pack', 'Entry for up to 4 with 3 food portions', 1500, 3, 50),
  ('VIP Pass', 'Priority entry + 2 food portions + exclusive zone access', 2500, 2, 30)
ON CONFLICT DO NOTHING;

-- ============================================================
-- Indexes for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_registrations_reg_id ON registrations(reg_id);
CREATE INDEX IF NOT EXISTS idx_registrations_qr_token ON registrations(qr_token);
CREATE INDEX IF NOT EXISTS idx_registrations_payment_status ON registrations(payment_status);
CREATE INDEX IF NOT EXISTS idx_food_logs_registration_id ON food_logs(registration_id);
