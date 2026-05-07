-- Add guest columns to game_participants
ALTER TABLE game_participants ADD COLUMN IF NOT EXISTS guest_name VARCHAR(200);
ALTER TABLE game_participants ADD COLUMN IF NOT EXISTS guest_phone VARCHAR(30);
ALTER TABLE game_participants ADD COLUMN IF NOT EXISTS is_guest BOOLEAN DEFAULT FALSE;

-- Make registration_id optional (for guests)
ALTER TABLE game_participants ALTER COLUMN registration_id DROP NOT NULL;

-- Remove the unique constraint on game_id + registration_id (guests have null reg id)
ALTER TABLE game_participants DROP CONSTRAINT IF EXISTS game_participants_game_id_registration_id_key;

-- Add a new partial unique constraint: only enforce uniqueness when registration_id is not null
CREATE UNIQUE INDEX IF NOT EXISTS game_participants_unique_reg 
  ON game_participants(game_id, registration_id) 
  WHERE registration_id IS NOT NULL;
