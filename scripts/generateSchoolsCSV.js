import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const apiKey = 'bisJjGxl0GL6W7u14e7X5kYrHMs4zzf7vlgjfYxP';

async function generateCSV() {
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
  
  let csv = 'id,name,city,state,country,acceptance_rate,avg_gpa,sat_lower,sat_upper,act_lower,act_upper,ranking,majors,tuition,room_and_board,total_cost,total_students,website\n';
  
  let rankCounter = 1;
  
  for (const school of data.results) {
    const latest = school.latest || {};
    const admissions = latest.admissions || {};
    const cost = latest.cost || {};
    const student = latest.student || {};
    const satAvg = admissions.sat_scores?.average?.overall || 1200;
    const actAvg = admissions.act_scores?.midpoint?.cumulative || 27;
    
    const name = (school['school.name'] || '').replace(/"/g, '""');
    const city = (school['school.city'] || '').replace(/"/g, '""');
    const state = school['school.state'] || '';
    const website = school['school.school_url'] || '';
    
    csv += `school-${school.id},"${name}","${city}","${state}",USA,${admissions.admission_rate?.overall || 0.5},,${Math.round(satAvg - 100)},${Math.round(satAvg + 100)},${Math.round(actAvg - 2)},${Math.round(actAvg + 2)},${rankCounter++},"[]",${cost.tuition?.out_of_state || 50000},15000,${(cost.tuition?.out_of_state || 50000) + 15000},${student.size || 0},"${website}"\n`;
  }
  
  fs.writeFileSync('schools.csv', csv);
  console.log('✅ Created schools.csv\n');
  console.log('📤 Now upload this file to Supabase Table Editor!\n');
}

generateCSV().catch(console.error);
