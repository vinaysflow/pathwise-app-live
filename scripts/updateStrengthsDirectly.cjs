/**
 * Update School Strengths - Direct Database Update
 *
 * Reads the generated SQL and executes updates directly via Supabase client
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const SUPABASE_URL = 'https://nzxqcykxogtfrxmdwxmz.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im56eHFjeWt4b2d0ZnJ4bWR3eG16Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA1OTU4MjcsImV4cCI6MjA0NjE3MTgyN30.r8VcI_t9UbfUK-bqQX2yKkGj7p8uGXQCy4gjjJX4Ayo';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function main() {
  console.log('🎓 Updating School Strengths in Database');
  console.log('=========================================\n');

  // Read enriched data directly
  console.log('📖 Reading enriched_school_data.json...');
  const enrichedData = JSON.parse(fs.readFileSync('enriched_school_data.json', 'utf8'));
  console.log(`✅ Loaded ${enrichedData.length} schools\n`);

  // Process each school
  let success = 0;
  let failed = 0;
  const errors = [];

  console.log('🔨 Updating database...\n');

  for (let i = 0; i < enrichedData.length; i++) {
    const school = enrichedData[i];
    const scorecardId = school.college_scorecard_id;

    // Convert programs to strengths array (same logic as before)
    const strengths = [];
    const programs = school.programs || {};

    const programMap = {
      'computer': 'Computer Science',
      'engineering': 'Engineering',
      'engineering_technology': 'Engineering Technology',
      'mathematics': 'Mathematics',
      'biological': 'Biological Sciences',
      'physical_science': 'Physical Sciences',
      'science_technology': 'Science & Technology',
      'business_marketing': 'Business',
      'social_science': 'Social Sciences',
      'psychology': 'Psychology',
      'public_administration_social_service': 'Public Administration',
      'health': 'Health Sciences',
      'visual_performing': 'Visual & Performing Arts',
      'english': 'English',
      'language': 'Foreign Languages',
      'humanities': 'Humanities',
      'history': 'History',
      'philosophy_religious': 'Philosophy',
      'theology_religious_vocation': 'Theology',
      'education': 'Education',
      'communication': 'Communications',
      'communications_technology': 'Communications Technology',
      'architecture': 'Architecture',
      'legal': 'Legal Studies',
      'library': 'Library Science',
      'security_law_enforcement': 'Criminal Justice',
      'parks_recreation_fitness': 'Parks & Recreation',
      'transportation': 'Transportation',
      'agriculture': 'Agriculture',
      'resources': 'Natural Resources',
      'personal_culinary': 'Culinary Arts',
      'family_consumer_science': 'Family & Consumer Science',
      'construction': 'Construction',
      'mechanic_repair_technology': 'Mechanical & Repair',
      'precision_production': 'Precision Production',
      'multidiscipline': 'Interdisciplinary Studies',
      'military': 'Military Science',
      'ethnic_cultural_gender': 'Ethnic & Cultural Studies',
    };

    Object.entries(programs).forEach(([field, percentage]) => {
      if (percentage >= 0.05 && programMap[field]) {
        strengths.push(programMap[field]);
      }
    });

    if (strengths.length === 0) {
      continue; // Skip schools with no significant programs
    }

    // Update database
    const { error } = await supabase
      .from('schools')
      .update({ strengths: strengths })
      .eq('college_scorecard_id', scorecardId);

    if (error) {
      failed++;
      errors.push({ scorecardId, error: error.message });
      console.log(`❌ Failed: ${scorecardId} - ${error.message}`);
    } else {
      success++;
      if (success % 50 === 0) {
        console.log(`   ✅ Progress: ${success}/${enrichedData.length}`);
      }
    }
  }

  console.log('\n📊 Results:');
  console.log(`   ✅ Success: ${success}`);
  console.log(`   ❌ Failed: ${failed}`);

  if (errors.length > 0) {
    console.log('\n❌ Errors:');
    errors.slice(0, 5).forEach(e => {
      console.log(`   - ${e.scorecardId}: ${e.error}`);
    });
  }

  if (success > 0) {
    console.log('\n🎉 Database updated successfully!');
  } else {
    console.log('\n⚠️  No updates succeeded - check errors above');
  }
}

main().catch(err => {
  console.error('❌ Fatal error:', err.message);
  process.exit(1);
});
