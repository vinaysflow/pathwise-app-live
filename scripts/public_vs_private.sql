-- Public vs Private breakdown
SELECT
    COALESCE(type, 'Unknown') as school_type,
    COUNT(*) as school_count,
    COUNT(*) FILTER (WHERE strengths IS NOT NULL AND array_length(strengths, 1) > 0) as with_strengths,
    COUNT(*) FILTER (WHERE sat_25th IS NOT NULL OR sat_25th_inferred IS NOT NULL) as with_sat,
    COUNT(*) FILTER (WHERE acceptance_rate IS NOT NULL) as with_acceptance,
    ROUND(100.0 * COUNT(*) FILTER (WHERE strengths IS NOT NULL AND array_length(strengths, 1) > 0) / COUNT(*), 1) as pct_strengths
FROM schools
GROUP BY type
ORDER BY school_count DESC;
