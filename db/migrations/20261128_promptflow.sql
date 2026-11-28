-- PromptFlow v3: private library, collections, version history and public shares.
CREATE TABLE IF NOT EXISTS public.promptflow_collections (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  name varchar(80) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  color varchar(16) NOT NULL DEFAULT '#8392df',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS promptflow_collections_name_uidx
  ON public.promptflow_collections (user_id, lower(name));

CREATE TABLE IF NOT EXISTS public.promptflow_prompts (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  collection_id uuid,
  title varchar(120) NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 20000),
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 5000),
  category varchar(60) NOT NULL DEFAULT 'Autre',
  model varchar(40) NOT NULL DEFAULT 'Tous les modèles',
  tags text[] NOT NULL DEFAULT '{}',
  versions jsonb NOT NULL DEFAULT '[]'::jsonb,
  variants jsonb NOT NULL DEFAULT '[]'::jsonb,
  favorite boolean NOT NULL DEFAULT false,
  usage_count integer NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  is_public boolean NOT NULL DEFAULT false,
  public_share_code varchar(64) UNIQUE,
  CONSTRAINT promptflow_prompt_collection_fk
    FOREIGN KEY (collection_id, user_id)
    REFERENCES public.promptflow_collections(id, user_id)
    ON DELETE SET NULL (collection_id),
  CONSTRAINT promptflow_share_code_check
    CHECK (public_share_code IS NULL OR public_share_code ~ '^[A-Za-z0-9_-]{20,64}$')
);
CREATE INDEX IF NOT EXISTS promptflow_prompts_user_updated_idx
  ON public.promptflow_prompts (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS promptflow_prompts_user_favorites_idx
  ON public.promptflow_prompts (user_id, favorite, updated_at DESC);
CREATE INDEX IF NOT EXISTS promptflow_prompts_public_idx
  ON public.promptflow_prompts (is_public, updated_at DESC) WHERE is_public = true;
CREATE INDEX IF NOT EXISTS promptflow_prompts_collection_idx
  ON public.promptflow_prompts (user_id, collection_id);

CREATE TABLE IF NOT EXISTS public.promptflow_tombstones (
  user_id uuid NOT NULL REFERENCES neon_auth.user(id) ON DELETE CASCADE,
  entity_type varchar(16) NOT NULL CHECK (entity_type IN ('prompt','collection')),
  entity_id uuid NOT NULL,
  deleted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, entity_type, entity_id)
);
CREATE INDEX IF NOT EXISTS promptflow_tombstones_user_idx
  ON public.promptflow_tombstones (user_id, deleted_at DESC);

CREATE TABLE IF NOT EXISTS public.promptflow_rate_limits (
  ip_hash char(64) NOT NULL,
  action varchar(24) NOT NULL CHECK (action IN ('optimize')),
  window_started_at timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  PRIMARY KEY (ip_hash, action)
);
CREATE INDEX IF NOT EXISTS promptflow_rate_limits_window_idx
  ON public.promptflow_rate_limits (window_started_at);
