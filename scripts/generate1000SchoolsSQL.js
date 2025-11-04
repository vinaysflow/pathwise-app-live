import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const apiKey = 'bisJjGxl0GL6W7u14e7X5kYrHMs4zzf7vlgjfYxP';

async function generate1000Schools() {
  console.log('🔍 Fetching 1000 schools from API...\n');
  
  const API_BASE = 'https://api.data.gov/ed/collegescorecard/v1/schools.json';
  
  let allSchools = [];
  let page = 0;
  const perPage = 100;
  
  // Fetch 10 pages x 100 = 1000 schools
  while (allSchools.length < 1000 && page < 10) {
    console.log(`📥 Fetching page ${page + 1}/10...`);
    
    const params = new URLSearchParams({
      'api_key': apiKey,
      'fields': 'id,school.name,school.city,school.state,school.school_url,latest.admissions.admission_rate.overall,latest.admissions.sat_scores.average.overall,latest.admissions.act_scores.midpoint.cumulative,latest.cost.tuition.out_of_state,latest.student.size',
      'per_page': perPage,
      'page': page,
      'school.degrees_awarded.predominant': '3', // Bachelor's degree
      'latest.admissions.admission_rate.overall__range': '0.01..1'
    });

    try {
      const response = await fetch(`${API_BASE}?${params}`);
      
      if (!response.ok) {
        console.log(`⚠️  Page ${page + 1} failed, skipping...`);
        page++;
        continue;
      }
      
      const data = await response.json();
      
      if (!data.results || data.results.length === 0) {
        console.log(`⚠️  No more results`);
        break;
      }
      
      allSchools = allSchools.concat(data.results);
      console.log(`   ✅ Total so far: ${allSchools.length}`);
      
      page++;
      
      // Rate limiting - wait 1 second between requests
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      console.error(`   ❌ Error on page ${page + 1}:`, error.message);
      page++;
    }
  }
  
  console.log(`\n📊 Total schools fetched: ${allSchools.length}`);
  console.log('🔨 Generating SQL...\n');
  
  // Generate SQL INSERT statements
  let sql = `-- 1000 Schools Data Load
-- Generated: ${new Date().toISOString()}
-- Total Schools: ${allSchools.length}

INSERT INTO schools (id, name, city, state, country, acceptance_rate, sat_lower, sat_upper, act_lower, act_upper, ranking, majors, tuition, room_and_board, total_cost, total_students, website) VALUES\n`;
  
  const values = allSchools.map((school, index) => {
    const latest = school.latest || {};
    const admissions = latest.admissions || {};
    const cost = latest.cost || {};
    const student = latest.student || {};
    const satAvg = admissions.sat_scores?.average?.overall || 1200;
    const actAvg = admissions.act_scores?.midpoint?.cumulative || 27;
    
    const name = (school['school.name'] || 'Unknown').replace(/'/g, "''");
    const city = (school['school.city'] || '').replace(/'/g, "''");
    const state = school['school.state'] || '';
    const website = (school['school.school_url'] || '').replace(/'/g, "''");
    
    return `('school-${school.id}','${name}','${city}','${state}','USA',${admissions.admission_rate?.overall || 0.5},${Math.round(satAvg - 100)},${Math.round(satAvg + 100)},${Math.round(actAvg - 2)},${Math.round(actAvg + 2)},${index + 1},'[]'::jsonb,${cost.tuition?.out_of_state || 50000},15000,${(cost.tuition?.out_of_state || 50000) + 15000},${student.size || 0},${website ? `'${website}'` : 'NULL'})`;
  });
  
  sql += values.join(',\n');
  sql += '\nON CONFLICT (id) DO UPDATE SET\n';
  sql += '  name = EXCLUDED.name,\n';
  sql += '  acceptance_rate = EXCLUDED.acceptance_rate,\n';
  sql += '  sat_lower = EXCLUDED.sat_lower,\n';
  sql += '  sat_upper = EXCLUDED.sat_upper,\n';
  sql += '  act_lower = EXCLUDED.act_lower,\n';
  sql += '  act_upper = EXCLUDED.act_upper;\n';
  
  // Write to file
  fs.writeFileSync('load_1000_schools.sql', sql);
  
  console.log('✅ SQL file created: load_1000_schools.sql');
  console.log(`📊 ${allSchools.length} schools ready to load`);
  console.log('\n🎯 Next steps:');
  console.log('1. Open Supabase SQL Editor');
  console.log('2. Copy contents of load_1000_schools.sql');
  console.log('3. Paste and run in SQL Editor');
  console.log('4. Wait ~30 seconds for completion\n');
}

generate1000Schools().catch(console.error);
