/**
 * Fix Application School IDs
 *
 * Problem: Applications table has school_id storing school NAMES instead of IDs
 * Solution: Look up correct school ID by name and update the record
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://eqejrzlsftwocbbvmqwr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI'
);

async function fixApplicationSchoolIds() {
  console.log('🔧 FIXING APPLICATION SCHOOL IDs\n');
  console.log('='.repeat(60));

  // Step 1: Find all applications with invalid school_id (doesn't start with "school-")
  console.log('\n📊 STEP 1: Find Invalid School IDs\n');

  const { data: allApps, error: appsError } = await supabase
    .from('user_applications')
    .select('id, school_id, school_name');

  if (appsError) {
    console.error('❌ Error fetching applications:', appsError);
    process.exit(1);
  }

  const invalidApps = allApps.filter(app =>
    app.school_id && !app.school_id.startsWith('school-')
  );

  console.log(`Total applications: ${allApps.length}`);
  console.log(`Invalid school_id format: ${invalidApps.length}`);
  console.log(`Valid school_id format: ${allApps.length - invalidApps.length}`);

  if (invalidApps.length === 0) {
    console.log('\n✅ No invalid school IDs found. All data is clean!');
    return;
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n📊 STEP 2: Look Up Correct School IDs\n');

  const fixes = [];
  let foundCount = 0;
  let notFoundCount = 0;

  for (const app of invalidApps) {
    console.log(`\nApplication: ${app.id}`);
    console.log(`  Current school_id: ${app.school_id}`);
    console.log(`  School name: ${app.school_name}`);

    // Try to find school by the value in school_id (which is actually the name)
    const { data: schools, error: schoolError } = await supabase
      .from('schools')
      .select('id, name')
      .ilike('name', app.school_id)
      .limit(1);

    if (schoolError) {
      console.error(`  ❌ Error looking up school: ${schoolError.message}`);
      continue;
    }

    if (schools && schools.length > 0) {
      const correctSchool = schools[0];
      console.log(`  ✅ Found school: ${correctSchool.name} (ID: ${correctSchool.id})`);

      fixes.push({
        appId: app.id,
        oldSchoolId: app.school_id,
        newSchoolId: correctSchool.id,
        schoolName: correctSchool.name
      });

      foundCount++;
    } else {
      console.log(`  ⚠️  School not found in database`);
      notFoundCount++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n📊 SUMMARY\n');
  console.log(`Schools found: ${foundCount}`);
  console.log(`Schools not found: ${notFoundCount}`);

  if (fixes.length === 0) {
    console.log('\n⚠️  No fixes to apply.');
    return;
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n🔧 STEP 3: Apply Fixes\n');

  for (const fix of fixes) {
    console.log(`\nFixing application ${fix.appId}...`);
    console.log(`  ${fix.oldSchoolId} → ${fix.newSchoolId}`);

    const { error: updateError } = await supabase
      .from('user_applications')
      .update({ school_id: fix.newSchoolId })
      .eq('id', fix.appId);

    if (updateError) {
      console.error(`  ❌ Error updating: ${updateError.message}`);
    } else {
      console.log(`  ✅ Updated successfully`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n✅ FIX COMPLETE\n');
  console.log(`Fixed ${fixes.length} application(s)`);
}

fixApplicationSchoolIds().catch(err => {
  console.error('❌ Fix failed:', err);
  process.exit(1);
});
