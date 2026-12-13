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

CREATE TABLE IF NOT EXISTS gateway_agents (
  user_id text NOT NULL,
  client_id text NOT NULL,
  name text,
  version text,
  first_seen timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now(),
  requests bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, client_id)
);

ALTER TABLE connections ADD COLUMN IF NOT EXISTS health_log jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE connections ADD COLUMN IF NOT EXISTS tool_log jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE gateway_agents ADD COLUMN IF NOT EXISTS permissions jsonb;
