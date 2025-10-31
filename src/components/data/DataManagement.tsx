/**
 * DataManagement Component
 *
 * Provides UI for exporting and importing user data as JSON backups
 */

import { useState } from 'react';
import { exportUserData } from './exportUserData';
import { importUserData } from './importUserData';
import { STORAGE_KEYS, MESSAGE_DURATION } from './DataManagement.types';

interface DataManagementProps {
  onDataExported?: () => void;
  onDataImported?: () => void;
}

export function DataManagement({ onDataExported, onDataImported }: DataManagementProps = {}) {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [exportSuccess, setExportSuccess] = useState(false);

  /**
   * Handle export button click
   */
  const handleExport = async () => {
    setIsExporting(true);

    try {
      const success = exportUserData();

      if (success) {
        setExportSuccess(true);
        onDataExported?.();

        // Hide success message after 3 seconds
        setTimeout(() => {
          setExportSuccess(false);
        }, MESSAGE_DURATION.SUCCESS);
      }
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * Handle file input change
   */
  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportMessage(null);

    try {
      await importUserData(file);

      setImportMessage({
        type: 'success',
        text: 'Data imported successfully! Your profile has been restored.'
      });

      onDataImported?.();

      // Hide success message after 3 seconds
      setTimeout(() => {
        setImportMessage(null);
      }, MESSAGE_DURATION.SUCCESS);
    } catch (error) {
      setImportMessage({
        type: 'error',
        text: `Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });

      // Hide error message after 5 seconds
      setTimeout(() => {
        setImportMessage(null);
      }, MESSAGE_DURATION.ERROR);
    } finally {
      setIsImporting(false);
      // Reset file input
      event.target.value = '';
    }
  };

  /**
   * Get data summary from localStorage
   */
  const getDataSummary = () => {
    try {
      const formData = localStorage.getItem(STORAGE_KEYS.FORM_DATA);
      const outcomes = localStorage.getItem(STORAGE_KEYS.OUTCOMES);
      const historicalData = localStorage.getItem(STORAGE_KEYS.HISTORICAL_DATA);

      return {
        hasProfile: formData && formData !== '{}',
        outcomesCount: outcomes ? JSON.parse(outcomes).length : 0,
        historicalDataCount: historicalData ? Object.keys(JSON.parse(historicalData)).length : 0
      };
    } catch {
      return {
        hasProfile: false,
        outcomesCount: 0,
        historicalDataCount: 0
      };
    }
  };

  const dataSummary = getDataSummary();

  return (
    <div className="bg-white/5 rounded-lg p-4 space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-2">Data Management</h2>
        <p className="text-gray-300 text-sm">
          Export your data for backup or import from a previous backup file.
        </p>
      </div>

      {/* Export Section */}
      <div className="space-y-3">
        <div>
          <h3 className="text-lg font-semibold text-white mb-1">Export Your Data</h3>
          <p className="text-gray-400 text-sm">
            Download a complete backup of your profile, application results, and historical data.
          </p>
        </div>

        <button
          onClick={handleExport}
          disabled={isExporting}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          {isExporting ? (
            <>
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
              Exporting...
            </>
          ) : (
            '📤 Export Data'
          )}
        </button>

        {exportSuccess && (
          <div className="bg-green-500/20 text-green-300 p-3 rounded-lg text-sm">
            ✓ Data exported successfully! Check your downloads folder.
          </div>
        )}
      </div>

      {/* Import Section */}
      <div className="space-y-3">
        <div>
          <h3 className="text-lg font-semibold text-white mb-1">Import Your Data</h3>
          <p className="text-gray-400 text-sm">
            Restore your data from a previous backup file. This will overwrite your current data.
          </p>
        </div>

        <label className="block">
          <input
            type="file"
            accept=".json"
            onChange={handleImport}
            disabled={isImporting}
            className="hidden"
          />
          <div className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer">
            {isImporting ? (
              <>
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                Importing...
              </>
            ) : (
              '📥 Choose File'
            )}
          </div>
        </label>

        {importMessage && (
          <div
            className={`p-3 rounded-lg text-sm ${
              importMessage.type === 'success'
                ? 'bg-green-500/20 text-green-300'
                : 'bg-red-500/20 text-red-300'
            }`}
          >
            {importMessage.type === 'success' ? '✓' : '✗'} {importMessage.text}
          </div>
        )}
      </div>

      {/* Data Summary */}
      <div className="border-t border-white/10 pt-4 space-y-2">
        <h3 className="text-lg font-semibold text-white mb-3">Your Data Summary</h3>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-gray-300">
            <span>Profile Data:</span>
            <span className={dataSummary.hasProfile ? 'text-green-400' : 'text-red-400'}>
              {dataSummary.hasProfile ? '✓ Complete' : '✗ Empty'}
            </span>
          </div>

          <div className="flex justify-between text-gray-300">
            <span>Application Outcomes:</span>
            <span>{dataSummary.outcomesCount} records</span>
          </div>

          <div className="flex justify-between text-gray-300">
            <span>Historical Data:</span>
            <span>{dataSummary.historicalDataCount} schools</span>
          </div>
        </div>

        <p className="text-gray-400 text-xs mt-4 italic">
          💡 Regular backups ensure you never lose your progress and college planning data.
        </p>
      </div>
    </div>
  );
}
