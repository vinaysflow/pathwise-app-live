/**
 * Quick verification that enriched data is being read correctly
 */

const https = require('https');
require('dotenv').config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY;

async function verifyMITData() {
  console.log('🔍 Verifying MIT enriched data...\n');

  const url = `${SUPABASE_URL}/rest/v1/schools?select=name,four_year_graduation_rate,avg_net_price,tuition_in_state,size,programs,demographics&college_scorecard_id=eq.110404`;

  return new Promise((resolve, reject) => {
    https.get(url, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const schools = JSON.parse(data);
          if (schools.length === 0) {
            console.log('❌ MIT not found!');
            resolve(false);
            return;
          }

          const mit = schools[0];
          console.log('✅ MIT Found:', mit.name);
          console.log('\n📊 Enriched Data Status:');
          console.log(`   four_year_graduation_rate: ${mit.four_year_graduation_rate || 'NULL'} ${mit.four_year_graduation_rate ? '✅' : '❌'}`);
          console.log(`   avg_net_price: ${mit.avg_net_price || 'NULL'} ${mit.avg_net_price ? '✅' : '❌'}`);
          console.log(`   tuition_in_state: ${mit.tuition_in_state || 'NULL'} ${mit.tuition_in_state ? '✅' : '❌'}`);
          console.log(`   size: ${mit.size || 'NULL'} ${mit.size ? '✅' : '❌'}`);
          console.log(`   programs: ${mit.programs ? 'Present ✅' : 'NULL ❌'}`);
          console.log(`   demographics: ${mit.demographics ? 'Present ✅' : 'NULL ❌'}`);

          const allPresent = mit.four_year_graduation_rate && mit.avg_net_price && mit.tuition_in_state && mit.size;

          console.log(`\n${allPresent ? '✅ ALL CRITICAL FIELDS PRESENT!' : '❌ MISSING CRITICAL FIELDS'}`);

          if (mit.programs) {
            const progs = typeof mit.programs === 'string' ? JSON.parse(mit.programs) : mit.programs;
            console.log(`\n💻 CS Program: ${(progs.computer * 100).toFixed(1)}%`);
            console.log(`🔧 Engineering: ${(progs.engineering * 100).toFixed(1)}%`);
          }

          resolve(allPresent);
        } catch (err) {
          console.error('❌ Error:', err.message);
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

verifyMITData()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(err => {
    console.error('❌ Fatal error:', err);
    process.exit(1);
  });
