CREATE TABLE IF NOT EXISTS connections (
  id uuid PRIMARY KEY,
  user_id text NOT NULL,
  name text NOT NULL,
  slug text NOT NULL,
  url text NOT NULL,
  auth_type text NOT NULL CHECK (auth_type IN ('none', 'api_key', 'oauth')),
  credential text,
  status text NOT NULL DEFAULT 'untested' CHECK (status IN ('untested', 'connected', 'error', 'authorization_required')),
  tool_count integer NOT NULL DEFAULT 0 CHECK (tool_count >= 0),
  last_tested_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, slug)
);
CREATE INDEX IF NOT EXISTS connections_user_id_idx ON connections(user_id);
CREATE TABLE IF NOT EXISTS oauth_states (
  state_hash text PRIMARY KEY,
  user_id text NOT NULL,
  connection_id uuid NOT NULL REFERENCES connections(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS oauth_states_expiry_idx ON oauth_states(expires_at);
