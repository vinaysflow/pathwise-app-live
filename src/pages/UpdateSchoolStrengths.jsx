import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

/**
 * Update School Strengths Page
 *
 * Runs the UPDATE SQL statements to populate the strengths field
 * for all schools in the database.
 */
const UpdateSchoolStrengths = () => {
  const [status, setStatus] = useState('ready'); // ready, running, complete, error
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [errors, setErrors] = useState([]);
  const [log, setLog] = useState([]);

  const addLog = (message) => {
    setLog(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const runUpdates = async () => {
    try {
      setStatus('running');
      setErrors([]);
      setLog([]);
      addLog('🚀 Starting school strengths update...');

      // Fetch the SQL file content
      addLog('📖 Loading UPDATE statements...');
      const response = await fetch('/update_school_strengths.sql');
      const sqlContent = await response.text();

      // Parse UPDATE statements
      const updates = [];
      const lines = sqlContent.split('\n');

      lines.forEach(line => {
        if (line.trim().startsWith('UPDATE schools')) {
          // Extract scorecard ID and strengths JSON
          const scorecardMatch = line.match(/college_scorecard_id = '(\d+)'/);
          const strengthsMatch = line.match(/strengths = '(\[.*?\])'/);

          if (scorecardMatch && strengthsMatch) {
            updates.push({
              scorecardId: scorecardMatch[1],
              strengths: JSON.parse(strengthsMatch[1])
            });
          }
        }
      });

      addLog(`✅ Parsed ${updates.length} UPDATE statements`);
      setProgress({ current: 0, total: updates.length });

      // Run updates in batches of 10 for better performance
      const BATCH_SIZE = 10;
      let completed = 0;
      const errorList = [];

      for (let i = 0; i < updates.length; i += BATCH_SIZE) {
        const batch = updates.slice(i, i + BATCH_SIZE);

        // Run batch in parallel
        const batchPromises = batch.map(async (update) => {
          const { data, error } = await supabase
            .from('schools')
            .update({ strengths: update.strengths })
            .eq('college_scorecard_id', update.scorecardId);

          if (error) {
            errorList.push({ scorecardId: update.scorecardId, error: error.message });
            return false;
          }
          return true;
        });

        const results = await Promise.all(batchPromises);
        const batchSuccesses = results.filter(r => r).length;
        completed += batchSuccesses;

        setProgress({ current: completed, total: updates.length });
        addLog(`📊 Progress: ${completed}/${updates.length} (${Math.round(completed/updates.length*100)}%)`);
      }

      if (errorList.length > 0) {
        setErrors(errorList);
        addLog(`⚠️  Completed with ${errorList.length} errors`);
        setStatus('complete');
      } else {
        addLog(`🎉 SUCCESS! All ${updates.length} schools updated`);
        setStatus('complete');
      }

    } catch (error) {
      console.error('Update error:', error);
      addLog(`❌ Error: ${error.message}`);
      setErrors([{ error: error.message }]);
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen-dvh bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-white">
          <h1 className="text-4xl font-bold mb-2">🔧 Update School Strengths</h1>
          <p className="text-white/70">Populate program data for all schools from College Scorecard API</p>
        </div>

        {/* Instructions */}
        <div className="glass rounded-xl p-6">
          <h2 className="text-xl font-bold text-white mb-4">📋 What This Does</h2>
          <ul className="space-y-2 text-white/80">
            <li className="flex items-start gap-2">
              <span className="text-green-400">1.</span>
              <span>Loads the generated SQL file with program data for 379 schools</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">2.</span>
              <span>Updates each school's <code className="bg-white/10 px-2 py-0.5 rounded">strengths</code> field with programs they offer</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">3.</span>
              <span>Example: Fashion Institute will get <code className="bg-white/10 px-2 py-0.5 rounded">["Visual & Performing Arts"]</code></span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">4.</span>
              <span>Tech schools will get <code className="bg-white/10 px-2 py-0.5 rounded">["Computer Science", "Engineering", ...]</code></span>
            </li>
          </ul>
        </div>

        {/* Status Card */}
        <div className="glass rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white">Status</h2>
            {status === 'ready' && (
              <span className="px-4 py-2 bg-blue-500/20 text-blue-300 rounded-full text-sm font-bold border border-blue-500/30">
                Ready to Run
              </span>
            )}
            {status === 'running' && (
              <span className="px-4 py-2 bg-yellow-500/20 text-yellow-300 rounded-full text-sm font-bold border border-yellow-500/30 animate-pulse">
                Running...
              </span>
            )}
            {status === 'complete' && (
              <span className="px-4 py-2 bg-green-500/20 text-green-300 rounded-full text-sm font-bold border border-green-500/30">
                ✅ Complete
              </span>
            )}
            {status === 'error' && (
              <span className="px-4 py-2 bg-red-500/20 text-red-300 rounded-full text-sm font-bold border border-red-500/30">
                ❌ Error
              </span>
            )}
          </div>

          {/* Progress Bar */}
          {status === 'running' && (
            <div className="mb-6">
              <div className="flex justify-between text-white/70 text-sm mb-2">
                <span>Progress</span>
                <span>{progress.current}/{progress.total} schools</span>
              </div>
              <div className="h-4 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
                  style={{ width: `${(progress.current / progress.total) * 100}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Run Button */}
          {status === 'ready' && (
            <button
              onClick={runUpdates}
              className="w-full py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white text-lg font-bold rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg"
            >
              🚀 Run Database Update
            </button>
          )}

          {/* Retry Button */}
          {(status === 'complete' || status === 'error') && (
            <button
              onClick={() => {
                setStatus('ready');
                setProgress({ current: 0, total: 0 });
                setErrors([]);
                setLog([]);
              }}
              className="w-full py-4 bg-white/10 hover:bg-white/20 text-white text-lg font-bold rounded-lg transition-all"
            >
              ↻ Reset
            </button>
          )}
        </div>

        {/* Log */}
        {log.length > 0 && (
          <div className="glass rounded-xl p-6">
            <h2 className="text-xl font-bold text-white mb-4">📜 Log</h2>
            <div className="bg-black/30 rounded-lg p-4 max-h-96 overflow-y-auto font-mono text-sm">
              {log.map((entry, idx) => (
                <div key={idx} className="text-green-300 mb-1">{entry}</div>
              ))}
            </div>
          </div>
        )}

        {/* Errors */}
        {errors.length > 0 && (
          <div className="glass rounded-xl p-6 border-2 border-red-500/30">
            <h2 className="text-xl font-bold text-red-300 mb-4">❌ Errors ({errors.length})</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {errors.slice(0, 10).map((err, idx) => (
                <div key={idx} className="bg-red-500/10 rounded p-3 text-red-200 text-sm">
                  {err.scorecardId && <div className="font-bold">School ID: {err.scorecardId}</div>}
                  <div>{err.error}</div>
                </div>
              ))}
              {errors.length > 10 && (
                <div className="text-white/60 text-sm">...and {errors.length - 10} more errors</div>
              )}
            </div>
          </div>
        )}

        {/* Next Steps */}
        {status === 'complete' && errors.length === 0 && (
          <div className="glass rounded-xl p-6 border-2 border-green-500/30 bg-green-500/10">
            <h2 className="text-2xl font-bold text-white mb-4">🎉 Update Complete!</h2>
            <div className="space-y-3 text-white/80">
              <p>All schools now have program data. The filter will now work correctly:</p>
              <ul className="space-y-2 ml-4">
                <li className="flex items-start gap-2">
                  <span className="text-green-400">✅</span>
                  <span><strong>Fashion Institute</strong> → Shows only for art/design majors</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-400">✅</span>
                  <span><strong>Tech schools</strong> → Shows for CS/Engineering majors</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-400">✅</span>
                  <span><strong>Liberal arts colleges</strong> → Shows for humanities majors</span>
                </li>
              </ul>
              <div className="mt-6 p-4 bg-blue-500/10 rounded-lg border border-blue-500/30">
                <div className="font-bold text-blue-200 mb-2">Next Step:</div>
                <div className="text-white/70">Go to <a href="/results" className="text-blue-300 underline">Results Page</a> and test with your profile. You should now only see relevant schools!</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpdateSchoolStrengths;
