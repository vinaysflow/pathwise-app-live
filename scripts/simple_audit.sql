-- SIMPLE WORKING AUDIT - NO BULLSHIT

-- Total schools
SELECT COUNT(*) as total_schools FROM schools;

-- SAT coverage
SELECT
    COUNT(*) FILTER (WHERE sat_25th IS NOT NULL) as sat_real,
    COUNT(*) FILTER (WHERE sat_25th_inferred IS NOT NULL) as sat_inferred,
    COUNT(*) FILTER (WHERE sat_25th IS NOT NULL OR sat_25th_inferred IS NOT NULL) as sat_combined
FROM schools;

-- GPA coverage
SELECT
    COUNT(*) FILTER (WHERE gpa_lower IS NOT NULL) as gpa_real,
    COUNT(*) FILTER (WHERE gpa_25_inferred IS NOT NULL) as gpa_inferred
FROM schools;

-- Acceptance rate
SELECT COUNT(*) FILTER (WHERE acceptance_rate IS NOT NULL) as has_acceptance_rate FROM schools;

-- Strengths (TEXT ARRAY)
SELECT COUNT(*) FILTER (WHERE strengths IS NOT NULL AND array_length(strengths, 1) > 0) as has_strengths FROM schools;

-- Programs (JSONB)
SELECT COUNT(*) FILTER (WHERE programs IS NOT NULL) as has_programs FROM schools;

-- Tuition
SELECT COUNT(*) FILTER (WHERE tuition_in_state IS NOT NULL) as has_tuition FROM schools;

-- Religious affiliation
SELECT COUNT(*) FILTER (WHERE religious_affiliation IS NOT NULL) as has_religious_affiliation FROM schools;

-- CA schools specifically
SELECT COUNT(*) FROM schools WHERE state_code = 'CA';

-- Seminary schools
SELECT COUNT(*) FROM schools WHERE name ILIKE '%seminary%' OR name ILIKE '%theological%' OR name ILIKE '%divinity%';
