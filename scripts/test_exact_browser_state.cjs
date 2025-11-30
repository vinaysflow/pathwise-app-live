/**
 * Test Exact Browser State
 *
 * This script will tell you EXACTLY what to check in your browser
 * to diagnose why Stanford isn't showing
 */

console.log('\n🎯 BROWSER DIAGNOSTIC CHECKLIST\n');
console.log('════════════════════════════════════════════════════════════════════════════════\n');

console.log('Copy this ENTIRE block into your browser console (F12 → Console):\n');
console.log('─'.repeat(80));
console.log(`
// ===== DIAGNOSTIC SCRIPT - PASTE THIS IN BROWSER CONSOLE =====

(async function diagnose() {
  console.log('\\n🔍 PathWiz Browser Diagnostics\\n');
  console.log('=' .repeat(80) + '\\n');

  // 1. Check user ID
  const userId = localStorage.getItem('userId');
  console.log('1️⃣  USER ID:', userId || '❌ NO USER ID FOUND');

  // 2. Check profile
  const profileStr = localStorage.getItem('profile');
  if (profileStr) {
    const profile = JSON.parse(profileStr);
    console.log('\\n2️⃣  PROFILE:');
    console.log('   GPA:', profile.gpa || profile.gpa_range?.display || 'N/A');
    console.log('   SAT:', profile.sat_total || profile.test_score_range?.display || 'N/A');
    console.log('   State:', profile.state || 'N/A');
    console.log('   Major:', profile.major || profile.interests || 'N/A');
  } else {
    console.log('\\n2️⃣  ❌ NO PROFILE FOUND');
  }

  // 3. Check applications
  const appsStr = localStorage.getItem('applications');
  if (appsStr) {
    const apps = JSON.parse(appsStr);
    console.log('\\n3️⃣  APPLICATIONS:', apps.length);
    if (apps.length > 0) {
      console.log('   Schools:');
      apps.forEach(app => {
        console.log(\`   • \${app.school_name} (ID: \${app.school_id})\`);
      });

      // Check if Stanford is in there
      const hasStanford = apps.some(app =>
        app.school_name?.toLowerCase().includes('stanford') ||
        app.school_id === 'school-243744'
      );
      if (hasStanford) {
        console.log('\\n   🎯 FOUND: Stanford is in your applications!');
        console.log('   This is why it doesn\\'t show in results.');
      }
    }
  } else {
    console.log('\\n3️⃣  APPLICATIONS: 0 (localStorage empty)');
  }

  // 4. Check current page
  console.log('\\n4️⃣  CURRENT PAGE:', window.location.pathname);

  // 5. Check for JavaScript errors
  console.log('\\n5️⃣  Check above for any RED error messages');
  console.log('   If you see errors, screenshot and share them');

  // 6. If on results page, check state
  if (window.location.pathname === '/results') {
    console.log('\\n6️⃣  RESULTS PAGE ACTIVE');
    console.log('   • Scroll down to "🚀 Reach Schools" section');
    console.log('   • Click "Show More" button if present');
    console.log('   • Press Cmd+F and search for "Stanford"');
  } else {
    console.log('\\n6️⃣  NOT ON RESULTS PAGE');
    console.log('   Navigate to /results to see matched schools');
  }

  console.log('\\n' + '='.repeat(80));
  console.log('\\n📋 NEXT STEP: Copy this entire output and send to Claude\\n');
})();

// ===== END DIAGNOSTIC SCRIPT =====
`);
console.log('─'.repeat(80));

console.log('\n\n📝 INSTRUCTIONS:\n');
console.log('1. Open http://localhost:3002 in your browser');
console.log('2. Press F12 to open DevTools');
console.log('3. Click the "Console" tab');
console.log('4. Copy the ENTIRE script above (between the dashed lines)');
console.log('5. Paste it into the console and press Enter');
console.log('6. Copy the ENTIRE OUTPUT and send it to me\n');

console.log('This will tell us:');
console.log('  • What user_id your browser is using');
console.log('  • What profile data you have');
console.log('  • Whether Stanford is in your applications');
console.log('  • Any JavaScript errors preventing the page from working\n');

console.log('✅ This will solve the mystery!\n');

process.exit(0);
