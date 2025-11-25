/**
 * importUserData
 *
 * Imports user profile from JSON backup file
 */

import type { UserData } from './DataManagement.types';
import { STORAGE_KEYS } from './DataManagement.types';

/**
 * Import user data from JSON file
 *
 * Reads a backup file, validates the structure, and restores all user data to localStorage.
 *
 * @param file - The File object containing backup data
 * @returns Promise<boolean> - Resolves to true on success, rejects on error
 */
export function importUserData(file: File): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        // Parse JSON data
        const userData: UserData = JSON.parse(e.target?.result as string);

        // Validate required structure
        if (!userData.profile || !userData.metadata) {
          throw new Error('Invalid data format');
        }

        // Import profile data
        if (userData.profile.formData) {
          localStorage.setItem(STORAGE_KEYS.FORM_DATA, JSON.stringify(userData.profile.formData));
        }

        if (userData.profile.applicationResults) {
          localStorage.setItem(STORAGE_KEYS.USER_RESULTS, JSON.stringify(userData.profile.applicationResults));
        }

        if (userData.profile.xp !== undefined) {
          localStorage.setItem(STORAGE_KEYS.XP, userData.profile.xp.toString());
        }

        if (userData.profile.premiumInsights) {
          localStorage.setItem(STORAGE_KEYS.PREMIUM_INSIGHTS, 'true');
        }

        // Import application data
        if (userData.data.outcomes) {
          localStorage.setItem(STORAGE_KEYS.OUTCOMES, JSON.stringify(userData.data.outcomes));
        }

        if (userData.data.historicalData) {
          localStorage.setItem(STORAGE_KEYS.HISTORICAL_DATA, JSON.stringify(userData.data.historicalData));
        }

        if (userData.data.historicalDataTimestamp) {
          localStorage.setItem(STORAGE_KEYS.HISTORICAL_DATA_TIMESTAMP, userData.data.historicalDataTimestamp);
        }

        console.log('💾 User data imported successfully');
        resolve(true);
      } catch (error) {
        console.error('❌ Error importing user data:', error);
        reject(error);
      }
    };

    reader.onerror = (error) => {
      console.error('❌ Error reading file:', error);
      reject(new Error('Failed to read file'));
    };

    reader.readAsText(file);
  });
}
