import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { FinancialAidService } from '../services/financial/FinancialAidService';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { useEmailGate } from '../hooks/useEmailGate';
import EmailGateModal from '../components/auth/EmailGateModal';
import { StorageHelper } from '../utils/storage';

/**
 * Financial Aid Page - EFC calculator and net price estimator
 *
 * Calculates Expected Family Contribution (EFC) using simplified Federal Methodology
 * and estimates net costs for each school in the user's applications.
 */

const FinancialAidPage = () => {
  const { user } = useAuth();

  // Form state
  const [formData, setFormData] = useState({
    parentIncome: '',
    studentIncome: '',
    parentAssets: '',
    studentAssets: '',
    householdSize: 4,
    numInCollege: 1,
  });

  // Results state
  const [efcResult, setEfcResult] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingProfile, setExistingProfile] = useState(null);

  // ✨ Email gate for EFC Calculator (High-impact Gate #2)
  const efcGate = useEmailGate();

  // Load existing profile and applications
  useEffect(() => {
    if (user) {
      loadExistingData();
    }
  }, [user]);

  const loadExistingData = async () => {
    try {
      // Check if guest mode OR if user has email captured but no valid session
      const isGuest = StorageHelper.isGuest(user);
      const hasValidSession = user?.id && user?.email && !user?.email.includes('guest');

      console.log('💰 FinancialAidPage: Load mode check:', {
        isGuest,
        hasValidSession,
        userId: user?.id,
        userEmail: user?.email
      });

      // Load user profile to get home state (for in-state tuition calculation)
      let userProfile = null;
      if (isGuest || !hasValidSession) {
        userProfile = StorageHelper.load('profile');
      } else if (user?.id) {
        // For authenticated users, load from database (would need ProfileService)
        // For now, check localStorage as fallback
        userProfile = StorageHelper.load('profile');
      }

      const userHomeState = userProfile?.homeState || null;
      console.log(`🏠 User home state: ${userHomeState || 'Not set'}`);

      // Load existing financial profile (only for authenticated users)
      if (hasValidSession && user?.id) {
        const profile = await FinancialAidService.getProfile(user.id);
        if (profile) {
          setExistingProfile(profile);
          // Pre-fill form with existing data
          setFormData({
            parentIncome: profile.annualIncome?.toString() || '',
            studentIncome: '0',
            parentAssets: profile.parentAssets?.toString() || '',
            studentAssets: profile.assets?.toString() || '',
            householdSize: profile.householdSize || 4,
            numInCollege: profile.numInCollege || 1,
          });
          // Pre-calculate if we have data
          if (profile.calculatedEFC) {
            setEfcResult({
              estimatedEFC: profile.calculatedEFC,
              methodology: 'federal'
            });
          }
        }
      }

      // Load user's applications WITH school cost data
      let apps = [];

      if (isGuest || !hasValidSession) {
        // GUEST MODE or PENDING VERIFICATION: Load from localStorage
        console.log('💾 Guest/pending mode - loading from localStorage');
        apps = StorageHelper.load('applications') || [];
        console.log(`✅ Found ${apps.length} applications in localStorage`);
      } else {
        // AUTHENTICATED MODE: Load from database
        console.log('🔐 Authenticated mode - loading from database');
        apps = await ApplicationsService.getAll(user.id);
        console.log(`✅ Found ${apps.length} applications in database`);
      }

      // Fetch school details for each application (including cost data + state)
      const appsWithSchoolData = await Promise.all(
        apps.map(async (app) => {
          try {
            // Fetch school data from database (including state for residency check)
            const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
            const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

            const schoolResponse = await fetch(
              `${SUPABASE_URL}/rest/v1/schools?id=eq.${app.school_id}&select=id,name,state,total_cost_of_attendance,average_net_price_by_income,in_state_tuition,out_of_state_tuition`,
              {
                headers: {
                  'apikey': SUPABASE_KEY,
                  'Authorization': `Bearer ${SUPABASE_KEY}`,
                }
              }
            );

            if (schoolResponse.ok) {
              const schoolData = await schoolResponse.json();
              if (schoolData.length > 0) {
                const school = schoolData[0];

                // Determine if user is in-state for this school
                const isInState = userHomeState && school.state &&
                                  userHomeState.toUpperCase() === school.state.toUpperCase();

                return {
                  ...app,
                  school: school,
                  isInState: isInState // Add residency flag
                };
              }
            }
          } catch (err) {
            console.error(`Failed to fetch school data for ${app.school_name}:`, err);
          }

          // Return original app if school fetch fails
          return app;
        })
      );

      setApplications(appsWithSchoolData);
      console.log('✅ Loaded applications with school cost data:', appsWithSchoolData);

    } catch (err) {
      console.error('Failed to load data:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCalculate = async () => {
    setLoading(true);
    try {
      const calculationData = {
        parentIncome: parseFloat(formData.parentIncome) || 0,
        studentIncome: parseFloat(formData.studentIncome) || 0,
        parentAssets: parseFloat(formData.parentAssets) || 0,
        studentAssets: parseFloat(formData.studentAssets) || 0,
        householdSize: parseInt(formData.householdSize) || 4,
        numInCollege: parseInt(formData.numInCollege) || 1,
      };

      const result = FinancialAidService.calculateEFC(calculationData);
      setEfcResult(result);
    } catch (err) {
      console.error('Calculation failed:', err);
      alert('Failed to calculate EFC. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  // ✨ Gated handler for EFC calculation
  const handleGatedCalculate = () => {
    efcGate.gateAction(
      () => handleCalculate(),
      {
        feature: 'Calculate EFC',
        metadata: {
          parent_income: formData.parentIncome,
          household_size: formData.householdSize,
          num_in_college: formData.numInCollege
        }
      }
    );
  };

  const handleSaveProfile = async () => {
    if (!efcResult) return;

    // ✅ FIX: Detect guest mode
    const isGuest = StorageHelper.isGuest(user);
    const hasValidSession = user?.id && user?.email && !user?.email.includes('guest');

    setSaving(true);
    try {
      const profileData = {
        userId: user?.id,
        annualIncome: parseFloat(formData.parentIncome) || 0,
        householdSize: parseInt(formData.householdSize) || 4,
        numInCollege: parseInt(formData.numInCollege) || 1,
        assets: parseFloat(formData.studentAssets) || 0,
        parentAssets: parseFloat(formData.parentAssets) || 0,
        calculatedEFC: efcResult.estimatedEFC,
      };

      if (isGuest || !hasValidSession) {
        // ✅ FIX: Guest mode - save to localStorage
        console.log('💾 Guest mode - saving financial data to localStorage');
        const saved = StorageHelper.save('financial-aid', profileData);

        if (!saved) {
          throw new Error('Failed to save financial data to localStorage');
        }

        console.log('✅ Financial data saved to localStorage');
        alert('✓ Financial data saved locally!');
      } else {
        // Authenticated user - save to database
        if (existingProfile) {
          await FinancialAidService.updateProfile(existingProfile.id, profileData);
          alert('✓ Profile updated successfully!');
        } else {
          const created = await FinancialAidService.createProfile(profileData);
          setExistingProfile(created);
          alert('✓ Profile saved successfully!');
        }
      }
    } catch (err) {
      console.error('Failed to save profile:', err);
      alert('Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Financial Aid Calculator</h1>
        <p className="text-white/70">Calculate your Expected Family Contribution (EFC)</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calculator Form */}
        <div className="lg:col-span-2">
          <div className="glass rounded-xl p-6">
            <h2 className="text-xl font-bold text-white mb-6">EFC Calculator</h2>

            <div className="space-y-6">
              {/* Parent Income */}
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Annual Family Income
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50">$</span>
                  <input
                    type="number"
                    name="parentIncome"
                    value={formData.parentIncome}
                    onChange={handleInputChange}
                    placeholder="75000"
                    className="w-full pl-8 pr-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <p className="text-white/50 text-xs mt-1">Total gross income from all sources</p>
              </div>

              {/* Parent Assets */}
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Family Assets (excluding retirement)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50">$</span>
                  <input
                    type="number"
                    name="parentAssets"
                    value={formData.parentAssets}
                    onChange={handleInputChange}
                    placeholder="25000"
                    className="w-full pl-8 pr-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <p className="text-white/50 text-xs mt-1">Savings, investments, real estate (not primary home)</p>
              </div>

              {/* Student Income */}
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Student Income (if any)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50">$</span>
                  <input
                    type="number"
                    name="studentIncome"
                    value={formData.studentIncome}
                    onChange={handleInputChange}
                    placeholder="0"
                    className="w-full pl-8 pr-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <p className="text-white/50 text-xs mt-1">Student's earnings from work</p>
              </div>

              {/* Student Assets */}
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Student Assets
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50">$</span>
                  <input
                    type="number"
                    name="studentAssets"
                    value={formData.studentAssets}
                    onChange={handleInputChange}
                    placeholder="0"
                    className="w-full pl-8 pr-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <p className="text-white/50 text-xs mt-1">Student's savings and investments</p>
              </div>

              {/* Household Size */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Household Size
                  </label>
                  <input
                    type="number"
                    name="householdSize"
                    value={formData.householdSize}
                    onChange={handleInputChange}
                    min="1"
                    max="10"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-white/50 text-xs mt-1">Number of family members</p>
                </div>

                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Number in College
                  </label>
                  <input
                    type="number"
                    name="numInCollege"
                    value={formData.numInCollege}
                    onChange={handleInputChange}
                    min="1"
                    max="5"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-white/50 text-xs mt-1">Attending at same time</p>
                </div>
              </div>

              {/* Calculate Button */}
              <button
                onClick={handleGatedCalculate}
                disabled={loading || !formData.parentIncome}
                className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Calculating...' : 'Calculate EFC'}
              </button>

              {/* Disclaimer */}
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                <p className="text-yellow-200 text-xs">
                  <strong>Note:</strong> This is a simplified estimate. Actual EFC calculated by FAFSA may vary.
                  This calculator uses Federal Methodology and provides a reasonable approximation for planning purposes.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Results Sidebar */}
        <div className="lg:col-span-1">
          <div className="glass rounded-xl p-6 sticky top-6">
            <h2 className="text-lg font-bold text-white mb-4">Your EFC</h2>

            {efcResult ? (
              <>
                <div className="bg-white/10 rounded-lg p-6 mb-4 text-center">
                  <div className="text-4xl font-bold text-white mb-2">
                    {formatCurrency(efcResult.estimatedEFC)}
                  </div>
                  <p className="text-white/70 text-sm">Expected Family Contribution</p>
                </div>

                {/* Save Profile Button */}
                <button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="w-full mb-4 py-2 bg-green-500 hover:bg-green-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : existingProfile ? 'Update Profile' : 'Save Profile'}
                </button>

                {/* What this means */}
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-white/80 font-medium">What does this mean?</p>
                    <p className="text-white/60 text-xs mt-1">
                      This is the amount FAFSA estimates your family can contribute toward college costs each year.
                    </p>
                  </div>

                  <div>
                    <p className="text-white/80 font-medium">Financial Need</p>
                    <p className="text-white/60 text-xs mt-1">
                      Your financial need at each school = Total Cost - EFC. Schools will try to meet this need with grants, loans, and work-study.
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🧮</div>
                <p className="text-white/70 text-sm">
                  Enter your financial information and click "Calculate EFC" to see your estimated family contribution.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Per-School Estimates */}
      {efcResult && applications.length > 0 && (
        <div className="glass rounded-xl p-6 mt-6">
          <h2 className="text-xl font-bold text-white mb-6">Estimated Costs by School</h2>
          <p className="text-white/70 text-sm mb-6">
            Based on your EFC of {formatCurrency(efcResult.estimatedEFC)}
          </p>

          <div className="space-y-4">
            {applications.map((app) => {
              // Use REAL school cost data from database
              const schoolData = app.school;
              const isInState = app.isInState;

              // Determine tuition based on residency
              let tuition = null;
              let tuitionLabel = 'Tuition & Fees';

              if (isInState && schoolData?.in_state_tuition) {
                tuition = schoolData.in_state_tuition;
                tuitionLabel = 'In-State Tuition';
              } else if (!isInState && schoolData?.out_of_state_tuition) {
                tuition = schoolData.out_of_state_tuition;
                tuitionLabel = 'Out-of-State Tuition';
              }

              // Use total_cost_of_attendance if specific tuition not available
              const totalCost = tuition || schoolData?.total_cost_of_attendance || 50000; // Fallback to $50k if data missing

              // Get net price by income bracket (if available)
              let averageNetPrice = null;
              if (schoolData?.average_net_price_by_income && formData.parentIncome) {
                const income = parseInt(formData.parentIncome);
                const netPriceData = schoolData.average_net_price_by_income;

                // Determine income bracket
                if (income < 30000 && netPriceData['0-30000']) {
                  averageNetPrice = netPriceData['0-30000'];
                } else if (income < 48000 && netPriceData['30001-48000']) {
                  averageNetPrice = netPriceData['30001-48000'];
                } else if (income < 75000 && netPriceData['48001-75000']) {
                  averageNetPrice = netPriceData['48001-75000'];
                } else if (income < 110000 && netPriceData['75001-110000']) {
                  averageNetPrice = netPriceData['75001-110000'];
                } else if (netPriceData['110001+']) {
                  averageNetPrice = netPriceData['110001+'];
                }
              }

              // Calculate financial aid breakdown
              const financialNeed = Math.max(0, totalCost - efcResult.estimatedEFC);

              // If we have real net price data, use it to estimate grants
              let estimatedGrants;
              let estimatedNetCost;

              if (averageNetPrice) {
                // Use real data: average net price tells us what students actually pay
                estimatedNetCost = averageNetPrice;
                estimatedGrants = totalCost - averageNetPrice; // Total aid/grants = sticker - net
              } else {
                // Fallback: assume 60% of need is met with grants
                estimatedGrants = financialNeed * 0.6;
                estimatedNetCost = totalCost - estimatedGrants;
              }

              return (
                <div key={app.id} className="bg-white/5 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        {app.school_name || 'Unknown School'}
                      </h3>
                      {schoolData?.state && (
                        <p className="text-xs text-white/50 mt-1">
                          {schoolData.state}
                          {isInState !== undefined && (
                            <span className={`ml-2 px-2 py-0.5 rounded ${isInState ? 'bg-blue-500/20 text-blue-300' : 'bg-orange-500/20 text-orange-300'}`}>
                              {isInState ? 'In-State' : 'Out-of-State'}
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                    {averageNetPrice && (
                      <span className="text-xs bg-green-500/20 text-green-300 px-2 py-1 rounded">
                        Real Data
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-white/60">{tuitionLabel}</p>
                      <p className="text-white font-medium">{formatCurrency(totalCost)}</p>
                    </div>
                    <div>
                      <p className="text-white/60">Your EFC</p>
                      <p className="text-white font-medium">-{formatCurrency(efcResult.estimatedEFC)}</p>
                    </div>
                    <div>
                      <p className="text-white/60">Financial Need</p>
                      <p className="text-blue-300 font-medium">{formatCurrency(financialNeed)}</p>
                    </div>
                    <div>
                      <p className="text-white/60">Est. Grants/Scholarships</p>
                      <p className="text-green-300 font-medium">-{formatCurrency(estimatedGrants)}</p>
                    </div>
                    <div className="col-span-2 pt-2 border-t border-white/10">
                      <p className="text-white/80 font-semibold">Your Estimated Net Cost</p>
                      <p className="text-2xl font-bold text-white">{formatCurrency(estimatedNetCost)}</p>
                    </div>
                  </div>

                  <p className="text-white/50 text-xs mt-3">
                    {averageNetPrice
                      ? '✓ Based on real student data for your income bracket'
                      : '* Estimated based on typical aid packages. Complete FAFSA for accurate figures.'}
                  </p>
                </div>
              );
            })}
          </div>

          {applications.length === 0 && (
            <div className="text-center py-8">
              <p className="text-white/60 mb-4">No applications yet</p>
              <button
                onClick={() => window.location.href = '/schools'}
                className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white transition-colors"
              >
                Browse Schools
              </button>
            </div>
          )}
        </div>
      )}

      {/* Email Gate Modal - EFC Calculator */}
      {efcGate.showEmailGate && (
        <EmailGateModal {...efcGate.emailGateProps} />
      )}
    </div>
  );
};

export default FinancialAidPage;
