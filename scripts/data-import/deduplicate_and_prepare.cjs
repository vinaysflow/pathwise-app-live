/**
 * Deduplicate extracted scores and prepare for database import
 */

const fs = require('fs');
const path = require('path');

function deduplicateAndPrepare() {
  console.log('=== DEDUPLICATING EXTRACTED SCORES ===\n');

  // Load the scores for import
  const scoresData = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'data/cds_scores_for_import.json'), 'utf8')
  );

  // Deduplicate by school ID
  const seenIds = new Set();
  const uniqueScores = [];

  scoresData.forEach(school => {
    if (!seenIds.has(school.id)) {
      seenIds.add(school.id);
      uniqueScores.push(school);
    }
  });

  console.log(`Original records: ${scoresData.length}`);
  console.log(`Unique schools: ${uniqueScores.length}`);

  // Validate score ranges
  const validated = uniqueScores.map(school => {
    const errors = [];

    // Validate SAT scores (400-1600)
    if (school.sat_25th && (school.sat_25th < 400 || school.sat_25th > 1600)) {
      errors.push(`Invalid SAT 25th: ${school.sat_25th}`);
    }
    if (school.sat_75th && (school.sat_75th < 400 || school.sat_75th > 1600)) {
      errors.push(`Invalid SAT 75th: ${school.sat_75th}`);
    }
    if (school.sat_25th && school.sat_75th && school.sat_25th > school.sat_75th) {
      errors.push(`SAT 25th (${school.sat_25th}) > 75th (${school.sat_75th})`);
    }

    // Validate ACT scores (1-36)
    if (school.act_25th && (school.act_25th < 1 || school.act_25th > 36)) {
      errors.push(`Invalid ACT 25th: ${school.act_25th}`);
    }
    if (school.act_75th && (school.act_75th < 1 || school.act_75th > 36)) {
      errors.push(`Invalid ACT 75th: ${school.act_75th}`);
    }
    if (school.act_25th && school.act_75th && school.act_25th > school.act_75th) {
      errors.push(`ACT 25th (${school.act_25th}) > 75th (${school.act_75th})`);
    }

    return {
      ...school,
      validation_errors: errors.length > 0 ? errors : null
    };
  });

  const withErrors = validated.filter(s => s.validation_errors);
  const clean = validated.filter(s => !s.validation_errors);

  console.log(`\nValidation:`);
  console.log(`  Clean records: ${clean.length}`);
  console.log(`  Records with errors: ${withErrors.length}`);

  if (withErrors.length > 0) {
    console.log(`\nSchools with validation errors:`);
    withErrors.forEach(s => {
      console.log(`  - ${s.name}:`);
      s.validation_errors.forEach(e => console.log(`    ${e}`));
    });
  }

  // Save clean data for import
  const outputPath = path.join(__dirname, 'data/cds_scores_clean.json');
  fs.writeFileSync(outputPath, JSON.stringify(clean, null, 2));
  console.log(`\n✓ Clean data saved to: ${outputPath}`);

  // Generate summary
  console.log(`\n=== SUMMARY ===`);
  console.log(`Schools with SAT scores: ${clean.filter(s => s.sat_25th && s.sat_75th).length}`);
  console.log(`Schools with ACT scores: ${clean.filter(s => s.act_25th && s.act_75th).length}`);
  console.log(`Schools with both: ${clean.filter(s => s.sat_25th && s.act_25th).length}`);
  console.log(`Schools with acceptance rate: ${clean.filter(s => s.acceptance_rate).length}`);

  return clean;
}

deduplicateAndPrepare();
