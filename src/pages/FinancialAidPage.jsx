import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { FinancialAidService } from '../services/financial/FinancialAidService';
import { ApplicationsService } from '../services/applications/ApplicationsService';
import { useEmailGate } from '../hooks/useEmailGate';
import EmailGateModal from '../components/auth/EmailGateModal';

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
    if (user?.id) {
      loadExistingData();
    }
  }, [user?.id]);

  const loadExistingData = async () => {
    try {
      // Load existing financial profile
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

      // Load user's applications
      const apps = await ApplicationsService.getAll(user.id);
      setApplications(apps);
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
    if (!user?.id || !efcResult) return;

    setSaving(true);
    try {
      const profileData = {
        userId: user.id,
        annualIncome: parseFloat(formData.parentIncome) || 0,
        householdSize: parseInt(formData.householdSize) || 4,
        numInCollege: parseInt(formData.numInCollege) || 1,
        assets: parseFloat(formData.studentAssets) || 0,
        parentAssets: parseFloat(formData.parentAssets) || 0,
        calculatedEFC: efcResult.estimatedEFC,
      };

      if (existingProfile) {
        await FinancialAidService.updateProfile(existingProfile.id, profileData);
        alert('✓ Profile updated successfully!');
      } else {
        const created = await FinancialAidService.createProfile(profileData);
        setExistingProfile(created);
        alert('✓ Profile saved successfully!');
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
              // Mock tuition data - in real app, would come from schools database
              const estimatedTuition = 50000; // Default estimate
              const financialNeed = Math.max(0, estimatedTuition - efcResult.estimatedEFC);
              const estimatedGrants = financialNeed * 0.7; // Assume 70% need met
              const estimatedNetCost = estimatedTuition - estimatedGrants;

              return (
                <div key={app.id} className="bg-white/5 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-white mb-3">
                    {app.school_name || 'Unknown School'}
                  </h3>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-white/60">Total Cost</p>
                      <p className="text-white font-medium">{formatCurrency(estimatedTuition)}</p>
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
                      <p className="text-white/60">Est. Grants/Aid</p>
                      <p className="text-green-300 font-medium">-{formatCurrency(estimatedGrants)}</p>
                    </div>
                    <div className="col-span-2 pt-2 border-t border-white/10">
                      <p className="text-white/80 font-semibold">Estimated Net Cost</p>
                      <p className="text-2xl font-bold text-white">{formatCurrency(estimatedNetCost)}</p>
                    </div>
                  </div>

                  <p className="text-white/50 text-xs mt-3">
                    * Actual costs and aid will vary. Complete FAFSA and use school's net price calculator for accuracy.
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
