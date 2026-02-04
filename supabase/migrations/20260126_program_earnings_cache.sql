-- Program earnings cache table
-- Caches College Scorecard Field-of-Study data to reduce API calls
-- Data updates annually, so 30-day cache is safe

CREATE TABLE IF NOT EXISTS program_earnings_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Composite key: school + program
  scorecard_id TEXT NOT NULL,           -- IPEDS UNITID
  cip4_code TEXT NOT NULL,              -- 4-digit CIP code
  
  -- Cached earnings data
  median_earnings_1yr INTEGER,
  median_earnings_4yr INTEGER,
  median_earnings_5yr INTEGER,
  percent_employed NUMERIC(5,2),
  median_debt INTEGER,
  monthly_debt_payment INTEGER,
  completers_count INTEGER,
  cip_title TEXT,
  credential_level INTEGER DEFAULT 3,   -- 3 = Bachelor's
  
  -- Cache metadata
  cached_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days'),
  
  -- Ensure one entry per school+program combination
  UNIQUE(scorecard_id, cip4_code, credential_level)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_earnings_cache_lookup 
ON program_earnings_cache(scorecard_id, cip4_code);

-- Index for cache expiration cleanup
CREATE INDEX IF NOT EXISTS idx_earnings_cache_expires 
ON program_earnings_cache(expires_at);

-- Function to clean expired cache entries (run weekly via cron)
CREATE OR REPLACE FUNCTION clean_expired_earnings_cache()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM program_earnings_cache WHERE expires_at < NOW();
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;
