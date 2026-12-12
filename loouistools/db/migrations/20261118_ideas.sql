CREATE TABLE IF NOT EXISTS public.ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(100) NOT NULL CHECK (char_length(btrim(title)) BETWEEN 5 AND 100),
  description varchar(1200) NOT NULL CHECK (char_length(btrim(description)) BETWEEN 20 AND 1200),
  category varchar(32) NOT NULL CHECK (category IN ('feature', 'tool', 'design', 'bug', 'other')),
  status varchar(24) NOT NULL DEFAULT 'review' CHECK (status IN ('review', 'planned', 'in_progress', 'completed', 'declined')),
  vote_count integer NOT NULL DEFAULT 0 CHECK (vote_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ideas_public_sort_idx ON public.ideas (status, vote_count DESC, created_at DESC);
CREATE TABLE IF NOT EXISTS public.idea_votes (
  idea_id uuid NOT NULL REFERENCES public.ideas(id) ON DELETE CASCADE,
  voter_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (idea_id, voter_id)
);
CREATE INDEX IF NOT EXISTS idea_votes_created_at_idx ON public.idea_votes (created_at DESC);
CREATE TABLE IF NOT EXISTS public.idea_rate_limits (
  ip_hash char(64) NOT NULL,
  action varchar(16) NOT NULL CHECK (action IN ('submit', 'vote')),
  window_started_at timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  PRIMARY KEY (ip_hash, action)
);
CREATE INDEX IF NOT EXISTS idea_rate_limits_window_idx ON public.idea_rate_limits (window_started_at);
