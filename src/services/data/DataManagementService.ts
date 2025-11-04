/**
 * Data Management Service
 *
 * Service for data import/export, backup, and deletion.
 *
 * Component #48: Data Management System
 */

import { supabase } from '../../lib/supabaseClient';

export interface DataExport {
  id: string;
  userId: string;
  exportType: string;
  format: string;
  fileUrl?: string;
  fileSize?: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  expiresAt?: Date;
  errorMessage?: string;
  createdAt: Date;
}

export interface ImportResult {
  success: boolean;
  imported: number;
  failed: number;
  errors: string[];
}

export class DataManagementService {
  /**
   * Export all user data
   */
  static async exportAllData(
    userId: string,
    format: 'json' | 'csv' = 'json'
  ): Promise<string> {
    const data: any = {};

    // Get all user data from all tables
    const tables = [
      'list_schools',
      'college_lists',
      'financial_profiles',
      'financial_aid_packages',
      'recommendations',
      'recommenders',
      'user_settings'
    ];

    for (const table of tables) {
      const { data: tableData } = await supabase
        .from(table)
        .select('*')
        .eq('user_id', userId);

      data[table] = tableData || [];
    }

    data.exported_at = new Date().toISOString();
    data.user_id = userId;
    data.version = '1.0';

    if (format === 'json') {
      return JSON.stringify(data, null, 2);
    } else {
      return this.convertToCSV(data);
    }
  }

  /**
   * Import data from backup
   */
  static async importData(
    userId: string,
    data: any
  ): Promise<ImportResult> {
    let imported = 0;
    let failed = 0;
    const errors: string[] = [];

    try {
      // Import each table's data
      for (const [table, records] of Object.entries(data)) {
        if (!Array.isArray(records)) continue;

        for (const record of records as any[]) {
          try {
            // Remove id to let DB generate new ones
            const { id, created_at, updated_at, ...cleanRecord } = record;
            cleanRecord.user_id = userId;

            await supabase.from(table).insert([cleanRecord]);
            imported++;
          } catch (err: any) {
            failed++;
            errors.push(`${table}: ${err.message}`);
          }
        }
      }

      return { success: true, imported, failed, errors };
    } catch (err: any) {
      return {
        success: false,
        imported,
        failed,
        errors: [err.message]
      };
    }
  }

  /**
   * Create a backup
   */
  static async createBackup(userId: string): Promise<string> {
    const data = await this.exportAllData(userId, 'json');

    // In real app, would upload to cloud storage
    // For now, create downloadable JSON
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    // Log the backup
    await supabase.from('data_exports').insert([
      {
        user_id: userId,
        export_type: 'full',
        format: 'json',
        status: 'completed'
      }
    ]);

    return url;
  }

  /**
   * Delete all user data
   */
  static async deleteAllData(userId: string): Promise<void> {
    const tables = [
      'list_schools',
      'college_lists',
      'financial_profiles',
      'financial_aid_packages',
      'financial_documents',
      'financial_deadlines',
      'recommendations',
      'recommenders',
      'recommendation_requirements',
      'recommendation_templates',
      'user_settings',
      'activity_log',
      'data_exports',
      'data_imports'
    ];

    for (const table of tables) {
      await supabase.from(table).delete().eq('user_id', userId);
    }
  }

  /**
   * Get data statistics
   */
  static async getDataStats(userId: string): Promise<Record<string, number>> {
    const stats: Record<string, number> = {};

    const tables = [
      'list_schools',
      'college_lists',
      'recommendations',
      'recommenders',
      'financial_aid_packages',
      'financial_profiles'
    ];

    for (const table of tables) {
      const { count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      stats[table] = count || 0;
    }

    return stats;
  }

  /**
   * Get export history
   */
  static async getExportHistory(userId: string): Promise<DataExport[]> {
    const { data, error } = await supabase
      .from('data_exports')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;

    return data.map((item) => ({
      id: item.id,
      userId: item.user_id,
      exportType: item.export_type,
      format: item.format,
      fileUrl: item.file_url,
      fileSize: item.file_size,
      status: item.status,
      expiresAt: item.expires_at ? new Date(item.expires_at) : undefined,
      errorMessage: item.error_message,
      createdAt: new Date(item.created_at)
    }));
  }

  /**
   * Convert data to CSV format
   */
  private static convertToCSV(data: any): string {
    let csv = '';

    for (const [table, records] of Object.entries(data)) {
      if (!Array.isArray(records) || records.length === 0) continue;

      csv += `\n\n${table.toUpperCase()}\n`;
      const headers = Object.keys(records[0]);
      csv += headers.join(',') + '\n';

      for (const record of records) {
        csv +=
          headers.map((h) => JSON.stringify(record[h] || '')).join(',') + '\n';
      }
    }

    return csv;
  }

  /**
   * Calculate total data size
   */
  static async calculateDataSize(userId: string): Promise<number> {
    const data = await this.exportAllData(userId, 'json');
    return new Blob([data]).size;
  }
}

export default DataManagementService;
