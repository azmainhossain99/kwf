-- ============================================================
-- KWF Money Flow Tracking
-- Run this in Neon SQL Editor
-- ============================================================

-- Money handover log — tracks money moving between people
CREATE TABLE IF NOT EXISTS money_handovers (
  id SERIAL PRIMARY KEY,
  from_user VARCHAR(100) NOT NULL,       -- who is giving money (staff username or name)
  to_user VARCHAR(100) NOT NULL,         -- who is receiving (superadmin or senior staff)
  amount INTEGER NOT NULL,               -- in BDT
  period_from TIMESTAMPTZ,               -- period this covers (start)
  period_to TIMESTAMPTZ,                 -- period this covers (end)
  notes TEXT,
  registration_ids INTEGER[],            -- which registrations' payments are in this handover
  confirmed_by VARCHAR(100),             -- superadmin who confirmed receipt
  confirmed_at TIMESTAMPTZ,
  status VARCHAR(20) DEFAULT 'pending',  -- pending | confirmed
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Running balance per staff member (how much they currently hold)
-- This is computed from registrations + handovers, but we keep a snapshot
CREATE TABLE IF NOT EXISTS staff_balances (
  id SERIAL PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  display_name VARCHAR(200),
  current_balance INTEGER DEFAULT 0,  -- money they currently hold (BDT)
  total_collected INTEGER DEFAULT 0,  -- total ever collected
  total_handed_over INTEGER DEFAULT 0,
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_money_handovers_from ON money_handovers(from_user);
CREATE INDEX IF NOT EXISTS idx_money_handovers_status ON money_handovers(status);
