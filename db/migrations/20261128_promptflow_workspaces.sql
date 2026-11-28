-- PromptFlow team workspaces. Private personal metadata is intentionally excluded.
CREATE TABLE IF NOT EXISTS public.promptflow_workspaces (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  name varchar(80) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  payload jsonb NOT NULL DEFAULT '{"prompts":[]}'::jsonb,
  revision bigint NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS promptflow_workspaces_updated_idx
  ON public.promptflow_workspaces (owner_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.promptflow_workspace_members (
  workspace_id uuid NOT NULL REFERENCES public.promptflow_workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  role varchar(16) NOT NULL DEFAULT 'editor' CHECK (role IN ('owner','admin','editor','viewer')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id)
);
CREATE INDEX IF NOT EXISTS promptflow_workspace_members_user_idx
  ON public.promptflow_workspace_members (user_id, workspace_id);

CREATE TABLE IF NOT EXISTS public.promptflow_workspace_invites (
  id uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES public.promptflow_workspaces(id) ON DELETE CASCADE,
  token_hash char(64) NOT NULL UNIQUE,
  created_by uuid NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  uses_remaining integer NOT NULL DEFAULT 5 CHECK (uses_remaining >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS promptflow_workspace_invites_expiry_idx
  ON public.promptflow_workspace_invites (expires_at);
