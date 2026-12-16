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

GRANT kozar_runtime TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;
GRANT USAGE ON SCHEMA public TO kozar_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.connections, public.gateway_agents TO kozar_runtime;
GRANT SELECT, INSERT, DELETE ON public.oauth_states TO kozar_runtime;

ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connections FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS kozar_connections_owner ON public.connections;
CREATE POLICY kozar_connections_owner ON public.connections FOR ALL TO kozar_runtime
  USING (user_id = nullif(current_setting('kozar.user_id', true), ''))
  WITH CHECK (user_id = nullif(current_setting('kozar.user_id', true), ''));

ALTER TABLE public.gateway_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gateway_agents FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS kozar_agents_owner ON public.gateway_agents;
CREATE POLICY kozar_agents_owner ON public.gateway_agents FOR ALL TO kozar_runtime
  USING (user_id = nullif(current_setting('kozar.user_id', true), ''))
  WITH CHECK (user_id = nullif(current_setting('kozar.user_id', true), ''));

ALTER TABLE public.oauth_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.oauth_states FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS kozar_states_owner ON public.oauth_states;
CREATE POLICY kozar_states_owner ON public.oauth_states FOR ALL TO kozar_runtime
  USING (user_id = nullif(current_setting('kozar.user_id', true), ''))
  WITH CHECK (
    user_id = nullif(current_setting('kozar.user_id', true), '')
    AND EXISTS (
      SELECT 1 FROM public.connections AS c
      WHERE c.id = oauth_states.connection_id AND c.user_id = oauth_states.user_id
    )
  );

CREATE TABLE IF NOT EXISTS public.local_inventory (
  user_id text NOT NULL,
  client_id text NOT NULL,
  servers jsonb NOT NULL,
  seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, client_id)
);
ALTER TABLE public.local_inventory ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.local_inventory FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.local_inventory TO kozar_runtime;
DROP POLICY IF EXISTS local_owner ON public.local_inventory;
CREATE POLICY local_owner ON public.local_inventory FOR ALL TO kozar_runtime
  USING (user_id = nullif(current_setting('kozar.user_id', true), ''))
  WITH CHECK (user_id = nullif(current_setting('kozar.user_id', true), ''));

CREATE TABLE IF NOT EXISTS public.cli_approvals (
  challenge text PRIMARY KEY,
  user_id text NOT NULL,
  permissions jsonb,
  expires_at timestamptz NOT NULL,
  consumed boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS cli_expiry_idx ON public.cli_approvals(expires_at);
ALTER TABLE public.cli_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cli_approvals FORCE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE, UPDATE(consumed) ON public.cli_approvals TO kozar_runtime;
DROP POLICY IF EXISTS cli_create ON public.cli_approvals;
CREATE POLICY cli_create ON public.cli_approvals FOR INSERT TO kozar_runtime
  WITH CHECK (user_id = nullif(current_setting('kozar.user_id', true), ''));
DROP POLICY IF EXISTS cli_read ON public.cli_approvals;
CREATE POLICY cli_read ON public.cli_approvals FOR SELECT TO kozar_runtime
  USING (challenge = nullif(current_setting('kozar.cli_challenge', true), '') OR user_id = nullif(current_setting('kozar.user_id', true), ''));
DROP POLICY IF EXISTS cli_claim ON public.cli_approvals;
CREATE POLICY cli_claim ON public.cli_approvals FOR UPDATE TO kozar_runtime
  USING (challenge = nullif(current_setting('kozar.cli_challenge', true), '') AND NOT consumed AND expires_at > now())
  WITH CHECK (consumed AND challenge = nullif(current_setting('kozar.cli_challenge', true), ''));
DROP POLICY IF EXISTS cli_cleanup ON public.cli_approvals;
CREATE POLICY cli_cleanup ON public.cli_approvals FOR DELETE TO kozar_runtime
  USING (expires_at <= now() AND user_id = nullif(current_setting('kozar.user_id', true), ''));
