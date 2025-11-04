const fs = require('fs');
const path = require('path');

// Read the TypeScript file
const tsFilePath = path.join(__dirname, '../src/components/scholarship/ScholarshipDatabase.ts');
const tsContent = fs.readFileSync(tsFilePath, 'utf-8');

// Extract the SCHOLARSHIPS array from the file
const scholarshipsMatch = tsContent.match(/export const SCHOLARSHIPS: Scholarship\[\] = \[([\s\S]*)\];/);
if (!scholarshipsMatch) {
  console.error('Could not find SCHOLARSHIPS array');
  process.exit(1);
}

// Parse the array content by evaluating it as JavaScript
// We need to convert the TypeScript-style array to valid JavaScript
const arrayContent = scholarshipsMatch[1];

// Create a function to safely evaluate the array
const scholarshipsArray = eval(`[${arrayContent}]`);

console.log(`Found ${scholarshipsArray.length} scholarships`);

// Generate UUID v4 (deterministic based on scholarship id)
function generateUUID(seedString) {
  // Simple UUID v5-like generation using the scholarship id as seed
  // For production, you might want to use a proper UUID library
  const crypto = require('crypto');
  const hash = crypto.createHash('md5').update(seedString).digest('hex');

  return [
    hash.substr(0, 8),
    hash.substr(8, 4),
    '4' + hash.substr(12, 3), // Version 4
    ((parseInt(hash.substr(16, 2), 16) & 0x3f) | 0x80).toString(16) + hash.substr(18, 2),
    hash.substr(20, 12)
  ].join('-');
}

// Transform scholarships to SQL INSERT statements
function transformToSQL(scholarships) {
  const sqlStatements = [];

  // Header comment
  sqlStatements.push('-- ============================================================================');
  sqlStatements.push('-- SCHOLARSHIP DATA');
  sqlStatements.push('-- Generated from ScholarshipDatabase.ts');
  sqlStatements.push(`-- Total scholarships: ${scholarships.length}`);
  sqlStatements.push(`-- Generated at: ${new Date().toISOString()}`);
  sqlStatements.push('-- ============================================================================\n');

  scholarships.forEach((scholarship, index) => {
    const uuid = generateUUID(scholarship.id);

    // Escape single quotes in strings
    const escapeSql = (str) => str ? str.replace(/'/g, "''") : null;

    // Format values
    const name = escapeSql(scholarship.name);
    const amount = scholarship.amount || 0;
    const deadline = scholarship.deadline || null;
    const renewable = scholarship.renewable || false;
    const renewableYears = scholarship.yearsRenewable || null;
    const effortLevel = scholarship.effort || null;
    const estimatedHours = scholarship.estimatedHours || null;
    const applicationUrl = scholarship.url ? escapeSql(scholarship.url) : null;
    const scholarshipType = scholarship.type || null;

    // Convert eligibility object to JSONB
    const eligibilityCriteria = scholarship.eligibility
      ? JSON.stringify(scholarship.eligibility).replace(/'/g, "''")
      : '{}';

    // Convert categories array to PostgreSQL array
    const categories = scholarship.categories && scholarship.categories.length > 0
      ? `ARRAY[${scholarship.categories.map(c => `'${escapeSql(c)}'`).join(', ')}]`
      : 'ARRAY[]::text[]';

    // Build INSERT statement
    const insertSQL = `INSERT INTO public.scholarships (
  id,
  name,
  amount_min,
  amount_max,
  deadline,
  renewable,
  renewable_years,
  effort_level,
  estimated_hours,
  application_url,
  eligibility_criteria,
  categories,
  scholarship_type
) VALUES (
  '${uuid}',
  '${name}',
  ${amount},
  ${amount},
  ${deadline ? `'${deadline}'` : 'NULL'},
  ${renewable},
  ${renewableYears || 'NULL'},
  ${effortLevel ? `'${effortLevel}'` : 'NULL'},
  ${estimatedHours || 'NULL'},
  ${applicationUrl ? `'${applicationUrl}'` : 'NULL'},
  '${eligibilityCriteria}'::jsonb,
  ${categories},
  ${scholarshipType ? `'${scholarshipType}'` : 'NULL'}
);`;

    sqlStatements.push(insertSQL);

    // Add blank line between statements for readability
    if (index < scholarships.length - 1) {
      sqlStatements.push('');
    }
  });

  // Footer
  sqlStatements.push('\n-- ============================================================================');
  sqlStatements.push(`-- END OF SCHOLARSHIP DATA (${scholarships.length} scholarships inserted)`);
  sqlStatements.push('-- ============================================================================');

  return sqlStatements.join('\n');
}

// Generate SQL
const sql = transformToSQL(scholarshipsArray);

// Write to file
const outputPath = path.join(__dirname, 'load_scholarships.sql');
fs.writeFileSync(outputPath, sql, 'utf-8');

console.log(`✓ Generated SQL file: ${outputPath}`);
console.log(`✓ Total scholarships: ${scholarshipsArray.length}`);
