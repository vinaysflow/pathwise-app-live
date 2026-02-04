#!/bin/bash

echo "=== FILE VERIFICATION ==="
echo "India Services:"
ls -la src/services/india/ 2>/dev/null && echo "✓ Found" || echo "✗ Missing"

echo "Microassessment Service:"
ls -la src/services/assessments/MicroAssessmentService.ts 2>/dev/null && echo "✓ Found" || echo "✗ Missing"

echo "Goals Services:"
ls -la src/services/goals/ 2>/dev/null && echo "✓ Found" || echo "✗ Missing"

echo "Assessment Components:"
ls -la src/components/assessments/ 2>/dev/null && echo "✓ Found" || echo "✗ Missing"

echo "Goal Components:"
ls -la src/components/goals/ 2>/dev/null && echo "✓ Found" || echo "✗ Missing"

echo "Essay Improvements:"
ls -la src/services/essays/ai/ 2>/dev/null && echo "✓ Found" || echo "✗ Missing"

echo "Database Migrations:"
ls -la supabase/migrations/20250118_add_india_scholarships.sql 2>/dev/null && echo "✓ Found" || echo "✗ Missing"

echo ""
echo "=== BUILD VERIFICATION ==="
npm run build 2>&1 | tail -5

echo ""
echo "=== IMPO for broken imports..."
grep -r "from.*india" src/ 2>/dev/null | grep -v node_modules | grep -v ".test" | wc -l | xargs -I {} echo "India imports: {}"
grep -r "from.*goals" src/ 2>/dev/null | grep -v node_modules | grep -v ".test" | wc -l | xargs -I {} echo "Goals imports: {}"

echo ""
echo "=== VERIFICATION COMPLETE ==="
echo "Now run: npm run dev"
echo "Then manually test the Critical Flow Checklist above"
