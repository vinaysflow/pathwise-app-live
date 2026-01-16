-- ML Foundation: Add columns for match context and create impression tracking
-- Part of Phase 0: Data Foundation for ML Architecture Evolution

-- =============================================================================
-- 1. ADD MATCH CONTEXT TO APPLICATIONS
-- =============================================================================
-- Store the match score and classification at the time of adding to applications
-- This allows us to compare predictions vs actual outcomes for ML training

ALTER TABLE user_applications
ADD COLUMN IF NOT EXISTS match_score_at_add integer,
ADD COLUMN IF NOT EXISTS classification_at_add text CHECK (classification_at_add IN ('reach', 'match', 'safety')),
ADD COLUMN IF NOT EXISTS algorithm_version text DEFAULT 'v1.0';

COMMENT ON COLUMN user_applications.match_score_at_add IS 'Match score (0-160) at time school was added - for ML validation';
COMMENT ON COLUMN user_applications.classification_at_add IS 'Classification (reach/match/safety) at time of add - for ML validation';
COMMENT ON COLUMN user_applications.algorithm_version IS 'Version of matching algorithm used - for A/B testing';

-- =============================================================================
-- 2. CREATE SCHOOL IMPRESSIONS TABLE
-- =============================================================================
-- Track schools that users VIEW but don't add to applications
-- Critical for ML: negative signals (what users don't want) are as important as positive signals

CREATE TABLE IF NOT EXISTS school_impressions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  school_id text NOT NULL,
  school_name text,

  -- Match context at impression time
  match_score integer,
  classification text CHECK (classification IN ('reach', 'match', 'safety')),
  admission_probability numeric CHECK (admission_probability BETWEEN 0 AND 1),

  -- Engagement metrics
  dwell_time_seconds integer DEFAULT 0,
  interaction_type text NOT NULL CHECK (interaction_type IN ('list_view', 'detail_view', 'added', 'dismissed')),

  -- Source tracking
  source text DEFAULT 'results_page' CHECK (source IN ('results_page', 'search_page', 'dashboard', 'recommendations')),
  position integer, -- Position in list (for ranking quality analysis)

  -- Session context
  session_id text,

  created_at timestamp DEFAULT now()
);

-- Indexes for query performance
CREATE INDEX IF NOT EXISTS idx_impressions_user ON school_impressions(user_id);
CREATE INDEX IF NOT EXISTS idx_impressions_school ON school_impressions(school_id);
CREATE INDEX IF NOT EXISTS idx_impressions_timestamp ON school_impressions(created_at);
CREATE INDEX IF NOT EXISTS idx_impressions_user_timestamp ON school_impressions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_impressions_interaction ON school_impressions(interaction_type);

-- Row Level Security
ALTER TABLE school_impressions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own impressions"
  ON school_impressions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own impressions"
  ON school_impressions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

COMMENT ON TABLE school_impressions IS 'Track school views for ML training - captures both positive (added) and negative (viewed but not added) signals';

-- =============================================================================
-- 3. ADD OUTCOME FIELDS TO APPLICATIONS (if not exist)
-- =============================================================================
-- Enhance existing decision_result tracking with additional outcome data

ALTER TABLE user_applications
ADD COLUMN IF NOT EXISTS enrolled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS financial_aid_received numeric,
ADD COLUMN IF NOT EXISTS satisfaction_rating integer CHECK (satisfaction_rating BETWEEN 1 AND 5),
ADD COLUMN IF NOT EXISTS would_recommend boolean,
ADD COLUMN IF NOT EXISTS outcome_notes text;

COMMENT ON COLUMN user_applications.enrolled IS 'Did student actually enroll? (acceptance ≠ enrollment)';
COMMENT ON COLUMN user_applications.financial_aid_received IS 'Actual financial aid received (for aid prediction ML)';
COMMENT ON COLUMN user_applications.satisfaction_rating IS 'Post-enrollment satisfaction (1-5 stars)';
COMMENT ON COLUMN user_applications.would_recommend IS 'Would recommend this school to similar students?';

-- =============================================================================
-- 4. CREATE ML TRAINING METADATA TABLE
-- =============================================================================
-- Track which data has been used for ML training and when

