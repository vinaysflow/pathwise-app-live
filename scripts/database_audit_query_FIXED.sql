-- FIXED: COMPREHENSIVE DATABASE AUDIT QUERY
-- Part 1: Field Coverage Analysis (All States)

SELECT
    'TOTAL_SCHOOLS' as metric,
    COUNT(*)::text as count,
    '100.0' as percentage
FROM schools

UNION ALL

SELECT
    'sat_25th_real' as metric,
    COUNT(*) FILTER (WHERE sat_25th IS NOT NULL)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE sat_25th IS NOT NULL) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

UNION ALL

SELECT
    'sat_25th_inferred' as metric,
    COUNT(*) FILTER (WHERE sat_25th_inferred IS NOT NULL)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE sat_25th_inferred IS NOT NULL) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

UNION ALL

SELECT
    'sat_combined' as metric,
    COUNT(*) FILTER (WHERE sat_25th IS NOT NULL OR sat_25th_inferred IS NOT NULL)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE sat_25th IS NOT NULL OR sat_25th_inferred IS NOT NULL) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

UNION ALL

SELECT
    'gpa_lower_real' as metric,
    COUNT(*) FILTER (WHERE gpa_lower IS NOT NULL)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE gpa_lower IS NOT NULL) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

UNION ALL

SELECT
    'gpa_25_inferred' as metric,
    COUNT(*) FILTER (WHERE gpa_25_inferred IS NOT NULL)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE gpa_25_inferred IS NOT NULL) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

UNION ALL

SELECT
    'acceptance_rate' as metric,
    COUNT(*) FILTER (WHERE acceptance_rate IS NOT NULL)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE acceptance_rate IS NOT NULL) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

UNION ALL

SELECT
    'strengths' as metric,
    COUNT(*) FILTER (WHERE strengths IS NOT NULL AND array_length(strengths, 1) > 0)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE strengths IS NOT NULL AND array_length(strengths, 1) > 0) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

UNION ALL

SELECT
    'programs' as metric,
    COUNT(*) FILTER (WHERE programs IS NOT NULL AND jsonb_array_length(programs) > 0)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE programs IS NOT NULL AND jsonb_array_length(programs) > 0) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

UNION ALL

SELECT
    'tuition_in_state' as metric,
    COUNT(*) FILTER (WHERE tuition_in_state IS NOT NULL)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE tuition_in_state IS NOT NULL) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

UNION ALL

SELECT
    'net_price_0_30k' as metric,
    COUNT(*) FILTER (WHERE net_price_0_30k IS NOT NULL)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE net_price_0_30k IS NOT NULL) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

UNION ALL

SELECT
    'religious_affiliation' as metric,
    COUNT(*) FILTER (WHERE religious_affiliation IS NOT NULL)::text as count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE religious_affiliation IS NOT NULL) / NULLIF(COUNT(*), 0), 1)::text as percentage
FROM schools

ORDER BY metric;


-- Part 2: Top 10 States by School Count
SELECT
    state_code,
    COUNT(*) as school_count,
    COUNT(*) FILTER (WHERE strengths IS NOT NULL AND array_length(strengths, 1) > 0) as schools_with_strengths,
    COUNT(*) FILTER (WHERE sat_25th IS NOT NULL OR sat_25th_inferred IS NOT NULL) as schools_with_sat,
    COUNT(*) FILTER (WHERE acceptance_rate IS NOT NULL) as schools_with_acceptance_rate,
    ROUND(100.0 * COUNT(*) FILTER (WHERE strengths IS NOT NULL AND array_length(strengths, 1) > 0) / NULLIF(COUNT(*), 0), 1) as pct_with_strengths
FROM schools
WHERE state_code IS NOT NULL
GROUP BY state_code
ORDER BY school_count DESC
LIMIT 10;


-- Part 3: Data Quality by School Type
SELECT
    COALESCE(type, 'Unknown') as school_type,
    COUNT(*) as total_schools,
    COUNT(*) FILTER (WHERE strengths IS NOT NULL AND array_length(strengths, 1) > 0) as with_strengths,
    COUNT(*) FILTER (WHERE sat_25th IS NOT NULL OR sat_25th_inferred IS NOT NULL) as with_sat,
    COUNT(*) FILTER (WHERE acceptance_rate IS NOT NULL) as with_acceptance_rate,
    ROUND(AVG(CASE
        WHEN strengths IS NOT NULL AND array_length(strengths, 1) > 0 THEN 1
        ELSE 0
    END) * 100, 1) as pct_with_strengths
FROM schools
GROUP BY type
ORDER BY total_schools DESC;


-- Part 4: Schools with NO usable data (CRITICAL)
SELECT
    id,
    name,
    state_code,
    CASE
        WHEN sat_25th IS NULL AND sat_25th_inferred IS NULL THEN 'NO_SAT'
        ELSE 'HAS_SAT'
    END as sat_status,
    CASE
        WHEN gpa_lower IS NULL AND gpa_25_inferred IS NULL THEN 'NO_GPA'
        ELSE 'HAS_GPA'
    END as gpa_status,
    CASE
        WHEN strengths IS NULL OR array_length(strengths, 1) IS NULL OR array_length(strengths, 1) = 0 THEN 'NO_PROGRAMS'
        ELSE 'HAS_PROGRAMS'
    END as program_status,
    CASE
        WHEN acceptance_rate IS NULL THEN 'NO_ACCEPTANCE_RATE'
        ELSE 'HAS_ACCEPTANCE_RATE'
    END as acceptance_status
FROM schools
WHERE
    (sat_25th IS NULL AND sat_25th_inferred IS NULL)
    OR (gpa_lower IS NULL AND gpa_25_inferred IS NULL)
    OR (strengths IS NULL OR array_length(strengths, 1) IS NULL OR array_length(strengths, 1) = 0)
ORDER BY state_code, name
LIMIT 50;


-- Part 5: Inference Data Quality
SELECT
    'Total with inferred data' as metric,
    COUNT(*) FILTER (WHERE
        sat_25th_inferred IS NOT NULL
        OR gpa_25_inferred IS NOT NULL
    )::text as count
FROM schools

UNION ALL

SELECT
    'Avg inference confidence' as metric,
    ROUND(AVG(inference_confidence), 1)::text as count
FROM schools
WHERE inference_confidence IS NOT NULL

UNION ALL

SELECT
    'Schools with >70% confidence' as metric,
    COUNT(*) FILTER (WHERE inference_confidence > 70)::text as count
FROM schools

UNION ALL

SELECT
    'Schools with 50-70% confidence' as metric,
    COUNT(*) FILTER (WHERE inference_confidence BETWEEN 50 AND 70)::text as count
FROM schools

UNION ALL

SELECT
    'Schools with <50% confidence' as metric,
    COUNT(*) FILTER (WHERE inference_confidence < 50)::text as count
FROM schools;


-- Part 6: Seminary/Religious Schools
SELECT
    name,
    state_code,
    religious_affiliation,
    strengths,
    acceptance_rate
FROM schools
WHERE
    name ILIKE '%seminary%'
    OR name ILIKE '%theological%'
    OR name ILIKE '%divinity%'
    OR name ILIKE '%bible college%'
    OR religious_affiliation ILIKE '%seminary%'
ORDER BY state_code, name
LIMIT 20;
