/**
 * Financial Aid Service
 *
 * Complete financial aid management including EFC calculation,
 * net price estimates, FAFSA/CSS Profile tracking, and aid package comparison.
 *
 * Component #44: Financial Aid System
 *
 * IMPORTANT: Uses raw fetch + anon key only (no supabase.auth.getSession())
 * to avoid authentication hangs. Follows ApplicationsService pattern.
 */

import type {
  FinancialProfile,
  FinancialAidPackage,
  FinancialDocument,
  FinancialDeadline,
  EFCCalculation,
  NetPriceEstimate,
} from '@/types/financial';

export class FinancialAidService {
  // ============= FINANCIAL PROFILE =============

  /**
   * Get financial profile for user
   */
  static async getProfile(userId: string): Promise<FinancialProfile | null> {
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/financial_profiles?user_id=eq.${userId}&select=*`;

    try {
      const response = await fetch(url, {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch profile:', await response.text());
        return null;
      }

      const data = await response.json();
      if (!data || data.length === 0) return null;

      return this.transformProfile(data[0]);
    } catch (err) {
      console.error('Fetch failed:', err);
      return null;
    }
  }

  /**
   * Create financial profile
   */
  static async createProfile(profile: Partial<FinancialProfile>): Promise<FinancialProfile> {
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/financial_profiles`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          user_id: profile.userId,
          annual_income: profile.annualIncome,
          household_size: profile.householdSize,
          num_in_college: profile.numInCollege,
          assets: profile.assets,
          parent_assets: profile.parentAssets,
          calculated_efc: profile.calculatedEFC,
          fafsa_status: profile.fafsaStatus || 'not_started',
          css_status: profile.cssStatus || 'not_started',
          notes: profile.notes,
        })
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('Failed to create profile:', text);
        throw new Error(`Failed to create profile: ${response.status}`);
      }

      const data = await response.json();
      return this.transformProfile(data[0]);
    } catch (err) {
      console.error('Failed to create profile:', err);
      throw err;
    }
  }

  /**
   * Update financial profile
   */
  static async updateProfile(
    id: string,
    updates: Partial<FinancialProfile>
  ): Promise<FinancialProfile> {
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const url = `${SUPABASE_URL}/rest/v1/financial_profiles?id=eq.${id}`;

    try {
      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          annual_income: updates.annualIncome,
          household_size: updates.householdSize,
          num_in_college: updates.numInCollege,
          assets: updates.assets,
          parent_assets: updates.parentAssets,
          calculated_efc: updates.calculatedEFC,
          fafsa_status: updates.fafsaStatus,
          fafsa_submitted_date: updates.fafsaSubmittedDate,
          css_status: updates.cssStatus,
          css_submitted_date: updates.cssSubmittedDate,
          notes: updates.notes,
          updated_at: new Date().toISOString(),
        })
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('Failed to update profile:', text);
        throw new Error(`Failed to update profile: ${response.status}`);
      }

      const data = await response.json();
      return this.transformProfile(data[0]);
    } catch (err) {
      console.error('Failed to update profile:', err);
      throw err;
    }
  }

  // ============= EFC CALCULATOR =============

  /**
   * Calculate Expected Family Contribution (EFC)
   *
   * Uses simplified Federal Methodology (FM) calculation.
   * Real FAFSA calculation is more complex, but this provides reasonable estimate.
   */
  static calculateEFC(data: {
    parentIncome: number;
    studentIncome: number;
    parentAssets: number;
    studentAssets: number;
    householdSize: number;
    numInCollege: number;
  }): EFCCalculation {
    // Income Protection Allowance based on household size
    const protectionAllowance = this.getIncomeProtectionAllowance(
      data.householdSize,
      data.numInCollege
    );

    const availableIncome = Math.max(0, data.parentIncome - protectionAllowance);

    // Progressive assessment of income (simplified FM)
    let incomeContribution = 0;
    if (availableIncome <= 16200) {
      incomeContribution = availableIncome * 0.22;
    } else if (availableIncome <= 20400) {
      incomeContribution = 3564 + (availableIncome - 16200) * 0.25;
    } else if (availableIncome <= 24600) {
      incomeContribution = 4614 + (availableIncome - 20400) * 0.29;
    } else {
      incomeContribution = 5832 + (availableIncome - 24600) * 0.47;
    }

    // Asset assessment (5.64% of assets above protection allowance)
    const assetProtection = 10000; // Simplified
    const availableAssets = Math.max(0, data.parentAssets - assetProtection);
    const assetContribution = availableAssets * 0.0564;

    // Student contribution (higher assessment rates)
    const studentIncomeProtection = 7040; // Simplified
    const availableStudentIncome = Math.max(0, data.studentIncome - studentIncomeProtection);
    const studentIncomeContribution = availableStudentIncome * 0.50;
    const studentAssetContribution = data.studentAssets * 0.20;

    // Total EFC divided by number in college
    const totalEFC = Math.round(
      (incomeContribution + assetContribution + studentIncomeContribution + studentAssetContribution) /
        data.numInCollege
    );

    return {
      parentIncome: data.parentIncome,
      studentIncome: data.studentIncome,
      parentAssets: data.parentAssets,
      studentAssets: data.studentAssets,
      householdSize: data.householdSize,
      numInCollege: data.numInCollege,
      estimatedEFC: totalEFC,
      methodology: 'federal',
    };
  }

  /**
   * Get income protection allowance based on household size
   */
  private static getIncomeProtectionAllowance(
    householdSize: number,
    numInCollege: number
  ): number {
    // Simplified 2024-2025 income protection allowances
    const baseAllowances: Record<number, number> = {
      2: 19620,
      3: 24420,
      4: 30170,
      5: 35580,
      6: 41610,
    };

    const base = baseAllowances[householdSize] || baseAllowances[6] + (householdSize - 6) * 6000;
    return base;
  }

  // ============= NET PRICE CALCULATOR =============

  /**
   * Estimate net price for a specific school
   *
   * Provides estimate based on EFC, school costs, and student profile.
   * Actual aid will vary - students should complete FAFSA for accurate estimates.
   */
  static estimateNetPrice(
    schoolId: string,
    schoolName: string,
    schoolCost: number,
    efc: number,
    studentProfile: {
      gpa: number;
      satScore?: number;
      actScore?: number;
    }
  ): NetPriceEstimate {
    // Calculate demonstrated need
    const need = Math.max(0, schoolCost - efc);

    // Estimate need-based grants (typically 60-80% of need met)
    let estimatedGrants = 0;
    if (need > 0) {
      const needMetPercentage = 0.70; // Average 70% of need met
      estimatedGrants = Math.round(need * needMetPercentage);
    }

    // Estimate merit scholarships based on academic profile
    let estimatedScholarships = 0;
    const satScore = studentProfile.satScore || 0;
    const actScore = studentProfile.actScore || 0;

    if (studentProfile.gpa >= 3.8 && (satScore >= 1400 || actScore >= 32)) {
      // High merit potential
      estimatedScholarships = Math.round(schoolCost * 0.20); // 20% merit
    } else if (studentProfile.gpa >= 3.5 && (satScore >= 1300 || actScore >= 29)) {
      // Moderate merit potential
      estimatedScholarships = Math.round(schoolCost * 0.10); // 10% merit
    } else if (studentProfile.gpa >= 3.0 && (satScore >= 1200 || actScore >= 26)) {
      // Some merit potential
      estimatedScholarships = Math.round(schoolCost * 0.05); // 5% merit
    }

    // Work-study estimate
    const estimatedWorkStudy = 2500; // Average work-study award

    // Calculate total aid and remaining cost
    const totalAid = estimatedGrants + estimatedScholarships + estimatedWorkStudy;
    const remainingCost = Math.max(0, schoolCost - totalAid);

    // Federal loan limit (first-year dependent student)
    const estimatedLoans = Math.min(remainingCost, 5500);

    // Final net price
    const netPrice = schoolCost - estimatedGrants - estimatedScholarships;

    return {
      schoolId,
      schoolName,
      totalCost: schoolCost,
      estimatedGrants,
      estimatedScholarships,
      estimatedWorkStudy,
      estimatedLoans,
      netPrice,
      assumptions: [
        'Based on average aid packages for similar students',
        'Actual aid depends on complete FAFSA submission',
        'Merit aid varies by school and competitiveness',
        'Net price may be lower with additional scholarships',
        'Complete school net price calculator for accuracy',
      ],
    };
  }

  // ============= AID PACKAGES =============

  /**
   * Get all aid packages for user
   */
  static async getAidPackages(userId: string): Promise<FinancialAidPackage[]> {
    const { data, error } = await supabase
      .from('financial_aid_packages')
      .select('*')
      .eq('user_id', userId)
      .order('package_date', { ascending: false });

    if (error) throw error;
    return data.map(this.transformAidPackage);
  }

  /**
   * Create aid package
   */
  static async createAidPackage(pkg: Partial<FinancialAidPackage>): Promise<FinancialAidPackage> {
    const { data, error } = await supabase
      .from('financial_aid_packages')
      .insert([
        {
          user_id: pkg.userId,
          school_id: pkg.schoolId,
          total_aid: pkg.totalAid,
          grants: pkg.grants,
          scholarships: pkg.scholarships,
          work_study: pkg.workStudy,
          loans: pkg.loans,
          net_price: pkg.netPrice,
          package_date: pkg.packageDate,
          notes: pkg.notes,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return this.transformAidPackage(data);
  }

  /**
   * Update aid package
   */
  static async updateAidPackage(
    id: string,
    updates: Partial<FinancialAidPackage>
  ): Promise<FinancialAidPackage> {
    const { data, error } = await supabase
      .from('financial_aid_packages')
      .update({
        total_aid: updates.totalAid,
        grants: updates.grants,
        scholarships: updates.scholarships,
        work_study: updates.workStudy,
        loans: updates.loans,
        net_price: updates.netPrice,
        accepted: updates.accepted,
        notes: updates.notes,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return this.transformAidPackage(data);
  }

  /**
   * Delete aid package
   */
  static async deleteAidPackage(id: string): Promise<void> {
    const { error } = await supabase.from('financial_aid_packages').delete().eq('id', id);

    if (error) throw error;
  }

  // ============= DOCUMENTS =============

  /**
   * Get all documents for user
   */
  static async getDocuments(userId: string): Promise<FinancialDocument[]> {
    const { data, error } = await supabase
      .from('financial_documents')
      .select('*')
      .eq('user_id', userId)
      .order('upload_date', { ascending: false });

    if (error) throw error;
    return data.map(this.transformDocument);
  }

  /**
   * Upload document (metadata only, file upload handled separately)
   */
  static async uploadDocument(doc: Partial<FinancialDocument>): Promise<FinancialDocument> {
    const { data, error } = await supabase
      .from('financial_documents')
      .insert([
        {
          user_id: doc.userId,
          document_type: doc.documentType,
          document_name: doc.documentName,
          file_url: doc.fileUrl,
          file_size: doc.fileSize,
          status: doc.status || 'pending',
          notes: doc.notes,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return this.transformDocument(data);
  }

  // ============= DEADLINES =============

  /**
   * Get all deadlines for user
   */
  static async getDeadlines(userId: string): Promise<FinancialDeadline[]> {
    const { data, error } = await supabase
      .from('financial_deadlines')
      .select('*')
      .eq('user_id', userId)
      .order('deadline_date', { ascending: true });

    if (error) throw error;
    return data.map(this.transformDeadline);
  }

  /**
   * Create deadline
   */
  static async createDeadline(deadline: Partial<FinancialDeadline>): Promise<FinancialDeadline> {
    const { data, error } = await supabase
      .from('financial_deadlines')
      .insert([
        {
          user_id: deadline.userId,
          school_id: deadline.schoolId,
          deadline_type: deadline.deadlineType,
          deadline_date: deadline.deadlineDate,
          notes: deadline.notes,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return this.transformDeadline(data);
  }

  /**
   * Mark deadline as completed
   */
  static async completeDeadline(id: string): Promise<FinancialDeadline> {
    const { data, error } = await supabase
      .from('financial_deadlines')
      .update({
        completed: true,
        completed_date: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return this.transformDeadline(data);
  }

  // ============= TRANSFORMERS =============

  private static transformProfile(data: any): FinancialProfile {
    return {
      id: data.id,
      userId: data.user_id,
      annualIncome: data.annual_income,
      householdSize: data.household_size,
      numInCollege: data.num_in_college,
      assets: data.assets,
      parentAssets: data.parent_assets,
      calculatedEFC: data.calculated_efc,
      fafsaStatus: data.fafsa_status,
      fafsaSubmittedDate: data.fafsa_submitted_date ? new Date(data.fafsa_submitted_date) : undefined,
      cssStatus: data.css_status,
      cssSubmittedDate: data.css_submitted_date ? new Date(data.css_submitted_date) : undefined,
      notes: data.notes,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }

  private static transformAidPackage(data: any): FinancialAidPackage {
    return {
      id: data.id,
      userId: data.user_id,
      schoolId: data.school_id,
      totalAid: data.total_aid,
      grants: data.grants,
      scholarships: data.scholarships,
      workStudy: data.work_study,
      loans: data.loans,
      netPrice: data.net_price,
      packageDate: new Date(data.package_date),
      accepted: data.accepted,
      notes: data.notes,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }

  private static transformDocument(data: any): FinancialDocument {
    return {
      id: data.id,
      userId: data.user_id,
      documentType: data.document_type,
      documentName: data.document_name,
      fileUrl: data.file_url,
      fileSize: data.file_size,
      uploadDate: new Date(data.upload_date),
      status: data.status,
      notes: data.notes,
      createdAt: new Date(data.created_at),
    };
  }

  private static transformDeadline(data: any): FinancialDeadline {
    return {
      id: data.id,
      userId: data.user_id,
      schoolId: data.school_id,
      deadlineType: data.deadline_type,
      deadlineDate: new Date(data.deadline_date),
      completed: data.completed,
      completedDate: data.completed_date ? new Date(data.completed_date) : undefined,
      notes: data.notes,
      reminderSent: data.reminder_sent,
      createdAt: new Date(data.created_at),
    };
  }
}

export default FinancialAidService;
