/**
 * Data Management Component
 *
 * UI for data export, import, backup, and deletion.
 *
 * Component #48: Data Management System
 */

import React, { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import toast from 'react-hot-toast';
import { DataManagementService } from '../../services/data/DataManagementService';
import ConfirmDialog from '../ui/ConfirmDialog';
import InputDialog from '../ui/InputDialog';

interface DataManagementProps {
  userId: string;
}

export function DataManagement({ userId }: DataManagementProps) {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [loading, setLoading] = useState(false);
  const [dataSize, setDataSize] = useState<number>(0);

  // Dialog state for replacing window.confirm / window.prompt
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'warning' | 'info';
    onConfirm: () => void;
  }>({
    isOpen: false, title: '', message: '', confirmLabel: 'Confirm',
    variant: 'info', onConfirm: () => {},
  });
  const [inputDialog, setInputDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    placeholder: string;
    onSubmit: (value: string) => void;
  }>({
    isOpen: false, title: '', message: '', placeholder: '',
    onSubmit: () => {},
  });

  useEffect(() => {
    loadStats();
    loadDataSize();
  }, [userId]);

  const loadStats = async () => {
    try {
      const data = await DataManagementService.getDataStats(userId);
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const loadDataSize = async () => {
    try {
      const size = await DataManagementService.calculateDataSize(userId);
      setDataSize(size);
    } catch (error) {
      console.error('Failed to calculate data size:', error);
    }
  };

  /** Share a file via native share sheet or web anchor download */
  const downloadOrShare = async (data: string, filename: string, mimeType: string) => {
    if (Capacitor.isNativePlatform()) {
      const { Filesystem, Directory } = await import('@capacitor/filesystem');
      const { Share } = await import('@capacitor/share');
      await Filesystem.writeFile({ path: filename, data, directory: Directory.Cache });
      const uri = await Filesystem.getUri({ path: filename, directory: Directory.Cache });
      await Share.share({ title: filename, url: uri.uri });
    } else {
      const blob = new Blob([data], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    setLoading(true);
    try {
      const data = await DataManagementService.exportAllData(userId, format);
      const mimeType = format === 'json' ? 'application/json' : 'text/csv';
      const filename = `pathwise-data-${new Date().toISOString().split('T')[0]}.${format}`;
      await downloadOrShare(data, filename, mimeType);

      toast.success('Export successful!');
    } catch (err) {
      console.error('Export failed:', err);
      toast.error('Export failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBackup = async () => {
    setLoading(true);
    try {
      const backupUrl = await DataManagementService.createBackup(userId);

      if (Capacitor.isNativePlatform()) {
        // On native the backup URL is a blob: URL — fetch its content and share
        const resp = await fetch(backupUrl);
        const text = await resp.text();
        await downloadOrShare(text, `pathwise-backup-${Date.now()}.json`, 'application/json');
      } else {
        const a = document.createElement('a');
        a.href = backupUrl;
        a.download = `pathwise-backup-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(backupUrl);
      }

      toast.success('Backup created successfully!');
    } catch (err) {
      console.error('Backup failed:', err);
      toast.error('Backup failed');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      const result = await DataManagementService.importData(userId, data);

      if (result.failed > 0) {
        toast.error(`Import: ${result.imported} ok, ${result.failed} failed`);
      } else {
        toast.success(`Import complete! ${result.imported} items imported.`);
      }

      loadStats();
    } catch (err) {
      console.error('Import failed:', err);
      toast.error('Import failed. Please check the file format.');
    } finally {
      setLoading(false);
      event.target.value = '';
    }
  };

  const handleDeleteAll = () => {
    // Step 1: First confirmation
    setConfirmDialog({
      isOpen: true,
      title: 'Delete All Data?',
      message: 'This will permanently delete ALL your data. This action cannot be undone. Are you absolutely sure?',
      confirmLabel: 'Yes, Delete Everything',
      variant: 'danger',
      onConfirm: () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        // Step 2: Final confirmation — type DELETE
        setInputDialog({
          isOpen: true,
          title: 'Final Confirmation',
          message: 'All applications, schools, recommendations, and settings will be deleted. Type "DELETE" to confirm.',
          placeholder: 'Type DELETE',
          onSubmit: async (value: string) => {
            setInputDialog((prev) => ({ ...prev, isOpen: false }));
            if (value !== 'DELETE') {
              toast.error('Deletion cancelled');
              return;
            }
            setLoading(true);
            try {
              await DataManagementService.deleteAllData(userId);
              toast.success('All data has been deleted');
              loadStats();
            } catch (err) {
              console.error('Delete failed:', err);
              toast.error('Failed to delete data');
            } finally {
              setLoading(false);
            }
          },
        });
      },
    });
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        variant={confirmDialog.variant}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />
      <InputDialog
        isOpen={inputDialog.isOpen}
        title={inputDialog.title}
        message={inputDialog.message}
        placeholder={inputDialog.placeholder}
        onSubmit={inputDialog.onSubmit}
        onCancel={() => setInputDialog((prev) => ({ ...prev, isOpen: false }))}
      />
      <h1 className="text-3xl font-bold mb-6">Data Management</h1>

      {loading && (
        <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg">
          ⏳ Processing...
        </div>
      )}

      {stats && (
        <div className="mb-6 p-6 bg-white rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">📊 Your Data</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="p-3 bg-gray-50 rounded">
              <div className="text-gray-600 text-sm">Schools in Lists</div>
              <div className="text-2xl font-bold">{stats.list_schools || 0}</div>
            </div>
            <div className="p-3 bg-gray-50 rounded">
              <div className="text-gray-600 text-sm">Lists</div>
              <div className="text-2xl font-bold">{stats.college_lists || 0}</div>
            </div>
            <div className="p-3 bg-gray-50 rounded">
              <div className="text-gray-600 text-sm">Recommendations</div>
              <div className="text-2xl font-bold">{stats.recommendations || 0}</div>
            </div>
            <div className="p-3 bg-gray-50 rounded">
              <div className="text-gray-600 text-sm">Recommenders</div>
              <div className="text-2xl font-bold">{stats.recommenders || 0}</div>
            </div>
            <div className="p-3 bg-gray-50 rounded">
              <div className="text-gray-600 text-sm">Aid Packages</div>
              <div className="text-2xl font-bold">
                {stats.financial_aid_packages || 0}
              </div>
            </div>
            <div className="p-3 bg-gray-50 rounded">
              <div className="text-gray-600 text-sm">Total Size</div>
              <div className="text-2xl font-bold">{formatBytes(dataSize)}</div>
            </div>
          </div>
        </div>
      )}

      <div className="mb-6 p-6 bg-white rounded-lg shadow">
        <h2 className="text-xl font-bold mb-2">📥 Export Data</h2>
        <p className="text-gray-600 mb-4">
          Download all your data in JSON or CSV format
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => handleExport('json')}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            📄 Export as JSON
          </button>
          <button
            onClick={() => handleExport('csv')}
            disabled={loading}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            📊 Export as CSV
          </button>
        </div>
      </div>

      <div className="mb-6 p-6 bg-white rounded-lg shadow">
        <h2 className="text-xl font-bold mb-2">💾 Backup</h2>
        <p className="text-gray-600 mb-4">
          Create a complete backup of all your data.
        </p>
        <button
          onClick={handleBackup}
          disabled={loading}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          💾 Create Backup
        </button>
      </div>

      <div className="mb-6 p-6 bg-white rounded-lg shadow">
        <h2 className="text-xl font-bold mb-2">📤 Import Data</h2>
        <p className="text-gray-600 mb-4">
          Restore from a previous backup.
        </p>
        <div className="flex items-center gap-3">
          <label className="flex-1 cursor-pointer">
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              disabled={loading}
              className="hidden"
              id="import-file"
            />
            <div
              className={`px-4 py-2 border-2 border-dashed rounded-lg text-center transition ${
                loading
                  ? 'opacity-50 cursor-not-allowed'
                  : 'border-gray-300 hover:border-blue-500 hover:bg-blue-50'
              }`}
            >
              📁 Choose file to import
            </div>
          </label>
        </div>
        <p className="text-sm text-gray-500 mt-2">
          Only JSON backup files are supported
        </p>
      </div>

      <div className="p-6 bg-red-50 rounded-lg border-2 border-red-200">
        <h2 className="text-xl font-bold text-red-800 mb-2">🗑️ Danger Zone</h2>
        <p className="text-gray-700 mb-4">
          <strong>Warning:</strong> This will permanently delete all your data.
        </p>
        <p className="text-gray-700 mb-4">
          <strong>This action cannot be undone.</strong>
        </p>
        <button
          onClick={handleDeleteAll}
          disabled={loading}
          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-bold"
        >
          🗑️ Delete All Data
        </button>
      </div>
    </div>
  );
}

export default DataManagement;
