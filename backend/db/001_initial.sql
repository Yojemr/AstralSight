CREATE SCHEMA IF NOT EXISTS astralsight;

CREATE TABLE IF NOT EXISTS astralsight.celestial_objects (
  id text PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS astralsight.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  email text UNIQUE NOT NULL CHECK (email = lower(email) AND char_length(email) <= 254),
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS astralsight.sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES astralsight.users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS sessions_expiration ON astralsight.sessions(expires_at);

CREATE TABLE IF NOT EXISTS astralsight.observations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES astralsight.users(id),
  object_id text NOT NULL REFERENCES astralsight.celestial_objects(id),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 100),
  observed_on date NOT NULL,
  equipment text NOT NULL DEFAULT '' CHECK (char_length(equipment) <= 120),
  photo bytea NOT NULL CHECK (octet_length(photo) BETWEEN 1 AND 8388608),
  photo_type text NOT NULL CHECK (photo_type IN ('image/jpeg', 'image/png', 'image/webp')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reason text NOT NULL DEFAULT '' CHECK (char_length(reason) <= 300),
  reviewed_by uuid REFERENCES astralsight.users(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'rejected' AND char_length(reason) > 0) OR (status <> 'rejected' AND reason = '')),
  CHECK ((status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (status <> 'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS observation_public_list
  ON astralsight.observations(created_at DESC) WHERE status = 'approved';

CREATE INDEX IF NOT EXISTS observation_author_list
  ON astralsight.observations(author_id, created_at DESC);
