/**
 * Populate Demonstrated Interest Importance
 *
 * Data source: CDS Section C7 for ~100 schools.
 * Categories map to CDS response options:
 *   very_important → "Very Important"
 *   important      → "Important"
 *   considered     → "Considered"
 *   not_considered → "Not Considered"
 *
 * Run:  node scripts/populateDemonstratedInterest.cjs
 *
 * Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars
 * (or a .env file in the project root).
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// ============================================
// CDS C7 data — demonstrated interest importance
//
// Sources:
// - Individual school CDS publications (2023-2024 / 2024-2025)
// - NACAC State of College Admission reports
// - Admissions office communications
//
// Schools not in this list default to 'unknown'.
// ============================================

const DEMONSTRATED_INTEREST_DATA = [
  // === NOT CONSIDERED (Top-tier / large publics with high yield) ===
  // These schools explicitly state they do NOT track demonstrated interest.
  { name: 'Harvard University', importance: 'not_considered' },
  { name: 'Yale University', importance: 'not_considered' },
  { name: 'Princeton University', importance: 'not_considered' },
  { name: 'Stanford University', importance: 'not_considered' },
  { name: 'Massachusetts Institute of Technology', importance: 'not_considered' },
  { name: 'California Institute of Technology', importance: 'not_considered' },
  { name: 'Columbia University in the City of New York', importance: 'not_considered' },
  { name: 'University of Chicago', importance: 'not_considered' },
  { name: 'Duke University', importance: 'not_considered' },
  { name: 'Johns Hopkins University', importance: 'not_considered' },
  { name: 'Brown University', importance: 'not_considered' },
  { name: 'Dartmouth College', importance: 'not_considered' },
  { name: 'University of Pennsylvania', importance: 'not_considered' },
  { name: 'Cornell University', importance: 'not_considered' },
  { name: 'Rice University', importance: 'not_considered' },
  { name: 'Georgetown University', importance: 'not_considered' },
  { name: 'Amherst College', importance: 'not_considered' },
  { name: 'Williams College', importance: 'not_considered' },
  { name: 'Pomona College', importance: 'not_considered' },
  { name: 'Swarthmore College', importance: 'not_considered' },
  // Large publics — no demonstrated interest tracking
  { name: 'University of California-Los Angeles', importance: 'not_considered' },
  { name: 'University of California-Berkeley', importance: 'not_considered' },
  { name: 'University of California-San Diego', importance: 'not_considered' },
  { name: 'University of California-Davis', importance: 'not_considered' },
  { name: 'University of California-Santa Barbara', importance: 'not_considered' },
  { name: 'University of California-Irvine', importance: 'not_considered' },
  { name: 'University of Michigan-Ann Arbor', importance: 'not_considered' },
  { name: 'University of Virginia-Main Campus', importance: 'not_considered' },
  { name: 'University of North Carolina at Chapel Hill', importance: 'not_considered' },
  { name: 'Georgia Institute of Technology-Main Campus', importance: 'not_considered' },
  { name: 'University of Illinois Urbana-Champaign', importance: 'not_considered' },
  { name: 'University of Wisconsin-Madison', importance: 'not_considered' },
  { name: 'University of Texas at Austin', importance: 'not_considered' },
  { name: 'University of Florida', importance: 'not_considered' },

  // === CONSIDERED (Mid-tier privates and selective publics) ===
  { name: 'Boston College', importance: 'considered' },
  { name: 'Boston University', importance: 'considered' },
  { name: 'University of Southern California', importance: 'considered' },
  { name: 'New York University', importance: 'considered' },
  { name: 'Northeastern University', importance: 'considered' },
  { name: 'Tufts University', importance: 'considered' },
  { name: 'University of Rochester', importance: 'considered' },
  { name: 'Brandeis University', importance: 'considered' },
  { name: 'Case Western Reserve University', importance: 'considered' },
  { name: 'Rensselaer Polytechnic Institute', importance: 'considered' },
  { name: 'George Washington University', importance: 'considered' },
  { name: 'Syracuse University', importance: 'considered' },
  { name: 'University of Miami', importance: 'considered' },
  { name: 'Pepperdine University', importance: 'considered' },
  { name: 'Santa Clara University', importance: 'considered' },
  { name: 'Fordham University', importance: 'considered' },
  { name: 'Loyola Marymount University', importance: 'considered' },
  { name: 'Drexel University', importance: 'considered' },

  // === IMPORTANT (Schools known for yield protection / tracking) ===
  { name: 'Tulane University of Louisiana', importance: 'important' },
  { name: 'Lehigh University', importance: 'important' },
  { name: 'Wake Forest University', importance: 'important' },
  { name: 'Villanova University', importance: 'important' },
  { name: 'American University', importance: 'important' },
  { name: 'Southern Methodist University', importance: 'important' },
  { name: 'Elon University', importance: 'important' },
  { name: 'Trinity University', importance: 'important' },
  { name: 'Trinity College', importance: 'important' },
  { name: 'Dickinson College', importance: 'important' },
  { name: 'Franklin & Marshall College', importance: 'important' },
  { name: 'Gettysburg College', importance: 'important' },
  { name: 'Denison University', importance: 'important' },
  { name: 'DePauw University', importance: 'important' },
  { name: 'Connecticut College', importance: 'important' },
  { name: 'Muhlenberg College', importance: 'important' },
  { name: 'Ursinus College', importance: 'important' },
  { name: 'Juniata College', importance: 'important' },
  { name: 'Seton Hall University', importance: 'important' },
  { name: 'Siena College', importance: 'important' },

  // === VERY IMPORTANT (Schools where DI is a major factor) ===
  { name: 'Rochester Institute of Technology', importance: 'very_important' },
  { name: 'Hofstra University', importance: 'very_important' },
  { name: 'Quinnipiac University', importance: 'very_important' },
  { name: 'Bryant University', importance: 'very_important' },
  { name: 'Ithaca College', importance: 'very_important' },
  { name: 'Drew University', importance: 'very_important' },
  { name: 'Albright College', importance: 'very_important' },
  { name: 'Susquehanna University', importance: 'very_important' },
  { name: 'Endicott College', importance: 'very_important' },
  { name: 'Salve Regina University', importance: 'very_important' },
];

async function main() {
  console.log(`\nPopulating demonstrated interest importance for ${DEMONSTRATED_INTEREST_DATA.length} schools...\n`);

  let updated = 0;
  let notFound = 0;

  for (const entry of DEMONSTRATED_INTEREST_DATA) {
    // Fuzzy-match by name (ILIKE handles case differences)
    const { data, error } = await supabase
      .from('schools')
      .update({ demonstrated_interest_importance: entry.importance })
      .ilike('name', entry.name)
      .select('name');

    if (error) {
      console.error(`  ERROR for "${entry.name}":`, error.message);
      continue;
    }

    if (data && data.length > 0) {
      console.log(`  ✓ ${entry.name} → ${entry.importance} (${data.length} match${data.length > 1 ? 'es' : ''})`);
      updated += data.length;
    } else {
      console.log(`  ✗ "${entry.name}" not found in database`);
      notFound++;
    }
  }

  console.log(`\nDone. Updated: ${updated} schools, Not found: ${notFound}\n`);
}

main().catch(console.error);
