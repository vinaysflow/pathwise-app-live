/**
 * exportUserData
 *
 * Exports complete user profile to JSON file for backup
 */

import { Capacitor } from '@capacitor/core';
import type { UserData } from './DataManagement.types';
import { STORAGE_KEYS, EXPORT_CONFIG } from './DataManagement.types';
import { storageAdapter } from '../../lib/storage';

/**
 * Export user data to JSON file
 *
 * Collects all user data from localStorage, packages it into a structured JSON object,
 * and triggers a browser download of the backup file.
 *
 * @returns boolean - True if export successful, false on error
 */
export async function exportUserData(): Promise<boolean> {
  try {
    // Collect data from localStorage
    const userData: UserData = {
      profile: {
        formData: JSON.parse(storageAdapter.getItem(STORAGE_KEYS.FORM_DATA) || '{}'),
        applicationResults: JSON.parse(storageAdapter.getItem(STORAGE_KEYS.USER_RESULTS) || '[]'),
        xp: parseInt(storageAdapter.getItem(STORAGE_KEYS.XP) || '0'),
        premiumInsights: storageAdapter.getItem(STORAGE_KEYS.PREMIUM_INSIGHTS) === 'true'
      },
      data: {
        outcomes: JSON.parse(storageAdapter.getItem(STORAGE_KEYS.OUTCOMES) || '[]'),
        historicalData: JSON.parse(storageAdapter.getItem(STORAGE_KEYS.HISTORICAL_DATA) || '{}'),
        historicalDataTimestamp: storageAdapter.getItem(STORAGE_KEYS.HISTORICAL_DATA_TIMESTAMP) || undefined
      },
      metadata: {
        exportDate: new Date().toISOString(),
        version: EXPORT_CONFIG.VERSION,
        source: EXPORT_CONFIG.SOURCE
      }
    };

    // Convert to formatted JSON
    const jsonData = JSON.stringify(userData, null, 2);

    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `${EXPORT_CONFIG.FILE_PREFIX}-${dateStr}${EXPORT_CONFIG.FILE_EXTENSION}`;

    if (Capacitor.isNativePlatform()) {
      // Native: write to cache dir and open share sheet
      const { Filesystem, Directory } = await import('@capacitor/filesystem');
      const { Share } = await import('@capacitor/share');
      await Filesystem.writeFile({
        path: filename,
        data: jsonData,
        directory: Directory.Cache,
      });
      const uri = await Filesystem.getUri({
        path: filename,
        directory: Directory.Cache,
      });
      await Share.share({ title: 'PathWise Backup', url: uri.uri });
    } else {
      // Web: standard <a>.click() download
      const blob = new Blob([jsonData], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    if (import.meta.env.DEV) console.log('💾 User data exported successfully');
    return true;
  } catch (error) {
    console.error('❌ Error exporting user data:', error);
    return false;
  }
}
