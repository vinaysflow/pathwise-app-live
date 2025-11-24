/**
 * CDS SCRAPER REAL-TIME MONITORING
 *
 * Real-time dashboard for monitoring scraper progress:
 * - Live progress tracking
 * - Success/failure rates by strategy
 * - Average extraction time
 * - Data quality metrics
 * - Error categorization
 * - Estimated time to completion
 *
 * Usage: node scripts/monitor_cds_scraper.cjs
 *
 * @version 2.0.0
 */

const fs = require('fs');
const path = require('path');

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  OUTPUT_DIR: '/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/scripts/scraped_data',
  REFRESH_INTERVAL_MS: 5000, // Refresh every 5 seconds
  CHECKPOINT_PATTERN: /production_checkpoint_(\d+)_.*\.json$/,
};

// ============================================================================
// MONITORING STATE
// ============================================================================

let lastCheckpoint = null;
let startTime = null;
let lastUpdateTime = null;

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Clear console (cross-platform)
 */
function clearConsole() {
  process.stdout.write('\x1B[2J\x1B[0f');
}

/**
 * Format duration (ms to human readable)
 */
function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

/**
 * Format number with commas
 */
function formatNumber(num) {
  return num.toLocaleString();
}

/**
 * Create progress bar
 */
function progressBar(current, total, width = 40) {
  const percentage = total > 0 ? (current / total) * 100 : 0;
  const filled = Math.round((width * current) / total);
  const empty = width - filled;

  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  return `[${bar}] ${percentage.toFixed(1)}%`;
}

// ============================================================================
// CHECKPOINT READING
// ============================================================================

/**
 * Find latest checkpoint file
 */
function findLatestCheckpoint() {
  try {
    const files = fs.readdirSync(CONFIG.OUTPUT_DIR);

    const checkpointFiles = files
      .filter(f => CONFIG.CHECKPOINT_PATTERN.test(f))
      .map(f => ({
        name: f,
        path: path.join(CONFIG.OUTPUT_DIR, f),
        stats: fs.statSync(path.join(CONFIG.OUTPUT_DIR, f)),
      }))
      .sort((a, b) => b.stats.mtime - a.stats.mtime);

    return checkpointFiles.length > 0 ? checkpointFiles[0] : null;

  } catch (error) {
    return null;
  }
}

/**
 * Read checkpoint data
 */
function readCheckpoint(checkpointFile) {
  try {
    const data = fs.readFileSync(checkpointFile.path, 'utf8');
    const checkpoint = JSON.parse(data);

    return {
      ...checkpoint,
      file: checkpointFile.name,
      lastModified: checkpointFile.stats.mtime,
    };
  } catch (error) {
    console.error(`Error reading checkpoint: ${error.message}`);
    return null;
  }
}

// ============================================================================
// DASHBOARD RENDERING
// ============================================================================

/**
 * Render main dashboard
 */
