-- ============================================================
-- KWF Games System — Run this in Neon SQL Editor
-- ============================================================

-- Game shows (e.g. "Musical Chairs Round 1", "Trivia Night")
CREATE TABLE IF NOT EXISTS games (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  game_date TIMESTAMPTZ,
  status VARCHAR(20) DEFAULT 'upcoming', -- upcoming | active | completed
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Which ticket types get access to which games (dynamic)
CREATE TABLE IF NOT EXISTS ticket_game_access (
  id SERIAL PRIMARY KEY,
  ticket_type_id INTEGER REFERENCES ticket_types(id) ON DELETE CASCADE,
  max_games INTEGER NOT NULL DEFAULT 1, -- how many games this ticket type can join
  UNIQUE(ticket_type_id)
);

-- Participants — registered into a game via QR scan
CREATE TABLE IF NOT EXISTS game_participants (
  id SERIAL PRIMARY KEY,
  game_id INTEGER REFERENCES games(id) ON DELETE CASCADE,
  registration_id INTEGER REFERENCES registrations(id) ON DELETE CASCADE,
  scanned_at TIMESTAMPTZ DEFAULT NOW(),
  result VARCHAR(20) DEFAULT 'participating', -- participating | winner | runner_up | disqualified
  prize_description TEXT,
  prize_distributed BOOLEAN DEFAULT FALSE,
  notes TEXT,
  UNIQUE(game_id, registration_id)
);

-- Seed default game access per ticket type
-- Solo Pass: 2 games, Duo Pack: 2 games, Family Pack: 3 games, VIP Pass: 3 games
INSERT INTO ticket_game_access (ticket_type_id, max_games)
SELECT id, CASE 
  WHEN name = 'Solo Pass' THEN 2
  WHEN name = 'Duo Pack' THEN 2
  WHEN name = 'Family Pack' THEN 3
  WHEN name = 'VIP Pass' THEN 3
  ELSE 1
END
FROM ticket_types
ON CONFLICT (ticket_type_id) DO UPDATE SET max_games = EXCLUDED.max_games;

-- Sample games
INSERT INTO games (name, description, status) VALUES
  ('Musical Chairs', 'Classic musical chairs — last one standing wins!', 'upcoming'),
  ('KWF Trivia Night', 'Festival trivia — test your knowledge!', 'upcoming'),
  ('Lucky Draw', 'Grand lucky draw for all registered attendees', 'upcoming')
ON CONFLICT DO NOTHING;

-- Verify
SELECT g.name, COUNT(gp.id) as participants FROM games g LEFT JOIN game_participants gp ON gp.game_id = g.id GROUP BY g.id, g.name;
