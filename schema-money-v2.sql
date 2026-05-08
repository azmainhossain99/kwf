-- Money flow v2 - run in Neon SQL Editor

-- Add received_by to registrations (which staff collected this payment)
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS received_by VARCHAR(100);

-- Recreate money_handovers with proper constraints
CREATE TABLE IF NOT EXISTS money_handovers (
  id SERIAL PRIMARY KEY,
  from_user VARCHAR(100) NOT NULL,
  to_user VARCHAR(100) NOT NULL,
  amount INTEGER NOT NULL,
  period_from TIMESTAMPTZ,
  period_to TIMESTAMPTZ,
  notes TEXT,
  confirmed_by VARCHAR(100),
  confirmed_at TIMESTAMPTZ,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_handovers_from ON money_handovers(from_user);
CREATE INDEX IF NOT EXISTS idx_handovers_status ON money_handovers(status);
CREATE INDEX IF NOT EXISTS idx_registrations_received_by ON registrations(received_by);
