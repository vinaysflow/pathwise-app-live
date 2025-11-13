/**
 * Populate School Strengths from College Scorecard Program Data
 *
 * Reads enriched_school_data.json and generates UPDATE SQL statements
 * to populate the `strengths` field with user-friendly program names.
 *
 * Strategy:
 * - Include programs that are >= 5% of degrees awarded
 * - Convert technical field names to user-friendly names
 * - Store as JSON array in PostgreSQL
 */

const fs = require('fs');
const https = require('https');

// Mapping from College Scorecard field names to user-friendly program names
const PROGRAM_NAME_MAP = {
  // STEM Fields
  'computer': 'Computer Science',
  'engineering': 'Engineering',
  'engineering_technology': 'Engineering Technology',
  'mathematics': 'Mathematics',
  'biological': 'Biological Sciences',
  'physical_science': 'Physical Sciences',
  'science_technology': 'Science & Technology',

  // Business & Social Sciences
  'business_marketing': 'Business',
  'social_science': 'Social Sciences',
  'psychology': 'Psychology',
  'economics': 'Economics',
  'public_administration_social_service': 'Public Administration',

  // Health
  'health': 'Health Sciences',

  // Arts & Humanities
  'visual_performing': 'Visual & Performing Arts',
  'english': 'English',
  'language': 'Foreign Languages',
  'humanities': 'Humanities',
  'history': 'History',
  'philosophy_religious': 'Philosophy',
  'theology_religious_vocation': 'Theology',

  // Education & Services
  'education': 'Education',
  'communication': 'Communications',
  'communications_technology': 'Communications Technology',

  // Specialized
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

// Minimum percentage threshold for including a program
const MIN_PERCENTAGE_THRESHOLD = 0.05; // 5%

/**
 * Convert program percentages to strengths array
 */
function programsToStrengths(programs) {
  if (!programs || typeof programs !== 'object') {
    return [];
  }

  const strengths = [];

  Object.entries(programs).forEach(([field, percentage]) => {
    // Only include programs that meet threshold
    if (percentage >= MIN_PERCENTAGE_THRESHOLD) {
      const programName = PROGRAM_NAME_MAP[field];
      if (programName) {
        strengths.push(programName);
      }
    }
  });

  return strengths;
}

/**
 * Escape strings for PostgreSQL
 */
function pgEscape(str) {
  return str.replace(/'/g, "''");
}

/**
 * Generate UPDATE SQL for all schools
 */
function generateUpdateSQL(enrichedData, existingSchools) {
  const updates = [];
  let matched = 0;
  let noMatch = 0;
  let noPrograms = 0;

  enrichedData.forEach(schoolData => {
    const scorecardId = schoolData.college_scorecard_id;

    // Find matching school in our database
    const dbSchool = existingSchools.find(s => s.college_scorecard_id === scorecardId);

    if (!dbSchool) {
      noMatch++;
      return;
    }

    // Convert programs to strengths
    const strengths = programsToStrengths(schoolData.programs);

    if (strengths.length === 0) {
      noPrograms++;
      console.log(`⚠️  No significant programs for: ${dbSchool.name}`);
      return;
    }

    matched++;

    // Generate UPDATE statement with PostgreSQL text[] array syntax
    // Convert ['Computer Science', 'Engineering'] to ARRAY['Computer Science','Engineering']::text[]
    const arrayElements = strengths.map(s => `'${pgEscape(s)}'`).join(',');
    const sql = `UPDATE schools SET strengths = ARRAY[${arrayElements}]::text[] WHERE college_scorecard_id = '${scorecardId}';`;

    updates.push({
      school_name: dbSchool.name,
      scorecard_id: scorecardId,
      strengths: strengths,
      sql: sql
    });
  });

  console.log(`\n📊 Matching Statistics:`);
  console.log(`   ✅ Matched & Updated: ${matched}`);
  console.log(`   ⚠️  No Significant Programs: ${noPrograms}`);
  console.log(`   ❌ No Match in DB: ${noMatch}`);

  return updates;
}

/**
 * Read existing schools from SQL file
 */
function readExistingSchools() {
  const sql = fs.readFileSync('load_real_schools.sql', 'utf8');
  const schools = [];

  // Extract school data from INSERT statements
  // Format: ('school-110404', 'California Institute of Technology', ...)
  const regex = /\('school-(\d+)',\s*'([^']+)'/g;
  let match;

  while ((match = regex.exec(sql)) !== null) {
    schools.push({
      college_scorecard_id: match[1],
      name: match[2].replace(/''/g, "'") // Unescape single quotes
    });
  }

  return schools;
}

/**
 * Main function
 */
async function main() {
  console.log('🎓 Populating School Strengths from Program Data');
  console.log('================================================\n');

  // Read enriched data
  console.log('📖 Reading enriched_school_data.json...');
  const enrichedData = JSON.parse(fs.readFileSync('enriched_school_data.json', 'utf8'));
  console.log(`✅ Loaded ${enrichedData.length} schools with program data\n`);

  // Read existing schools from SQL file
  console.log('🔍 Reading existing schools from SQL file...');
  const existingSchools = readExistingSchools();
  console.log(`✅ Found ${existingSchools.length} schools in SQL file\n`);

  // Generate UPDATE statements
  console.log('🔨 Generating UPDATE SQL statements...');
  const updates = generateUpdateSQL(enrichedData, existingSchools);
  console.log(`✅ Generated ${updates.length} UPDATE statements\n`);

  // Write SQL file
  const sqlFilename = 'update_school_strengths.sql';
  const sqlContent = [
    '-- Update school strengths based on College Scorecard program data',
    '-- Generated: ' + new Date().toISOString(),
    `-- Total updates: ${updates.length}`,
    '',
    ...updates.map(u => u.sql)
  ].join('\n');

  fs.writeFileSync(sqlFilename, sqlContent);
  console.log(`✅ Saved SQL to: ${sqlFilename}\n`);

  // Write sample report
  console.log('📝 Sample Strengths (First 10 schools):\n');
  updates.slice(0, 10).forEach((update, idx) => {
    console.log(`${idx + 1}. ${update.school_name}`);
    console.log(`   Programs: ${update.strengths.join(', ')}`);
    console.log('');
  });

  // Summary statistics
  const totalPrograms = updates.reduce((sum, u) => sum + u.strengths.length, 0);
  const avgPrograms = (totalPrograms / updates.length).toFixed(1);

  console.log('📊 Summary Statistics:');
  console.log(`   Total schools updated: ${updates.length}`);
  console.log(`   Average programs per school: ${avgPrograms}`);
  console.log(`   Total unique programs assigned: ${totalPrograms}\n`);

  console.log('🎉 Done! Next step: Run the SQL file to update the database');
  console.log(`   psql -d postgres -f ${sqlFilename}\n`);
}

main().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