function renderDashboard(checkpoint) {
  clearConsole();

  const now = Date.now();
  const elapsed = startTime ? now - startTime : 0;
  const stats = checkpoint.stats;

  console.log('═'.repeat(80));
  console.log('  🚀 CDS SCRAPER - REAL-TIME MONITORING DASHBOARD');
  console.log('═'.repeat(80));

  // Overall Progress
  console.log('\n📊 OVERALL PROGRESS\n');
  console.log(`  ${progressBar(stats.processed, stats.total, 50)}`);
  console.log(`  Processed: ${stats.processed} / ${stats.total} schools`);
  console.log(`  Runtime: ${formatDuration(elapsed)}`);
  console.log(`  Last Update: ${new Date(checkpoint.lastModified).toLocaleTimeString()}`);

  // Performance Metrics
  console.log('\n⚡ PERFORMANCE\n');

  const successRate = stats.processed > 0 ? (stats.successful / stats.processed * 100).toFixed(1) : '0.0';
  const failureRate = stats.processed > 0 ? (stats.failed / stats.processed * 100).toFixed(1) : '0.0';
  const avgTime = stats.avgExtractionTime || 0;

  console.log(`  Success Rate:     ${successRate}% (${stats.successful} schools)`);
  console.log(`  Failure Rate:     ${failureRate}% (${stats.failed} schools)`);
  console.log(`  Skipped:          ${stats.skipped} schools`);
  console.log(`  Avg Extract Time: ${avgTime}ms`);

  // Estimate time remaining
  if (stats.processed > 0 && stats.avgExtractionTime > 0) {
    const remaining = stats.total - stats.processed;
    const estimatedMs = remaining * stats.avgExtractionTime * 1.5; // Add 50% buffer for rate limiting
    console.log(`  Est. Completion:  ${formatDuration(estimatedMs)}`);
  }

  // Data Quality
  console.log('\n📈 DATA QUALITY\n');

  const conf = stats.confidenceDistribution || {};
  const totalWithConfidence = (conf.high || 0) + (conf.medium || 0) + (conf.low || 0);

  console.log(`  High Confidence (80-100):   ${conf.high || 0} (${totalWithConfidence > 0 ? ((conf.high || 0) / totalWithConfidence * 100).toFixed(0) : 0}%)`);
  console.log(`  Medium Confidence (60-79):  ${conf.medium || 0} (${totalWithConfidence > 0 ? ((conf.medium || 0) / totalWithConfidence * 100).toFixed(0) : 0}%)`);
  console.log(`  Low Confidence (50-59):     ${conf.low || 0} (${totalWithConfidence > 0 ? ((conf.low || 0) / totalWithConfidence * 100).toFixed(0) : 0}%)`);
  console.log(`  Failed (< 50):              ${conf.failed || 0}`);

  // Data Coverage
  console.log('\n🎯 DATA COVERAGE\n');
  console.log(`  Acceptance Rate:  ${stats.withAcceptanceRate || 0} schools`);
  console.log(`  Applicant Data:   ${stats.withApplicantData || 0} schools`);
  console.log(`  SAT Scores:       ${stats.withSAT || 0} schools`);
  console.log(`  ACT Scores:       ${stats.withACT || 0} schools`);
  console.log(`  GPA Data:         ${stats.withGPA || 0} schools`);

  // Strategy Performance
  console.log('\n🔍 STRATEGY SUCCESS RATES\n');

  const sources = stats.sources || {};
  const strategyAttempts = stats.strategyAttempts || {};
  const strategySuccesses = stats.strategySuccesses || {};

  Object.keys(sources).forEach(source => {
    const attempts = strategyAttempts[source] || 0;
    const successes = strategySuccesses[source] || 0;
    const rate = attempts > 0 ? (successes / attempts * 100).toFixed(1) : '0.0';

    console.log(`  ${source.padEnd(20)}: ${successes.toString().padStart(4)} / ${attempts.toString().padStart(4)} (${rate}%)`);
  });

  // Error Breakdown
  console.log('\n❌ ERROR BREAKDOWN\n');

  const errors = stats.errors || {};
  const errorTypes = [
    { key: 'no_website', label: 'No Website' },
    { key: 'no_cds_found', label: 'No CDS Found' },
    { key: 'pdf_download_failed', label: 'PDF Download Failed' },
    { key: 'pdf_parse_failed', label: 'PDF Parse Failed' },
    { key: 'extraction_failed', label: 'Extraction Failed' },
    { key: 'robots_txt_blocked', label: 'Robots.txt Blocked' },
    { key: 'daytime_restriction', label: 'Daytime Restriction' },
  ];

  errorTypes.forEach(({ key, label }) => {
    const count = errors[key] || 0;
    if (count > 0) {
      console.log(`  ${label.padEnd(25)}: ${count}`);
    }
  });

  // Recent Results
  console.log('\n📋 RECENT EXTRACTIONS\n');

  const recentResults = checkpoint.results.slice(-5).reverse();
  if (recentResults.length > 0) {
    recentResults.forEach((result, i) => {
      const confidence = result.confidence_score || 0;
      const confidenceIcon = confidence >= 80 ? '✅' : confidence >= 60 ? '⚠️' : '❌';
      console.log(`  ${confidenceIcon} ${result.school_name.substring(0, 40).padEnd(40)} | Confidence: ${confidence}%`);
    });
  } else {
    console.log('  No results yet...');
  }

  console.log('\n' + '═'.repeat(80));
  console.log('  Press Ctrl+C to stop monitoring');
  console.log('═'.repeat(80));
}

// ============================================================================
// MONITORING LOOP
// ============================================================================

/**
 * Main monitoring loop
 */
async function monitor() {
  console.log('🔍 Starting CDS Scraper Monitor...\n');

  // Check if output directory exists
  if (!fs.existsSync(CONFIG.OUTPUT_DIR)) {
    console.error(`❌ Output directory not found: ${CONFIG.OUTPUT_DIR}`);
    console.error('   Make sure the scraper has been started.');
    process.exit(1);
  }

  startTime = Date.now();

  while (true) {
    // Find latest checkpoint
    const checkpointFile = findLatestCheckpoint();

    if (!checkpointFile) {
      clearConsole();
      console.log('⏳ Waiting for scraper to start...');
      console.log('   No checkpoint files found yet.');
      console.log(`   Looking in: ${CONFIG.OUTPUT_DIR}`);
      console.log('\n   Press Ctrl+C to exit');

      await new Promise(resolve => setTimeout(resolve, CONFIG.REFRESH_INTERVAL_MS));
      continue;
    }

    // Read checkpoint
    const checkpoint = readCheckpoint(checkpointFile);

    if (!checkpoint) {
      console.error('❌ Error reading checkpoint file');
      await new Promise(resolve => setTimeout(resolve, CONFIG.REFRESH_INTERVAL_MS));
      continue;
    }

    // Render dashboard
    renderDashboard(checkpoint);

    lastCheckpoint = checkpoint;
    lastUpdateTime = Date.now();

    // Check if scraper has finished
    if (checkpoint.stats.processed >= checkpoint.stats.total) {
      console.log('\n✅ Scraper has completed!');
      break;
    }

    // Wait before next refresh
    await new Promise(resolve => setTimeout(resolve, CONFIG.REFRESH_INTERVAL_MS));
  }
}

// ============================================================================
// SIGNAL HANDLERS
// ============================================================================

process.on('SIGINT', () => {
  console.log('\n\n👋 Monitoring stopped');
  process.exit(0);
});

// ============================================================================
// RUN
// ============================================================================

if (require.main === module) {
  monitor().catch(error => {
    console.error('\n❌ Monitor error:', error.message);
    process.exit(1);
  });
}

module.exports = { monitor };
