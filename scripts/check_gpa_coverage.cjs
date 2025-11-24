/**
 * Check GPA Coverage in Supabase Database
 *
 * Analyzes current GPA data coverage to establish baseline before scraping
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkGPACoverage() {
  console.log('🔍 Analyzing GPA Coverage in Schools Database\n');
  console.log('='.repeat(60));

  try {
    // Get total schools count
    const { count: totalCount, error: countError } = await supabase
      .from('schools')
      .select('*', { count: 'exact', head: true });

    if (countError) throw countError;

    console.log(`\n📊 Total Schools: ${totalCount}`);

    // Get schools with GPA data
    const { data: schoolsWithGPA, error: gpaError } = await supabase
      .from('schools')
      .select('id, name, gpa_25, gpa_75')
      .or('gpa_25.not.is.null,gpa_75.not.is.null');

    if (gpaError) throw gpaError;

    const withGPA = schoolsWithGPA.length;
    const coverage = ((withGPA / totalCount) * 100).toFixed(1);

    console.log(`✅ Schools with GPA data: ${withGPA} (${coverage}%)`);
    console.log(`❌ Schools missing GPA: ${totalCount - withGPA} (${(100 - parseFloat(coverage)).toFixed(1)}%)`);

    // Get sample schools without GPA for scraping targets
    const { data: schoolsWithoutGPA, error: noGpaError } = await supabase
      .from('schools')
      .select('id, name, location, website')
      .is('gpa_25', null)
      .is('gpa_75', null)
      .order('name')
      .limit(20);

    if (noGpaError) throw noGpaError;

    console.log('\n📝 Sample Schools Missing GPA Data (First 20):');
    console.log('-'.repeat(60));
    schoolsWithoutGPA.forEach((school, idx) => {
      console.log(`${idx + 1}. ${school.name} (${school.location || 'N/A'})`);
    });

    // Get all schools for scraping
    const { data: allSchools, error: allError } = await supabase
      .from('schools')
      .select('id, name, location, state_code, website')
      .order('name');

    if (allError) throw allError;

    // Save school list for scraper
    const fs = require('fs');
    const schoolsForScraping = allSchools.map(s => ({
      id: s.id,
      name: s.name,
      location: s.location,
      state_code: s.state_code,
      website: s.website
    }));

    fs.writeFileSync(
      '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/schools_to_scrape.json',
      JSON.stringify(schoolsForScraping, null, 2)
    );

    console.log('\n💾 Saved full school list to: scripts/schools_to_scrape.json');
    console.log(`   Total schools to process: ${allSchools.length}`);

    console.log('\n' + '='.repeat(60));
    console.log('✅ Coverage Analysis Complete');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkGPACoverage();