CREATE TABLE IF NOT EXISTS ml_training_metadata (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  model_name text NOT NULL,
  model_version text NOT NULL,
  training_date timestamp DEFAULT now(),

  -- Training dataset info
  training_samples integer,
  validation_samples integer,
  test_samples integer,

  -- Performance metrics
  metrics jsonb, -- {auc: 0.78, accuracy: 0.82, precision: 0.75, ...}

  -- Data provenance
  data_snapshot_date timestamp,
  features_used text[],

  -- Model artifacts
  model_path text,
  config jsonb,

  -- Status
  status text DEFAULT 'training' CHECK (status IN ('training', 'validating', 'deployed', 'deprecated')),
  deployed_at timestamp,
  deprecated_at timestamp,

  notes text
);

CREATE INDEX IF NOT EXISTS idx_ml_training_model ON ml_training_metadata(model_name, model_version);
CREATE INDEX IF NOT EXISTS idx_ml_training_status ON ml_training_metadata(status);

COMMENT ON TABLE ml_training_metadata IS 'Track ML model versions, training runs, and performance metrics';

-- =============================================================================
-- 5. CREATE EXPERIMENT TRACKING TABLE
-- =============================================================================
-- For A/B testing ML models vs rule-based systems

CREATE TABLE IF NOT EXISTS experiment_metrics (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  experiment_name text NOT NULL,
  variant text NOT NULL CHECK (variant IN ('control', 'treatment')),

  -- Metrics
  metric_name text NOT NULL,
  metric_value numeric,

  -- Context
  metadata jsonb,

  created_at timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_experiment_name ON experiment_metrics(experiment_name);
CREATE INDEX IF NOT EXISTS idx_experiment_variant ON experiment_metrics(experiment_name, variant);
CREATE INDEX IF NOT EXISTS idx_experiment_user ON experiment_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_experiment_timestamp ON experiment_metrics(created_at);

-- Row Level Security
ALTER TABLE experiment_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own experiment data"
  ON experiment_metrics FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert experiment data"
  ON experiment_metrics FOR INSERT
  WITH CHECK (true); -- Allow inserts from application

COMMENT ON TABLE experiment_metrics IS 'A/B test tracking for ML vs rule-based algorithm performance';

-- =============================================================================
-- 6. CREATE SEARCH EVENTS TABLE
-- =============================================================================
-- Track search queries and results for improving search relevance

CREATE TABLE IF NOT EXISTS search_events (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,

  -- Search context
  query text,
  filters jsonb, -- {state: 'CA', acceptance_rate: [0.3, 0.6], ...}

  -- Results
  results_count integer,
  clicked_school_ids text[], -- Array of schools user clicked on

  -- Engagement
  time_to_first_click_ms integer,
  clicks_count integer DEFAULT 0,

  -- Session
  session_id text,

  created_at timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_search_user ON search_events(user_id);
CREATE INDEX IF NOT EXISTS idx_search_timestamp ON search_events(created_at);
CREATE INDEX IF NOT EXISTS idx_search_query ON search_events USING gin(to_tsvector('english', query));

-- Row Level Security
ALTER TABLE search_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own searches"
  ON search_events FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own searches"
  ON search_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

COMMENT ON TABLE search_events IS 'Track search behavior for improving search relevance and personalization';

-- =============================================================================
-- 7. ANALYTICS VIEWS (for easy querying)
-- =============================================================================

-- View: User engagement summary
CREATE OR REPLACE VIEW user_engagement_summary AS
SELECT
  u.id as user_id,
  u.email,
  u.created_at as signup_date,

  -- Activity counts
  COUNT(DISTINCT a.id) FILTER (WHERE a.activity_type = 'school_detail_viewed') as schools_viewed,
  COUNT(DISTINCT a.id) FILTER (WHERE a.activity_type = 'school_added_to_applications') as schools_added,
  COUNT(DISTINCT a.id) FILTER (WHERE a.activity_type = 'school_search') as searches_performed,
  COUNT(DISTINCT a.id) FILTER (WHERE a.activity_type LIKE 'essay_%') as essay_activities,
  COUNT(DISTINCT a.id) as total_activities,

  -- Applications
  COUNT(DISTINCT app.id) as applications_count,
  COUNT(DISTINCT app.id) FILTER (WHERE app.decision_result = 'accepted') as acceptances,
  COUNT(DISTINCT app.id) FILTER (WHERE app.decision_result = 'rejected') as rejections,

  -- Engagement recency
  MAX(a.created_at) as last_activity,

  -- Cohort
  DATE_TRUNC('week', u.created_at) as signup_week

FROM users u
LEFT JOIN user_activities a ON u.id = a.user_id
LEFT JOIN user_applications app ON u.id = app.user_id
GROUP BY u.id, u.email, u.created_at;

COMMENT ON VIEW user_engagement_summary IS 'ML Training: User engagement metrics for segmentation and personalization';

-- View: School popularity (for collaborative filtering)
CREATE OR REPLACE VIEW school_popularity AS
SELECT
  school_id,
  school_name,
  COUNT(*) as view_count,
  COUNT(*) FILTER (WHERE interaction_type = 'detail_view') as detail_views,
  COUNT(*) FILTER (WHERE interaction_type = 'added') as add_count,
  AVG(dwell_time_seconds) FILTER (WHERE dwell_time_seconds > 0) as avg_dwell_time,

  -- Conversion rate: views → adds
  CASE
    WHEN COUNT(*) > 0 THEN
      COUNT(*) FILTER (WHERE interaction_type = 'added')::float / COUNT(*)::float
    ELSE 0
  END as conversion_rate

FROM school_impressions
GROUP BY school_id, school_name
HAVING COUNT(*) >= 5; -- Min 5 impressions for statistical significance

COMMENT ON VIEW school_popularity IS 'ML Training: School engagement metrics for ranking and recommendations';

-- =============================================================================
-- 8. HELPER FUNCTIONS
-- =============================================================================

-- Function: Get user's ML feature vector (for personalization)
CREATE OR REPLACE FUNCTION get_user_ml_features(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  features jsonb;
BEGIN
  SELECT jsonb_build_object(
    -- Profile features
    'gpa_range', gpa_range,
    'sat_score', sat_score,
    'act_score', act_score,
    'budget', budget,
    'first_generation', first_generation,
    'grade', grade,

    -- Behavioral features (from activities)
    'schools_viewed_30d', (
      SELECT COUNT(*) FROM user_activities
      WHERE user_id = p_user_id
        AND activity_type = 'school_detail_viewed'
        AND created_at >= NOW() - INTERVAL '30 days'
    ),
    'schools_added_30d', (
      SELECT COUNT(*) FROM user_activities
      WHERE user_id = p_user_id
        AND activity_type = 'school_added_to_applications'
        AND created_at >= NOW() - INTERVAL '30 days'
    ),
    'searches_30d', (
      SELECT COUNT(*) FROM user_activities
      WHERE user_id = p_user_id
        AND activity_type = 'school_search'
        AND created_at >= NOW() - INTERVAL '30 days'
    ),

    -- Preference signals (inferred)
    'avg_match_score_added', (
      SELECT AVG(match_score_at_add)
      FROM user_applications
      WHERE user_id = p_user_id
        AND match_score_at_add IS NOT NULL
    ),
    'reach_preference', (
      SELECT COUNT(*) FILTER (WHERE classification_at_add = 'reach')::float /
             NULLIF(COUNT(*)::float, 0)
      FROM user_applications
      WHERE user_id = p_user_id
        AND classification_at_add IS NOT NULL
    )
  )
  INTO features
  FROM users
  WHERE id = p_user_id;

  RETURN features;
END;
$$;

COMMENT ON FUNCTION get_user_ml_features IS 'Extract ML feature vector for a user (profile + behavior)';

-- =============================================================================
-- MIGRATION COMPLETE
-- =============================================================================

-- Verify migration
DO $$
BEGIN
  RAISE NOTICE 'ML Foundation migration complete!';
  RAISE NOTICE 'Tables created/updated:';
  RAISE NOTICE '  - user_applications (added match_score_at_add, classification_at_add, algorithm_version)';
  RAISE NOTICE '  - school_impressions (NEW - impression tracking)';
  RAISE NOTICE '  - ml_training_metadata (NEW - model versioning)';
  RAISE NOTICE '  - experiment_metrics (NEW - A/B testing)';
  RAISE NOTICE '  - search_events (NEW - search analytics)';
  RAISE NOTICE 'Views created:';
  RAISE NOTICE '  - user_engagement_summary';
  RAISE NOTICE '  - school_popularity';
  RAISE NOTICE 'Ready for Phase 0: Data Collection!';
END $$;
