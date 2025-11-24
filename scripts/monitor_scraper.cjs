/**
 * Monitor Scraper Progress
 *
 * Real-time monitoring of the scraper's progress
 */

const fs = require('fs');
const path = require('path');

const SCRAPER_DIR = '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/scraped_data';

function getLatestCheckpoint() {
  if (!fs.existsSync(SCRAPER_DIR)) {
    return null;
  }

  const checkpoints = fs.readdirSync(SCRAPER_DIR)
    .filter(f => f.startsWith('checkpoint_') && f.endsWith('.json'))
    .map(f => ({
      name: f,
      path: path.join(SCRAPER_DIR, f),
      mtime: fs.statSync(path.join(SCRAPER_DIR, f)).mtime
    }))
    .sort((a, b) => b.mtime - a.mtime);

  return checkpoints.length > 0 ? checkpoints[0] : null;
}

function getLatestResults() {
  if (!fs.existsSync(SCRAPER_DIR)) {
    return null;
  }

  const results = fs.readdirSync(SCRAPER_DIR)
    .filter(f => f.startsWith('gpa_data_') && f.endsWith('.json'))
    .map(f => ({
      name: f,
      path: path.join(SCRAPER_DIR, f),
      mtime: fs.statSync(path.join(SCRAPER_DIR, f)).mtime
    }))
    .sort((a, b) => b.mtime - a.mtime);

  return results.length > 0 ? results[0] : null;
}

function displayProgress() {
  console.clear();
  console.log('🔍 GPA Scraper Progress Monitor');
  console.log('='.repeat(60));
  console.log(`Time: ${new Date().toLocaleTimeString()}\n`);

  // Check for final results
  const results = getLatestResults();
  if (results) {
    const data = JSON.parse(fs.readFileSync(results.path, 'utf8'));
    const statsFile = results.path.replace('gpa_data_', 'stats_');

    if (fs.existsSync(statsFile)) {
      const stats = JSON.parse(fs.readFileSync(statsFile, 'utf8'));

      console.log('✅ SCRAPER COMPLETED!');
      console.log('-'.repeat(60));
      console.log(`Total Schools: ${stats.total}`);
      console.log(`Processed: ${stats.processed}`);
      console.log(`Successful: ${stats.successful} (${stats.coverage_percent}%)`);
      console.log(`Failed: ${stats.failed}`);
      console.log(`Time Elapsed: ${stats.elapsed_minutes} minutes`);
      console.log(`\nResults file: ${results.name}`);
      console.log(`Created: ${results.mtime.toLocaleString()}`);
      console.log('\n📁 Output Files:');
      console.log(`  ${results.name} (${data.length} records)`);
      console.log(`  ${path.basename(statsFile)}`);
      console.log('\n✨ Ready to import! Run: node scripts/import_gpa_data.cjs');
      return true; // Scraper is done
    }
  }

  // Check for checkpoint
  const checkpoint = getLatestCheckpoint();
  if (!checkpoint) {
    console.log('⏳ Waiting for scraper to start...');
    console.log('   No checkpoints found yet');
    return false;
  }

  const data = JSON.parse(fs.readFileSync(checkpoint.path, 'utf8'));
  const { metadata, results: checkpointResults } = data;

  console.log('⏳ IN PROGRESS');
  console.log('-'.repeat(60));
  console.log(`Processed: ${metadata.stats.processed}/${metadata.stats.total}`);

  const percent = ((metadata.stats.processed / metadata.stats.total) * 100).toFixed(1);
  console.log(`Progress: ${percent}%`);

  // Progress bar
  const barLength = 40;
  const filled = Math.floor((metadata.stats.processed / metadata.stats.total) * barLength);
  const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);
  console.log(`[${bar}]`);

  const successRate = ((metadata.stats.successful / metadata.stats.processed) * 100).toFixed(1);
  console.log(`\nSuccessful: ${metadata.stats.successful} (${successRate}%)`);
  console.log(`Failed: ${metadata.stats.failed}`);

  // Estimate time remaining
  const elapsed = Date.now() - metadata.stats.startTime;
  const rate = metadata.stats.processed / (elapsed / 1000);
  const remaining = metadata.stats.total - metadata.stats.processed;
  const etaSeconds = remaining / rate;
  const etaMinutes = Math.ceil(etaSeconds / 60);

  console.log(`\nTime Elapsed: ${Math.floor(elapsed / 60000)} minutes`);
  console.log(`ETA: ~${etaMinutes} minutes remaining`);
  console.log(`Rate: ${rate.toFixed(2)} schools/sec`);

  console.log(`\n📁 Latest Checkpoint: ${checkpoint.name}`);
  console.log(`   Updated: ${checkpoint.mtime.toLocaleString()}`);
  console.log(`   Records: ${checkpointResults.length}`);

  return false; // Still running
}

function main() {
  console.log('Starting monitor... Press Ctrl+C to exit\n');

  // Display immediately
  const isDone = displayProgress();

  if (isDone) {
    process.exit(0);
  }

  // Update every 5 seconds
  const interval = setInterval(() => {
    const isDone = displayProgress();
    if (isDone) {
      clearInterval(interval);
      console.log('\n✅ Monitoring complete.');
      process.exit(0);
    }
  }, 5000);
}

main();
