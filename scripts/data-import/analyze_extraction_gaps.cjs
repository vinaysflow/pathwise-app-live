/**
 * Analyze CDS extraction gaps and identify improvement opportunities
 */

const fs = require('fs');
const path = require('path');

function analyzeExtractionGaps() {
  console.log('=== CDS EXTRACTION GAP ANALYSIS ===\n');

  // Load the final results
  const finalResultsPath = path.join(__dirname, '../../data/scrape_results/final_results.json');
  const finalData = JSON.parse(fs.readFileSync(finalResultsPath, 'utf8'));
  const results = finalData.results;

  console.log('OVERALL STATISTICS:');
  console.log('Total schools processed:', results.length);
  console.log('CDS URLs found:', results.filter(s => s.cds_found).length);
  console.log('CDS data extracted:', results.filter(s => s.cds_data).length);
  console.log('SAT scores extracted:', results.filter(s => s.cds_data && (s.cds_data.sat_25th || s.cds_data.sat_75th)).length);
  console.log('ACT scores extracted:', results.filter(s => s.cds_data && (s.cds_data.act_25th || s.cds_data.act_75th)).length);

  // Calculate extraction rate
  const withUrls = results.filter(s => s.cds_found);
  const withData = results.filter(s => s.cds_data);
  const withScores = results.filter(s => s.cds_data && (s.cds_data.sat_25th || s.cds_data.act_25th));

  console.log('\nEXTRACTION EFFICIENCY:');
  console.log(`URL -> Data extraction rate: ${withData.length}/${withUrls.length} = ${Math.round(withData.length/withUrls.length*100)}%`);
  console.log(`Data -> Scores extraction rate: ${withScores.length}/${withData.length} = ${Math.round(withScores.length/withData.length*100)}%`);
  console.log(`Overall URL -> Scores rate: ${withScores.length}/${withUrls.length} = ${Math.round(withScores.length/withUrls.length*100)}%`);

  // Analyze schools with URLs but no data
  console.log('\n=== SCHOOLS WITH CDS URLs BUT NO DATA EXTRACTED ===');
  const urlsNoData = results.filter(s => s.cds_found && !s.cds_data);
  console.log(`Total: ${urlsNoData.length}`);

  // Group by error type
  const errorTypes = {};
  urlsNoData.forEach(s => {
    const errorKey = s.cds_error || 'Unknown';
    errorTypes[errorKey] = errorTypes[errorKey] || [];
    errorTypes[errorKey].push(s.name);
  });

  console.log('\nError breakdown:');
  Object.keys(errorTypes).forEach(error => {
    console.log(`  ${error}: ${errorTypes[error].length} schools`);
  });

  // Sample some schools with errors
  console.log('\nSample schools with errors (first 10):');
  urlsNoData.slice(0, 10).forEach(s => {
    console.log(`  - ${s.name}`);
    console.log(`    URL: ${s.cds_url}`);
    console.log(`    Error: ${s.cds_error || 'None'}`);
  });

  // Analyze schools with data but no scores
  console.log('\n=== SCHOOLS WITH DATA BUT NO TEST SCORES ===');
  const dataNoScores = results.filter(s => s.cds_data && !s.cds_data.sat_25th && !s.cds_data.act_25th);
  console.log(`Total: ${dataNoScores.length}`);

  // Check what data was extracted
  console.log('\nData extracted for these schools:');
  const dataFields = {};
  dataNoScores.forEach(s => {
    Object.keys(s.cds_data).forEach(key => {
      if (s.cds_data[key] !== null) {
        dataFields[key] = (dataFields[key] || 0) + 1;
      }
    });
  });
  Object.keys(dataFields).forEach(field => {
    console.log(`  ${field}: ${dataFields[field]} schools`);
  });

  // Sample schools
  console.log('\nSample schools with data but no scores (first 10):');
  dataNoScores.slice(0, 10).forEach(s => {
    console.log(`  - ${s.name}`);
    console.log(`    URL: ${s.cds_url}`);
    console.log(`    Data extracted:`, Object.keys(s.cds_data).filter(k => s.cds_data[k] !== null));
  });

  // Analyze successful extractions
  console.log('\n=== SUCCESSFUL EXTRACTIONS (WITH SCORES) ===');
  const withSatScores = results.filter(s => s.cds_data && s.cds_data.sat_25th && s.cds_data.sat_75th);
  const withActScores = results.filter(s => s.cds_data && s.cds_data.act_25th && s.cds_data.act_75th);

  console.log(`Schools with SAT scores: ${withSatScores.length}`);
  console.log(`Schools with ACT scores: ${withActScores.length}`);
  console.log(`Schools with both: ${results.filter(s => s.cds_data && s.cds_data.sat_25th && s.cds_data.act_25th).length}`);

  // Sample successful extractions
  console.log('\nSample successful extractions (first 5):');
  withScores.slice(0, 5).forEach(s => {
    console.log(`  - ${s.name}`);
    console.log(`    SAT: ${s.cds_data.sat_25th}-${s.cds_data.sat_75th}`);
    console.log(`    ACT: ${s.cds_data.act_25th}-${s.cds_data.act_75th}`);
  });

  // Save detailed analysis
  const analysis = {
    summary: {
      total_schools: results.length,
      cds_urls_found: withUrls.length,
      data_extracted: withData.length,
      scores_extracted: withScores.length,
      extraction_efficiency: {
        url_to_data: Math.round(withData.length/withUrls.length*100),
        data_to_scores: Math.round(withScores.length/withData.length*100),
        url_to_scores: Math.round(withScores.length/withUrls.length*100)
      }
    },
    gaps: {
      urls_no_data: urlsNoData.map(s => ({
        id: s.id,
        name: s.name,
        url: s.cds_url,
        error: s.cds_error
      })),
      data_no_scores: dataNoScores.map(s => ({
        id: s.id,
        name: s.name,
        url: s.cds_url,
        data_fields: Object.keys(s.cds_data).filter(k => s.cds_data[k] !== null)
      }))
    }
  };

  fs.writeFileSync(
    path.join(__dirname, 'data/extraction_gap_analysis.json'),
    JSON.stringify(analysis, null, 2)
  );

  console.log('\n=== SAVED DETAILED ANALYSIS ===');
  console.log('File: scripts/data-import/data/extraction_gap_analysis.json');
}

analyzeExtractionGaps();
