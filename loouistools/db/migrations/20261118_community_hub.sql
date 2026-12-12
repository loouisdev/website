-- Community apps: ScamRadar, StatusBoard and FreeAlternatives.
-- All public posts are held for moderation until explicitly published.
-- This migration was tested on an isolated Neon branch before production approval.
CREATE TABLE IF NOT EXISTS public.scam_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 report_type varchar(24) NOT NULL CHECK (report_type IN ('website','email','sms','message','other')),
 target_url varchar(2048),
 title varchar(140) NOT NULL CHECK (char_length(btrim(title)) BETWEEN 6 AND 140),
 summary varchar(1600) NOT NULL CHECK (char_length(btrim(summary)) BETWEEN 20 AND 1600),
 category varchar(40) NOT NULL CHECK (category IN ('phishing','fake_shop','impersonation','malware','subscription_trap','other')),
 moderation_status varchar(16) NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending','published','rejected')),
 vote_count integer NOT NULL DEFAULT 0 CHECK (vote_count >= 0),
 author_user_id uuid REFERENCES neon_auth.user(id) ON DELETE SET NULL,
 author_label varchar(40),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS scam_reports_public_idx ON public.scam_reports (moderation_status, vote_count DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS scam_reports_url_idx ON public.scam_reports (target_url);
CREATE TABLE IF NOT EXISTS public.status_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 service_name varchar(100) NOT NULL CHECK (char_length(btrim(service_name)) BETWEEN 2 AND 100),
 service_url varchar(2048),
 category varchar(40) NOT NULL CHECK (category IN ('social','gaming','cloud','developer','streaming','finance','shopping','other')),
 reported_state varchar(20) NOT NULL CHECK (reported_state IN ('operational','degraded','outage','maintenance')),
 summary varchar(1200) NOT NULL CHECK (char_length(btrim(summary)) BETWEEN 10 AND 1200),
 moderation_status varchar(16) NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending','published','rejected')),
 vote_count integer NOT NULL DEFAULT 0 CHECK (vote_count >= 0),
 author_user_id uuid REFERENCES neon_auth.user(id) ON DELETE SET NULL,
 author_label varchar(40),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS status_reports_public_idx ON public.status_reports (moderation_status, created_at DESC);
CREATE INDEX IF NOT EXISTS status_reports_service_idx ON public.status_reports (lower(service_name), created_at DESC);
CREATE TABLE IF NOT EXISTS public.software_alternatives (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 original_name varchar(120) NOT NULL CHECK (char_length(btrim(original_name)) BETWEEN 2 AND 120),
 alternative_name varchar(120) NOT NULL CHECK (char_length(btrim(alternative_name)) BETWEEN 2 AND 120),
 alternative_url varchar(2048) NOT NULL,
 category varchar(40) NOT NULL CHECK (category IN ('productivity','design','development','security','media','office','other')),
 pricing_model varchar(20) NOT NULL CHECK (pricing_model IN ('free','freemium','open_source','paid')),
 platforms varchar(160) NOT NULL,
 summary varchar(1200) NOT NULL CHECK (char_length(btrim(summary)) BETWEEN 15 AND 1200),
 moderation_status varchar(16) NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending','published','rejected')),
 vote_count integer NOT NULL DEFAULT 0 CHECK (vote_count >= 0),
 author_user_id uuid REFERENCES neon_auth.user(id) ON DELETE SET NULL,
 author_label varchar(40),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS software_alternatives_pair_uidx ON public.software_alternatives (lower(original_name), lower(alternative_name));
CREATE INDEX IF NOT EXISTS software_alternatives_public_idx ON public.software_alternatives (moderation_status, vote_count DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS software_alternatives_search_idx ON public.software_alternatives (lower(original_name), lower(alternative_name));
CREATE TABLE IF NOT EXISTS public.community_votes (
 app_key varchar(24) NOT NULL CHECK (app_key IN ('scamradar','statusboard','freealternatives')),
 item_id uuid NOT NULL,
 voter_hash char(64) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (app_key, item_id, voter_hash)
);
CREATE INDEX IF NOT EXISTS community_votes_created_idx ON public.community_votes (created_at DESC);
CREATE TABLE IF NOT EXISTS public.community_rate_limits (
 ip_hash char(64) NOT NULL,
 action varchar(24) NOT NULL CHECK (action IN ('submit_scam','submit_status','submit_alternative','vote','notice')),
 window_started_at timestamptz NOT NULL DEFAULT now(),
 request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
 PRIMARY KEY (ip_hash, action)
);
CREATE INDEX IF NOT EXISTS community_rate_limits_window_idx ON public.community_rate_limits (window_started_at);
CREATE TABLE IF NOT EXISTS public.community_notices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 app_key varchar(24) NOT NULL CHECK (app_key IN ('scamradar','statusboard','freealternatives','ideas')),
 item_id uuid NOT NULL,
 reporter_name varchar(120) NOT NULL,
 reporter_email varchar(254) NOT NULL,
 reason varchar(40) NOT NULL CHECK (reason IN ('illegal','personal_data','copyright','defamation','spam','false_information','other')),
 explanation varchar(2000) NOT NULL CHECK (char_length(btrim(explanation)) BETWEEN 20 AND 2000),
 status varchar(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','reviewed','rejected')),
 created_at timestamptz NOT NULL DEFAULT now(),
 reviewed_at timestamptz
);
CREATE INDEX IF NOT EXISTS community_notices_pending_idx ON public.community_notices (status, created_at DESC);
CREATE TABLE IF NOT EXISTS public.community_moderators (
 user_id uuid PRIMARY KEY REFERENCES neon_auth.user(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now()
);
