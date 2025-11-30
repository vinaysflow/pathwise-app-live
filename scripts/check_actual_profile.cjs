/**
 * Check Actual Profile and Run Matching with It
 *
 * This will help us understand why no reach/safety schools are showing
 */

console.log('\n📋 PROFILE & MATCHING DIAGNOSTIC\n');
console.log('='.repeat(80) + '\n');

console.log('Since I can\'t access your browser localStorage directly,');
console.log('I need YOU to run these commands in your browser console:\n');

console.log('─'.repeat(80));
console.log('// COPY THIS ENTIRE BLOCK INTO YOUR BROWSER CONSOLE:');
console.log('─'.repeat(80));
console.log(`
// Get profile data
const profile = JSON.parse(localStorage.getItem('profile') || 'null');

if (!profile) {
  console.log('❌ PROFILE IS NULL - No profile saved!');
  console.log('   Go to /profile-setup and complete it again.');
} else {
  console.log('✅ PROFILE FOUND:\\n');
  console.log('Profile Data:', JSON.stringify(profile, null, 2));
  console.log('\\n');

  // Check what's showing on page
  console.log('📊 WHAT\\'S ON THE PAGE:\\n');

  const reachSection = document.querySelector('[class*="reach"]') ||
                       document.querySelector('h2:contains("Reach")') ||
                       Array.from(document.querySelectorAll('h2, h3')).find(el => el.textContent.includes('🚀') || el.textContent.includes('Reach'));

  const matchSection = document.querySelector('[class*="match"]') ||
                       Array.from(document.querySelectorAll('h2, h3')).find(el => el.textContent.includes('🎯') || el.textContent.includes('Match'));

  const safetySection = document.querySelector('[class*="safety"]') ||
                        Array.from(document.querySelectorAll('h2, h3')).find(el => el.textContent.includes('✅') || el.textContent.includes('Safety'));

  console.log('Reach Section:', reachSection ? '✅ PRESENT' : '❌ MISSING');
  console.log('Match Section:', matchSection ? '✅ PRESENT' : '❌ MISSING');
  console.log('Safety Section:', safetySection ? '✅ PRESENT' : '❌ MISSING');
  console.log('\\n');

  // Get all school names showing
  const schoolCards = document.querySelectorAll('[class*="school"]');
  const schoolNames = Array.from(document.querySelectorAll('h3, h4, h5'))
    .map(el => el.textContent)
    .filter(text =>
      text.length > 5 &&
      text.length < 100 &&
      !text.includes('🚀') &&
      !text.includes('🎯') &&
      !text.includes('✅') &&
      text !== 'Reach Schools' &&
      text !== 'Match Schools' &&
      text !== 'Safety Schools'
    )
    .slice(0, 20);

  console.log('School Names Visible:', schoolNames);
  console.log('\\n');
  console.log('─'.repeat(80));
  console.log('📋 COPY ALL OF THIS OUTPUT AND SEND TO CLAUDE');
  console.log('─'.repeat(80));
}
`);
console.log('─'.repeat(80));
console.log('\n\n📝 INSTRUCTIONS:\n');
console.log('1. Make sure you\'re on http://localhost:3002/results');
console.log('2. Open browser console (F12 → Console)');
console.log('3. Copy the ENTIRE script above (between the dashed lines)');
console.log('4. Paste into console and press Enter');
console.log('5. Copy ALL the output it prints');
console.log('6. Send that output to me\n');

console.log('This will show me:');
console.log('  • Your actual profile data');
console.log('  • Which sections are visible on the page');
console.log('  • What school names you\'re seeing\n');

console.log('✅ This will help me fix the issue!\n');

process.exit(0);
