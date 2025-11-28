-- States breakdown with data quality
SELECT
    state_code,
    COUNT(*) as school_count,
    COUNT(*) FILTER (WHERE strengths IS NOT NULL AND array_length(strengths, 1) > 0) as with_strengths,
    COUNT(*) FILTER (WHERE sat_25th IS NOT NULL OR sat_25th_inferred IS NOT NULL) as with_sat,
    COUNT(*) FILTER (WHERE acceptance_rate IS NOT NULL) as with_acceptance
FROM schools
WHERE state_code IS NOT NULL
GROUP BY state_code
ORDER BY school_count DESC;
