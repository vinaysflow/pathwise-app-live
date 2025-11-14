/**
 * Manual E2E Test for Essay Creation with Guest User UUIDs
 *
 * This script tests the full flow:
 * 1. Generate a guest user ID (UUID format)
 * 2. Create an essay with that guest user
 * 3. Retrieve the essay
 * 4. Update the essay
 * 5. Delete the essay
 *
 * Run with: node scripts/test_essay_creation.cjs
 */

const { v4: uuidv4 } = require('uuid');

const SUPABASE_URL = 'https://eqejrzlsftwocbbvmqwr.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVxZWpyemxzZnR3b2NiYnZtcXdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMzQ2MDMsImV4cCI6MjA3NzYxMDYwM30.h4unSTcRtzafVK-YuU8zVqFChM3P1OlDS49nZOfDtUI';

async function testEssayCreation() {
  console.log('🧪 MANUAL E2E TEST: Essay Creation with Guest User UUID\n');
  console.log('=' .repeat(60));

  // Step 1: Generate guest user UUID (like AuthContext does)
  const guestUserId = uuidv4();
  console.log(`\n✅ Step 1: Generated guest user UUID`);
  console.log(`   Guest ID: ${guestUserId}`);
  console.log(`   Format: ${/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(guestUserId) ? 'Valid UUID v4' : 'INVALID'}`);

  let essayId = null;

  try {
    // Step 2: Create an essay
    console.log(`\n✅ Step 2: Creating essay for guest user...`);
    const createResponse = await fetch(`${SUPABASE_URL}/rest/v1/user_essays`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        user_id: guestUserId,
        prompt: 'E2E Test Essay Prompt',
        essay_type: 'personal',
        word_limit: 650,
        content: 'This is a test essay created via E2E script.',
        word_count: 9,
        character_count: 45,
        status: 'draft',
        version: 1
      })
    });

    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      throw new Error(`Failed to create essay (${createResponse.status}): ${errorText}`);
    }

    const [createdEssay] = await createResponse.json();
    essayId = createdEssay.id;
    console.log(`   ✓ Essay created successfully`);
    console.log(`   Essay ID: ${essayId}`);
    console.log(`   User ID: ${createdEssay.user_id}`);
    console.log(`   Prompt: ${createdEssay.prompt}`);

    // Step 3: Retrieve the essay
    console.log(`\n✅ Step 3: Retrieving essay...`);
    const getResponse = await fetch(`${SUPABASE_URL}/rest/v1/user_essays?id=eq.${essayId}&select=*`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    if (!getResponse.ok) {
      throw new Error(`Failed to retrieve essay (${getResponse.status})`);
    }

    const [retrievedEssay] = await getResponse.json();
    console.log(`   ✓ Essay retrieved successfully`);
    console.log(`   Content: ${retrievedEssay.content}`);

    // Step 4: Update the essay
    console.log(`\n✅ Step 4: Updating essay...`);
    const updateResponse = await fetch(`${SUPABASE_URL}/rest/v1/user_essays?id=eq.${essayId}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        content: 'Updated content for E2E test essay.',
        word_count: 6,
        character_count: 38,
        status: 'in_progress'
      })
    });

    if (!updateResponse.ok) {
      throw new Error(`Failed to update essay (${updateResponse.status})`);
    }

    const [updatedEssay] = await updateResponse.json();
    console.log(`   ✓ Essay updated successfully`);
    console.log(`   New content: ${updatedEssay.content}`);
    console.log(`   New status: ${updatedEssay.status}`);

    // Step 5: Delete the essay (cleanup)
    console.log(`\n✅ Step 5: Deleting essay (cleanup)...`);
    const deleteResponse = await fetch(`${SUPABASE_URL}/rest/v1/user_essays?id=eq.${essayId}`, {
      method: 'DELETE',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    if (!deleteResponse.ok) {
      throw new Error(`Failed to delete essay (${deleteResponse.status})`);
    }

    console.log(`   ✓ Essay deleted successfully`);

    // Final verification
    console.log(`\n${'=' .repeat(60)}`);
    console.log('🎉 ALL TESTS PASSED!');
    console.log(`${'=' .repeat(60)}\n`);
    console.log('Summary:');
    console.log('  ✓ Guest user UUID generation works');
    console.log('  ✓ Essay creation with UUID user_id works');
    console.log('  ✓ Essay retrieval works');
    console.log('  ✓ Essay updates work');
    console.log('  ✓ Essay deletion works');
    console.log('\n✅ The bug is FIXED! Essays now work with guest user UUIDs.\n');

  } catch (error) {
    console.error(`\n❌ TEST FAILED: ${error.message}\n`);

    // Cleanup if essay was created
    if (essayId) {
      console.log(`🧹 Attempting cleanup...`);
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/user_essays?id=eq.${essayId}`, {
          method: 'DELETE',
          headers: {
            'apikey': SUPABASE_KEY,
            'Authorization': `Bearer ${SUPABASE_KEY}`
          }
        });
        console.log(`   ✓ Cleanup successful`);
      } catch (cleanupError) {
        console.error(`   ✗ Cleanup failed: ${cleanupError.message}`);
      }
    }

    process.exit(1);
  }
}

// Run the test
testEssayCreation();
