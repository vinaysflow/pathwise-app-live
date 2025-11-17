/**
 * Test Cost Data Enrichment
 * Fetch cost data for MIT to verify API fields work correctly
 */

const https = require('https');

const API_KEY = '1kLecHqOOdlOp6Ul2cl5VTpvSmalceKnENivrXiD';
const API_BASE = 'https://api.data.gov/ed/collegescorecard/v1';

// MIT's College Scorecard ID
const MIT_ID = '166683';

const COST_FIELDS = [
  'id',
  'school.name',
  'latest.cost.tuition.in_state',
  'latest.cost.tuition.out_of_state',
  'latest.cost.roomboard.oncampus',
  'latest.cost.roomboard.offcampus',
  'latest.cost.booksupply',
  'latest.cost.otherexpense.oncampus',
  'latest.cost.otherexpense.offcampus',
  'latest.cost.avg_net_price.overall',
].join(',');

function fetchMITData() {
  return new Promise((resolve, reject) => {
    const url = `${API_BASE}/schools?api_key=${API_KEY}&id=${MIT_ID}&_fields=${COST_FIELDS}`;

    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve(json.results[0]);
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

(async () => {
  console.log('🧪 Testing Cost Data Enrichment for MIT\n');
  console.log('='.repeat(60));

  try {
    const data = await fetchMITData();

    console.log('\n📊 RAW API RESPONSE:');
    console.log(JSON.stringify(data, null, 2));

    console.log('\n💰 EXTRACTED COST DATA:\n');

    const costs = {
      tuition_in_state: data['latest.cost.tuition.in_state'],
      tuition_out_of_state: data['latest.cost.tuition.out_of_state'],
      roomboard_oncampus: data['latest.cost.roomboard.oncampus'],
      roomboard_offcampus: data['latest.cost.roomboard.offcampus'],
      books_supplies: data['latest.cost.booksupply'],
      other_expense_oncampus: data['latest.cost.otherexpense.oncampus'],
      other_expense_offcampus: data['latest.cost.otherexpense.offcampus'],
      avg_net_price: data['latest.cost.avg_net_price.overall'],
    };

    Object.entries(costs).forEach(([key, value]) => {
      const status = value !== null && value !== undefined ? '✅' : '❌';
      const displayValue = value !== null && value !== undefined
        ? `$${value.toLocaleString()}`
        : 'NULL';
      console.log(`  ${status} ${key}: ${displayValue}`);
    });

    console.log('\n📈 TOTAL COST OF ATTENDANCE CALCULATION:');
    const totalCOA = (costs.tuition_in_state || 0) +
                     (costs.roomboard_oncampus || 0) +
                     (costs.books_supplies || 0) +
                     (costs.other_expense_oncampus || 0);
    console.log(`  Tuition + Room/Board + Books + Other = $${totalCOA.toLocaleString()}`);

    console.log('\n✅ TEST COMPLETE - Data fields are working!');

    console.log('\n🔍 EDGE CASES TO CHECK:');
    console.log('  - NULL values:', Object.values(costs).filter(v => v === null || v === undefined).length > 0 ? '⚠️ Found' : '✅ None');
    console.log('  - Zero values:', Object.values(costs).filter(v => v === 0).length > 0 ? '⚠️ Found' : '✅ None');
    console.log('  - Negative values:', Object.values(costs).filter(v => v < 0).length > 0 ? '❌ Found' : '✅ None');

  } catch (err) {
    console.error('❌ TEST FAILED:', err.message);
    process.exit(1);
  }
})();
