import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const apiKey = 'bisJjGxl0GL6W7u14e7X5kYrHMs4zzf7vlgjfYxP';

async function loadSchools() {
  console.log('🔍 Fetching schools...\n');
  
  const API_BASE = 'https://api.data.gov/ed/collegescorecard/v1/schools.json';
  const params = new URLSearchParams({
    'api_key': apiKey,
    'fields': 'id,school.name,school.city,school.state,school.school_url,latest.admissions.admission_rate.overall,latest.admissions.sat_scores.average.overall,latest.admissions.act_scores.midpoint.cumulative,latest.cost.tuition.out_of_state,latest.student.size',
    'per_page': 200,
    'sort': 'latest.admissions.admission_rate.overall:asc',
    'school.degrees_awarded.predominant': '3',
  });

  const response = await fetch(`${API_BASE}?${params}`);
  const data = await response.json();
  
  console.log(`📊 Found ${data.results.length} schools\n`);
  console.log('💾 Loading ONE BY ONE to bypass cache bug...\n');
  
  let inserted = 0;
  let rankCounter = 1;
  
  for (const school of data.results) {
    const latest = school.latest || {};
    const admissions = latest.admissions || {};
    const cost = latest.cost || {};
    const student = latest.student || {};
    const satAvg = admissions.sat_scores?.average?.overall || 1200;
    const actAvg = admissions.act_scores?.midpoint?.cumulative || 27;
    
    const schoolData = {
      id: `school-${school.id}`,
      name: school['school.name'],
      city: school['school.city'],
      state: school['school.state'],
      country: 'USA',
      acceptance_rate: admissions.admission_rate?.overall || 0.5,
      avg_gpa: null,
      sat_lower: Math.round(satAvg - 100),
      sat_upper: Math.round(satAvg + 100),
      act_lower: Math.round(actAvg - 2),
      act_upper: Math.round(actAvg + 2),
      ranking: rankCounter++,
      majors: [],
      tuition: cost.tuition?.out_of_state || 50000,
      room_and_board: 15000,
      total_cost: (cost.tuition?.out_of_state || 50000) + 15000,
      total_students: student.size || 0,
      website: school['school.school_url'] || null
    };
    
    // Insert one at a time with explicit column specification
    const { error } = await supabase
      .from('schools')
      .insert([schoolData])
      .select();
    
    if (!error) {
      inserted++;
      if (inserted % 20 === 0) {
        console.log(`   ✅ Loaded ${inserted} schools...`);
      }
    } else {
      console.error(`   ⚠️  Skipped ${schoolData.name}: ${error.message}`);
    }
  }
  
  console.log(`\n🎉 DONE! Loaded ${inserted} schools!\n`);
}

loadSchools().catch(console.error);
