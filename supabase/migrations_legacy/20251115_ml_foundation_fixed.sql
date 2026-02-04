-- ML Foundation: Phase 0 Data Collection Infrastructure
-- FIXED VERSION: Creates user_activities table first

-- =============================================================================
-- 1. CREATE user_activities TABLE (Core ML Event Logging)
-- =============================================================================

CREATE TABLE IF NOT EXISTS user_activities (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  activity_type text NOT NULL,
  activity_category text,
  description text,
  related_id uuid,
  metadata jsonb,
  created_at timestamp DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_activities_user ON user_activities(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_type ON user_activities(activity_type);
CREATE INDEX IF NOT EXISTS idx_activities_timestamp ON user_activities(created_at);
CREATE INDEX IF NOT EXISTS idx_activities_user_timestamp ON user_activities(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activities_category ON user_activities(activity_category);

-- Row Level Security
ALTER TABLE user_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own activities"
  ON user_activities FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own activities"
  ON user_activities FOR INSERT
  WITH CHECK (auth.uid() = user_id);

COMMENT ON TABLE user_activities IS 'ML Training: Track all user actions for machine learning model training';

-- =============================================================================
-- 2. ADD MATCH CONTEXT TO user_applications
-- =============================================================================

ALTER TABLE user_applications
ADD COLUMN IF NOT EXISTS match_score_at_add integer,
ADD COLUMN IF NOT EXISTS classification_at_add text CHECK (classification_at_add IN ('reach', 'match', 'safety')),
ADD COLUMN IF NOT EXISTS algorithm_version text DEFAULT 'v1.0';

COMMENT ON COLUMN user_applications.match_score_at_add IS 'Match score (0-160) at time school was added - for ML validation';
COMMENT ON COLUMN user_applications.classification_at_add IS 'Classification (reach/match/safety) at time of add - for ML validation';
COMMENT ON COLUMN user_applications.algorithm_version IS 'Version of matching algorithm used - for A/B testing';

-- =============================================================================
-- 3. CREATE school_impressions TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS school_impressions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  school_id text NOT NULL,
  school_name text,
  match_score integer,
  classification text CHECK (classification IN ('reach', 'match', 'safety')),
  admission_probability numeric CHECK (admission_probability BETWEEN 0 AND 1),
  dwell_time_seconds integer DEFAULT 0,
  interaction_type text NOT NULL CHECK (interaction_type IN ('list_view', 'detail_view', 'added', 'dismissed')),
  source text DEFAULT 'results_page' CHECK (source IN ('results_page', 'search_page', 'dashboard', 'recommendations')),
  position integer,
  session_id text,
  created_at timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_impressions_user ON school_impressions(user_id);
CREATE INDEX IF NOT EXISTS idx_impressions_school ON school_impressions(school_id);
CREATE INDEX IF NOT EXISTS idx_impressions_timestamp ON school_impressions(created_at);
CREATE INDEX IF NOT EXISTS idx_impressions_user_timestamp ON school_impressions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_impressions_interaction ON school_impressions(interaction_type);

ALTER TABLE school_impressions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own impressions"
  ON school_impressions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own impressions"
  ON school_impressions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

COMMENT ON TABLE school_impressions IS 'ML Training: Track school views with dwell time - captures positive and negative signals';

-- =============================================================================
-- 4. ADD OUTCOME FIELDS TO user_applications
-- =============================================================================

ALTER TABLE user_applications
ADD COLUMN IF NOT EXISTS enrolled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS financial_aid_received numeric,
ADD COLUMN IF NOT EXISTS satisfaction_rating integer CHECK (satisfaction_rating BETWEEN 1 AND 5),
ADD COLUMN IF NOT EXISTS would_recommend boolean,
ADD COLUMN IF NOT EXISTS outcome_notes text;

COMMENT ON COLUMN user_applications.enrolled IS 'Did student actually enroll? (acceptance ≠ enrollment)';
COMMENT ON COLUMN user_applications.financial_aid_received IS 'Actual financial aid received (for aid prediction ML)';

-- =============================================================================
-- 5. CREATE ml_training_metadata TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS ml_training_metadata (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  model_name text NOT NULL,
  model_version text NOT NULL,
  training_date timestamp DEFAULT now(),
  training_samples integer,
  validation_samples integer,
  test_samples integer,
  metrics jsonb,
  data_snapshot_date timestamp,
  features_used text[],
  model_path text,
  config jsonb,
  status text DEFAULT 'training' CHECK (status IN ('training', 'validating', 'deployed', 'deprecated')),
  deployed_at timestamp,
  deprecated_at timestamp,
  notes text
);

CREATE INDEX IF NOT EXISTS idx_ml_training_model ON ml_training_metadata(model_name, model_version);
CREATE INDEX IF NOT EXISTS idx_ml_training_status ON ml_training_metadata(status);

COMMENT ON TABLE ml_training_metadata IS 'Track ML model versions, training runs, and performance metrics';

-- =============================================================================
-- 6. CREATE experiment_metrics TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS experiment_metrics (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  experiment_name text NOT NULL,
  variant text NOT NULL CHECK (variant IN ('control', 'treatment')),
  metric_name text NOT NULL,
  metric_value numeric,
  metadata jsonb,
  created_at timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_experiment_name ON experiment_metrics(experiment_name);
CREATE INDEX IF NOT EXISTS idx_experiment_variant ON experiment_metrics(experiment_name, variant);
CREATE INDEX IF NOT EXISTS idx_experiment_user ON experiment_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_experiment_timestamp ON experiment_metrics(created_at);

ALTER TABLE experiment_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own experiment data"
  ON experiment_metrics FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert experiment data"
  ON experiment_metrics FOR INSERT
  WITH CHECK (true);

COMMENT ON TABLE experiment_metrics IS 'A/B test tracking for ML vs rule-based algorithm performance';

-- =============================================================================
-- 7. CREATE search_events TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS search_events (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  query text,
  filters jsonb,
  results_count integer,
  clicked_school_ids text[],
  time_to_first_click_ms integer,
  clicks_count integer DEFAULT 0,
  session_id text,
  created_at timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_search_user ON search_events(user_id);
CREATE INDEX IF NOT EXISTS idx_search_timestamp ON search_events(created_at);
CREATE INDEX IF NOT EXISTS idx_search_query ON search_events USING gin(to_tsvector('english', query));

ALTER TABLE search_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own searches"
  ON search_events FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own searches"
  ON search_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

COMMENT ON TABLE search_events IS 'Track search behavior for improving search relevance and personalization';

-- =============================================================================
-- 8. CREATE ANALYTICS VIEWS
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

-- View: School popularity
CREATE OR REPLACE VIEW school_popularity AS
SELECT
  school_id,
  school_name,
  COUNT(*) as view_count,
  COUNT(*) FILTER (WHERE interaction_type = 'detail_view') as detail_views,
  COUNT(*) FILTER (WHERE interaction_type = 'added') as add_count,
  AVG(dwell_time_seconds) FILTER (WHERE dwell_time_seconds > 0) as avg_dwell_time,
  CASE
    WHEN COUNT(*) > 0 THEN
      COUNT(*) FILTER (WHERE interaction_type = 'added')::float / COUNT(*)::float
    ELSE 0
  END as conversion_rate
FROM school_impressions
GROUP BY school_id, school_name
HAVING COUNT(*) >= 5;

COMMENT ON VIEW school_popularity IS 'ML Training: School engagement metrics for ranking and recommendations';

-- =============================================================================
-- 9. HELPER FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION get_user_ml_features(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  features jsonb;
BEGIN
  SELECT jsonb_build_object(
    'gpa_range', gpa_range,
    'sat_score', sat_score,
    'act_score', act_score,
    'budget', budget,
    'first_generation', first_generation,
    'grade', grade,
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
    'avg_match_score_added', (
      SELECT AVG(match_score_at_add)
      FROM user_applications
      WHERE user_id = p_user_id
        AND match_score_at_add IS NOT NULL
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

DO $$
BEGIN
  RAISE NOTICE '✅ ML Foundation migration complete!';
  RAISE NOTICE 'Tables created/updated:';
  RAISE NOTICE '  - user_activities (NEW - event logging)';
  RAISE NOTICE '  - user_applications (added ML context columns)';
  RAISE NOTICE '  - school_impressions (NEW - impression tracking)';
  RAISE NOTICE '  - ml_training_metadata (NEW - model versioning)';
  RAISE NOTICE '  - experiment_metrics (NEW - A/B testing)';
  RAISE NOTICE '  - search_events (NEW - search analytics)';
  RAISE NOTICE 'Views created:';
  RAISE NOTICE '  - user_engagement_summary';
  RAISE NOTICE '  - school_popularity';
  RAISE NOTICE 'Ready for Phase 0: Data Collection!';
END $$;
