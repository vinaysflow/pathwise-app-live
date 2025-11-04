import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const schools = [
  {id:'school-001',name:'Harvard University',city:'Cambridge',state:'MA',country:'USA',acceptance_rate:0.04,sat_lower:1460,sat_upper:1580,act_lower:33,act_upper:35,ranking:1,tuition:54269,room_and_board:18389,total_cost:72658,total_students:23000,website:'https://www.harvard.edu'},
  {id:'school-002',name:'Stanford University',city:'Stanford',state:'CA',country:'USA',acceptance_rate:0.04,sat_lower:1440,sat_upper:1570,act_lower:32,act_upper:35,ranking:2,tuition:56169,room_and_board:17255,total_cost:73424,total_students:17249,website:'https://www.stanford.edu'},
  {id:'school-003',name:'MIT',city:'Cambridge',state:'MA',country:'USA',acceptance_rate:0.04,sat_lower:1510,sat_upper:1580,act_lower:34,act_upper:36,ranking:3,tuition:57590,room_and_board:17800,total_cost:75390,total_students:11934,website:'https://www.mit.edu'},
  {id:'school-004',name:'Yale University',city:'New Haven',state:'CT',country:'USA',acceptance_rate:0.05,sat_lower:1460,sat_upper:1580,act_lower:33,act_upper:35,ranking:4,tuition:62250,room_and_board:17800,total_cost:80050,total_students:14567,website:'https://www.yale.edu'},
  {id:'school-005',name:'Princeton University',city:'Princeton',state:'NJ',country:'USA',acceptance_rate:0.05,sat_lower:1450,sat_upper:1570,act_lower:32,act_upper:35,ranking:5,tuition:57410,room_and_board:18130,total_cost:75540,total_students:8419,website:'https://www.princeton.edu'},
  {id:'school-006',name:'Columbia University',city:'New York',state:'NY',country:'USA',acceptance_rate:0.06,sat_lower:1450,sat_upper:1560,act_lower:33,act_upper:35,ranking:6,tuition:65524,room_and_board:15450,total_cost:80974,total_students:33413,website:'https://www.columbia.edu'},
  {id:'school-007',name:'UChicago',city:'Chicago',state:'IL',country:'USA',acceptance_rate:0.06,sat_lower:1500,sat_upper:1570,act_lower:33,act_upper:35,ranking:7,tuition:62940,room_and_board:18270,total_cost:81210,total_students:17834,website:'https://www.uchicago.edu'},
  {id:'school-008',name:'UC Berkeley',city:'Berkeley',state:'CA',country:'USA',acceptance_rate:0.11,sat_lower:1330,sat_upper:1530,act_lower:31,act_upper:35,ranking:8,tuition:44007,room_and_board:20602,total_cost:64609,total_students:45057,website:'https://www.berkeley.edu'},
  {id:'school-009',name:'UCLA',city:'Los Angeles',state:'CA',country:'USA',acceptance_rate:0.09,sat_lower:1300,sat_upper:1530,act_lower:31,act_upper:35,ranking:9,tuition:44830,room_and_board:16625,total_cost:61455,total_students:46116,website:'https://www.ucla.edu'},
  {id:'school-010',name:'Duke University',city:'Durham',state:'NC',country:'USA',acceptance_rate:0.06,sat_lower:1480,sat_upper:1570,act_lower:33,act_upper:35,ranking:10,tuition:63054,room_and_board:17820,total_cost:80874,total_students:17620,website:'https://www.duke.edu'},
  {id:'school-011',name:'Northwestern',city:'Evanston',state:'IL',country:'USA',acceptance_rate:0.07,sat_lower:1440,sat_upper:1550,act_lower:33,act_upper:35,ranking:11,tuition:63468,room_and_board:18714,total_cost:82182,total_students:22603,website:'https://www.northwestern.edu'},
  {id:'school-012',name:'Cornell University',city:'Ithaca',state:'NY',country:'USA',acceptance_rate:0.09,sat_lower:1400,sat_upper:1560,act_lower:32,act_upper:35,ranking:12,tuition:63200,room_and_board:16514,total_cost:79714,total_students:25593,website:'https://www.cornell.edu'},
  {id:'school-013',name:'Brown University',city:'Providence',state:'RI',country:'USA',acceptance_rate:0.06,sat_lower:1440,sat_upper:1570,act_lower:33,act_upper:35,ranking:13,tuition:65656,room_and_board:16622,total_cost:82278,total_students:10696,website:'https://www.brown.edu'},
  {id:'school-014',name:'Dartmouth',city:'Hanover',state:'NH',country:'USA',acceptance_rate:0.06,sat_lower:1440,sat_upper:1560,act_lower:32,act_upper:35,ranking:14,tuition:63684,room_and_board:18159,total_cost:81843,total_students:6761,website:'https://www.dartmouth.edu'},
  {id:'school-015',name:'UPenn',city:'Philadelphia',state:'PA',country:'USA',acceptance_rate:0.06,sat_lower:1450,sat_upper:1560,act_lower:33,act_upper:35,ranking:15,tuition:64260,room_and_board:17560,total_cost:81820,total_students:28201,website:'https://www.upenn.edu'},
  {id:'school-016',name:'Johns Hopkins',city:'Baltimore',state:'MD',country:'USA',acceptance_rate:0.08,sat_lower:1480,sat_upper:1570,act_lower:34,act_upper:35,ranking:16,tuition:60480,room_and_board:17370,total_cost:77850,total_students:28890,website:'https://www.jhu.edu'},
  {id:'school-017',name:'Caltech',city:'Pasadena',state:'CA',country:'USA',acceptance_rate:0.03,sat_lower:1530,sat_upper:1590,act_lower:35,act_upper:36,ranking:17,tuition:60864,room_and_board:18428,total_cost:79292,total_students:2397,website:'https://www.caltech.edu'},
  {id:'school-018',name:'Rice University',city:'Houston',state:'TX',country:'USA',acceptance_rate:0.09,sat_lower:1470,sat_upper:1570,act_lower:33,act_upper:35,ranking:18,tuition:54960,room_and_board:15910,total_cost:70870,total_students:8000,website:'https://www.rice.edu'},
  {id:'school-019',name:'Vanderbilt',city:'Nashville',state:'TN',country:'USA',acceptance_rate:0.07,sat_lower:1460,sat_upper:1570,act_lower:33,act_upper:35,ranking:19,tuition:60348,room_and_board:18650,total_cost:78998,total_students:13796,website:'https://www.vanderbilt.edu'},
  {id:'school-020',name:'Notre Dame',city:'Notre Dame',state:'IN',country:'USA',acceptance_rate:0.13,sat_lower:1400,sat_upper:1550,act_lower:33,act_upper:35,ranking:20,tuition:60301,room_and_board:16850,total_cost:77151,total_students:12809,website:'https://www.nd.edu'},
  {id:'school-021',name:'USC',city:'Los Angeles',state:'CA',country:'USA',acceptance_rate:0.12,sat_lower:1360,sat_upper:1530,act_lower:31,act_upper:34,ranking:21,tuition:64726,room_and_board:17174,total_cost:81900,total_students:47310,website:'https://www.usc.edu'},
  {id:'school-022',name:'Carnegie Mellon',city:'Pittsburgh',state:'PA',country:'USA',acceptance_rate:0.13,sat_lower:1460,sat_upper:1560,act_lower:33,act_upper:35,ranking:22,tuition:61344,room_and_board:16012,total_cost:77356,total_students:15818,website:'https://www.cmu.edu'},
  {id:'school-023',name:'UVA',city:'Charlottesville',state:'VA',country:'USA',acceptance_rate:0.19,sat_lower:1370,sat_upper:1530,act_lower:31,act_upper:34,ranking:23,tuition:56837,room_and_board:12824,total_cost:69661,total_students:26082,website:'https://www.virginia.edu'},
  {id:'school-024',name:'Emory University',city:'Atlanta',state:'GA',country:'USA',acceptance_rate:0.11,sat_lower:1400,sat_upper:1540,act_lower:32,act_upper:34,ranking:24,tuition:59920,room_and_board:16210,total_cost:76130,total_students:14841,website:'https://www.emory.edu'},
  {id:'school-025',name:'Georgetown',city:'Washington',state:'DC',country:'USA',acceptance_rate:0.12,sat_lower:1390,sat_upper:1530,act_lower:31,act_upper:34,ranking:25,tuition:62052,room_and_board:18360,total_cost:80412,total_students:19371,website:'https://www.georgetown.edu'},
  {id:'school-026',name:'UMich Ann Arbor',city:'Ann Arbor',state:'MI',country:'USA',acceptance_rate:0.18,sat_lower:1340,sat_upper:1530,act_lower:31,act_upper:34,ranking:26,tuition:54742,room_and_board:13336,total_cost:68078,total_students:51225,website:'https://www.umich.edu'},
  {id:'school-027',name:'Georgia Tech',city:'Atlanta',state:'GA',country:'USA',acceptance_rate:0.16,sat_lower:1370,sat_upper:1530,act_lower:31,act_upper:34,ranking:27,tuition:33794,room_and_board:14968,total_cost:48762,total_students:40418,website:'https://www.gatech.edu'},
  {id:'school-028',name:'UNC Chapel Hill',city:'Chapel Hill',state:'NC',country:'USA',acceptance_rate:0.17,sat_lower:1310,sat_upper:1500,act_lower:29,act_upper:33,ranking:28,tuition:37558,room_and_board:12592,total_cost:50150,total_students:31705,website:'https://www.unc.edu'},
  {id:'school-029',name:'Wake Forest',city:'Winston-Salem',state:'NC',country:'USA',acceptance_rate:0.22,sat_lower:1330,sat_upper:1490,act_lower:30,act_upper:33,ranking:29,tuition:62128,room_and_board:17670,total_cost:79798,total_students:8789,website:'https://www.wfu.edu'},
  {id:'school-030',name:'NYU',city:'New York',state:'NY',country:'USA',acceptance_rate:0.12,sat_lower:1350,sat_upper:1530,act_lower:31,act_upper:34,ranking:30,tuition:60438,room_and_board:20016,total_cost:80454,total_students:59144,website:'https://www.nyu.edu'},
  {id:'school-031',name:'Boston College',city:'Chestnut Hill',state:'MA',country:'USA',acceptance_rate:0.17,sat_lower:1370,sat_upper:1500,act_lower:32,act_upper:34,ranking:31,tuition:64176,room_and_board:16420,total_cost:80596,total_students:15287,website:'https://www.bc.edu'},
  {id:'school-032',name:'UC San Diego',city:'San Diego',state:'CA',country:'USA',acceptance_rate:0.24,sat_lower:1270,sat_upper:1480,act_lower:28,act_upper:34,ranking:32,tuition:46374,room_and_board:16323,total_cost:62697,total_students:42006,website:'https://www.ucsd.edu'},
  {id:'school-033',name:'UC Irvine',city:'Irvine',state:'CA',country:'USA',acceptance_rate:0.21,sat_lower:1230,sat_upper:1470,act_lower:26,act_upper:33,ranking:33,tuition:46326,room_and_board:16138,total_cost:62464,total_students:36032,website:'https://www.uci.edu'},
  {id:'school-034',name:'UC Davis',city:'Davis',state:'CA',country:'USA',acceptance_rate:0.39,sat_lower:1160,sat_upper:1430,act_lower:25,act_upper:32,ranking:34,tuition:46043,room_and_board:16388,total_cost:62431,total_students:40031,website:'https://www.ucdavis.edu'},
  {id:'school-035',name:'Boston University',city:'Boston',state:'MA',country:'USA',acceptance_rate:0.14,sat_lower:1370,sat_upper:1510,act_lower:31,act_upper:34,ranking:35,tuition:62360,room_and_board:17340,total_cost:79700,total_students:36714,website:'https://www.bu.edu'},
  {id:'school-036',name:'Tulane',city:'New Orleans',state:'LA',country:'USA',acceptance_rate:0.11,sat_lower:1340,sat_upper:1490,act_lower:30,act_upper:33,ranking:36,tuition:63690,room_and_board:16650,total_cost:80340,total_students:14017,website:'https://www.tulane.edu'},
  {id:'school-037',name:'UT Austin',city:'Austin',state:'TX',country:'USA',acceptance_rate:0.29,sat_lower:1230,sat_upper:1480,act_lower:27,act_upper:33,ranking:37,tuition:41070,room_and_board:13330,total_cost:54400,total_students:52384,website:'https://www.utexas.edu'},
  {id:'school-038',name:'UC Santa Barbara',city:'Santa Barbara',state:'CA',country:'USA',acceptance_rate:0.26,sat_lower:1230,sat_upper:1480,act_lower:27,act_upper:33,ranking:38,tuition:46326,room_and_board:17220,total_cost:63546,total_students:26314,website:'https://www.ucsb.edu'},
  {id:'school-039',name:'UW Madison',city:'Madison',state:'WI',country:'USA',acceptance_rate:0.49,sat_lower:1300,sat_upper:1480,act_lower:28,act_upper:32,ranking:39,tuition:40603,room_and_board:13042,total_cost:53645,total_students:48956,website:'https://www.wisc.edu'},
  {id:'school-040',name:'Florida',city:'Gainesville',state:'FL',country:'USA',acceptance_rate:0.23,sat_lower:1310,sat_upper:1470,act_lower:29,act_upper:33,ranking:40,tuition:28659,room_and_board:11050,total_cost:39709,total_students:57159,website:'https://www.ufl.edu'},
  {id:'school-041',name:'Ohio State',city:'Columbus',state:'OH',country:'USA',acceptance_rate:0.52,sat_lower:1240,sat_upper:1450,act_lower:27,act_upper:32,ranking:41,tuition:35019,room_and_board:13788,total_cost:48807,total_students:67772,website:'https://www.osu.edu'},
  {id:'school-042',name:'Penn State',city:'University Park',state:'PA',country:'USA',acceptance_rate:0.49,sat_lower:1200,sat_upper:1410,act_lower:26,act_upper:32,ranking:42,tuition:37734,room_and_board:13620,total_cost:51354,total_students:50028,website:'https://www.psu.edu'},
  {id:'school-043',name:'Purdue',city:'West Lafayette',state:'IN',country:'USA',acceptance_rate:0.53,sat_lower:1210,sat_upper:1470,act_lower:26,act_upper:33,ranking:43,tuition:28794,room_and_board:10960,total_cost:39754,total_students:50861,website:'https://www.purdue.edu'},
  {id:'school-044',name:'UW Seattle',city:'Seattle',state:'WA',country:'USA',acceptance_rate:0.48,sat_lower:1250,sat_upper:1480,act_lower:28,act_upper:33,ranking:44,tuition:40740,room_and_board:13938,total_cost:54678,total_students:52319,website:'https://www.washington.edu'},
  {id:'school-045',name:'UIUC',city:'Champaign',state:'IL',country:'USA',acceptance_rate:0.45,sat_lower:1310,sat_upper:1510,act_lower:29,act_upper:34,ranking:45,tuition:35110,room_and_board:13248,total_cost:48358,total_students:56916,website:'https://www.illinois.edu'},
  {id:'school-046',name:'UC Riverside',city:'Riverside',state:'CA',country:'USA',acceptance_rate:0.66,sat_lower:1080,sat_upper:1330,act_lower:22,act_upper:30,ranking:46,tuition:46326,room_and_board:17100,total_cost:63426,total_students:26847,website:'https://www.ucr.edu'},
  {id:'school-047',name:'Arizona State',city:'Tempe',state:'AZ',country:'USA',acceptance_rate:0.88,sat_lower:1120,sat_upper:1360,act_lower:22,act_upper:29,ranking:47,tuition:30952,room_and_board:14832,total_cost:45784,total_students:80065,website:'https://www.asu.edu'},
  {id:'school-048',name:'Rutgers',city:'New Brunswick',state:'NJ',country:'USA',acceptance_rate:0.68,sat_lower:1190,sat_upper:1430,act_lower:26,act_upper:32,ranking:48,tuition:34086,room_and_board:14760,total_cost:48846,total_students:50254,website:'https://www.rutgers.edu'},
  {id:'school-049',name:'Iowa State',city:'Ames',state:'IA',country:'USA',acceptance_rate:0.92,sat_lower:1070,sat_upper:1350,act_lower:21,act_upper:29,ranking:49,tuition:25070,room_and_board:9690,total_cost:34760,total_students:30708,website:'https://www.iastate.edu'},
  {id:'school-050',name:'Indiana University',city:'Bloomington',state:'IN',country:'USA',acceptance_rate:0.82,sat_lower:1180,sat_upper:1400,act_lower:26,act_upper:32,ranking:50,tuition:39120,room_and_board:12140,total_cost:51260,total_students:48756,website:'https://www.indiana.edu'}
];

async function loadSchools() {
  console.log('💾 Loading 50 curated schools...\n');
  
  for (const school of schools) {
    school.avg_gpa = null;
    school.majors = [];
  }
  
  // Insert 10 at a time
  for (let i = 0; i < schools.length; i += 10) {
    const batch = schools.slice(i, i + 10);
    const { error } = await supabase.from('schools').insert(batch);
    
    if (error) {
      console.log(`❌ Batch ${i/10 + 1}: ${error.message}`);
    } else {
      console.log(`✅ Loaded ${batch.length} schools (${i + batch.length} total)`);
    }
  }
  
  console.log('\n🎉 DONE! 50 schools loaded!\n');
}

loadSchools().catch(console.error);
