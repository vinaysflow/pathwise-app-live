/**
 * Generate SQL UPDATE statements from enrichment data
 *
 * Reads cost_enrichment_results.json and generates SQL to update the database
 * Handles NULL values properly
 *
 * Usage: node scripts/generate_cost_update_sql.cjs
 */

const fs = require('fs');

const INPUT_FILE = 'cost_enrichment_results.json';
const OUTPUT_FILE = 'cost_updates.sql';

function generateSQL() {
  console.log('📝 Generating SQL UPDATE statements...\n');

  // Read enrichment data
  const enrichedData = JSON.parse(fs.readFileSync(INPUT_FILE, 'utf8'));
  console.log(`✅ Loaded ${enrichedData.length} enrichment records\n`);

  let sql = `-- Cost Data Updates
-- Generated: ${new Date().toISOString()}
-- Records: ${enrichedData.length}

BEGIN;

`;

  let updateCount = 0;
  let nullCount = {
    roomBoard: 0,
    books: 0,
    other: 0,
  };

  // Generate UPDATE statements
  enrichedData.forEach(record => {
    const { school_id, school_name, room_and_board, books_supplies, other_expenses } = record;

    // Track NULLs
    if (room_and_board === null) nullCount.roomBoard++;
    if (books_supplies === null) nullCount.books++;
    if (other_expenses === null) nullCount.other++;

    // Only update if we have at least one non-NULL value
    if (room_and_board !== null || books_supplies !== null || other_expenses !== null) {
      sql += `-- ${school_name}\n`;
      sql += `UPDATE schools SET\n`;

      const updates = [];
      if (room_and_board !== null) updates.push(`  room_and_board = ${room_and_board}`);
      if (books_supplies !== null) updates.push(`  books_supplies = ${books_supplies}`);
      if (other_expenses !== null) updates.push(`  other_expenses = ${other_expenses}`);

      sql += updates.join(',\n');
      sql += `\nWHERE id = '${school_id}';\n\n`;

      updateCount++;
    }
  });

  sql += `COMMIT;

-- Summary:
-- Total updates: ${updateCount}
-- Schools with NULL room_and_board: ${nullCount.roomBoard}
-- Schools with NULL books_supplies: ${nullCount.books}
-- Schools with NULL other_expenses: ${nullCount.other}
`;

  // Write to file
  fs.writeFileSync(OUTPUT_FILE, sql);

  console.log('✅ SQL generated successfully!\n');
  console.log(`📄 Output: ${OUTPUT_FILE}`);
  console.log(`📊 Total UPDATE statements: ${updateCount}`);
  console.log('\n🔍 NULL Value Summary:');
  console.log(`  Room & Board NULL: ${nullCount.roomBoard}/${enrichedData.length} (${((nullCount.roomBoard/enrichedData.length)*100).toFixed(1)}%)`);
  console.log(`  Books/Supplies NULL: ${nullCount.books}/${enrichedData.length} (${((nullCount.books/enrichedData.length)*100).toFixed(1)}%)`);
  console.log(`  Other Expenses NULL: ${nullCount.other}/${enrichedData.length} (${((nullCount.other/enrichedData.length)*100).toFixed(1)}%)`);

  console.log('\n✅ Next step: Review cost_updates.sql and run it in Supabase SQL Editor');
}

// Check if input file exists
if (!fs.existsSync(INPUT_FILE)) {
  console.error(`❌ Error: ${INPUT_FILE} not found`);
  console.error('Run scripts/enrich_cost_data.cjs first!');
  process.exit(1);
}

generateSQL();
