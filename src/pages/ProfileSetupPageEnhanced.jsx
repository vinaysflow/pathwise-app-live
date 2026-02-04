import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { updateUserProfile, markProfileComplete } from '../services/profileService';
import { StorageHelper } from '../utils/storage';
import { useProfile } from '../hooks/useProfile';
import GuestModeBanner from '../components/ui/GuestModeBanner';
import ActivitiesInput from '../components/profile/ActivitiesInput';
import AwardsInput from '../components/profile/AwardsInput';
import { MarketConfig } from '../config/market';

/**
 * Enhanced Profile Setup Page
 *
 * Matches alpha feature completeness:
 * - GPA input (like alpha)
 * - SAT/ACT scores (like alpha)
 * - Detailed major selection (business → business admin, etc.)
 */

export default function ProfileSetupPageEnhanced() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load existing profile from localStorage for pre-filling
  const { profile: normalizedProfile } = useProfile();
  const existingProfile = normalizedProfile?._raw || {};
  const normalizedTestType =
    normalizedProfile?.testType === 'none' ? 'neither' : normalizedProfile?.testType || '';

  const [formData, setFormData] = useState({
    full_name: profile?.full_name || normalizedProfile?.fullName || existingProfile?.full_name || '',
    grade: normalizedProfile?.grade || existingProfile?.grade || '',
    graduation_year: normalizedProfile?.graduationYear || existingProfile?.graduation_year || new Date().getFullYear() + 4,
    // Residency / market context (NEW - India pilot)
    residency_country: normalizedProfile?.residencyCountry || existingProfile?.residency_country || 'US', // 'US' | 'India'
    residency_region: existingProfile?.residency_region || normalizedProfile?.residencyRegion || '', // State (India) / region text
    state: normalizedProfile?.homeState || existingProfile?.state || '',
    // Academic (NEW - like alpha)
    gpa: normalizedProfile?.gpa || existingProfile?.gpa || '',
    test_type: existingProfile?.test_type || normalizedTestType, // 'sat', 'act', 'neither'
    sat_score: normalizedProfile?.satScore || existingProfile?.sat_score || '',
    act_score: normalizedProfile?.actScore || existingProfile?.act_score || '',
    sat_test_date: existingProfile?.sat_test_date || '',
    // India test management (NEW)
    toefl_score: existingProfile?.toefl_score || '',
    toefl_test_date: existingProfile?.toefl_test_date || '',
    // Interests
    interests: normalizedProfile?.interests || existingProfile?.interests || [],
    specific_major: existingProfile?.specific_major || '', // NEW: Detailed major
    budget: existingProfile?.budget || normalizedProfile?.budget || '',
    // NEW: Enhanced matching fields
    family_income: existingProfile?.family_income || normalizedProfile?.familyIncome || '', // Income bracket for net pricing
    demographics: existingProfile?.demographics || '', // Race/ethnicity (optional)
    first_generation: existingProfile?.first_generation ?? normalizedProfile?.firstGeneration ?? false, // First-gen student (optional)
    high_school: existingProfile?.high_school || normalizedProfile?.highSchool || '',
  });

  // Extracurricular activities (NEW - Phase 2 requirement)
  const [activities, setActivities] = useState(existingProfile?.extracurriculars || []);

  // Awards & Honors (Holistic admissions)
  const [awards, setAwards] = useState(existingProfile?.awards || []);

  // Grade options
  const gradeOptions = [
    { value: '9th', label: '9th', emoji: '🎒' },
    { value: '10th', label: '10th', emoji: '📚' },
    { value: '11th', label: '11th', emoji: '📖' },
    { value: '12th', label: '12th', emoji: '🎓' },
  ];

  // Test type options (NEW - like alpha)
  const testTypeOptions = [
    { value: 'sat', label: 'SAT only', emoji: '📊' },
    { value: 'act', label: 'ACT only', emoji: '📈' },
    { value: 'both', label: 'Both SAT & ACT', emoji: '📝' },
    { value: 'neither', label: 'Haven\'t taken yet', emoji: '⏳' },
  ];

  // Interest options with detailed majors (NEW - like alpha)
  const interestOptions = [
    {
      value: 'business',
      label: 'Business',
      emoji: '💼',
      majors: [
        'Business Administration',
        'Marketing',
        'Finance',
        'Accounting',
        'Management',
        'Entrepreneurship',
        'International Business',
        'Economics'
      ]
    },
    {
      value: 'tech',
      label: 'Technology',
      emoji: '💻',
      majors: [
        'Computer Science',
        'Software Engineering',
        'Data Science',
        'Information Technology',
        'Cybersecurity',
        'Artificial Intelligence',
        'Web Development',
        'Game Development'
      ]
    },
    {
      value: 'arts',
      label: 'Arts & Design',
      emoji: '🎨',
      majors: [
        'Graphic Design',
        'Fine Arts',
        'Digital Media',
        'Photography',
        'Animation',
        'Film & Video',
        'Interior Design',
        'Fashion Design'
      ]
    },
    {
      value: 'medicine',
      label: 'Pre-Med',
      emoji: '⚕️',
      majors: [
        'Pre-Medicine',
        'Biology',
        'Biochemistry',
        'Neuroscience',
        'Public Health',
        'Nursing',
        'Pharmacy',
        'Health Sciences'
      ]
    },
    {
      value: 'law',
      label: 'Pre-Law',
      emoji: '⚖️',
      majors: [
        'Pre-Law',
        'Political Science',
        'Criminal Justice',
        'International Relations',
        'Legal Studies',
        'Philosophy',
        'Public Policy'
      ]
    },
    {
      value: 'engineering',
      label: 'Engineering',
      emoji: '⚙️',
      majors: [
        'Mechanical Engineering',
        'Electrical Engineering',
        'Civil Engineering',
        'Chemical Engineering',
        'Aerospace Engineering',
        'Biomedical Engineering',
        'Environmental Engineering'
      ]
    },
    {
      value: 'undecided',
      label: 'Undecided',
      emoji: '🤔',
      majors: ['Undecided']
    },
  ];

  // Family Income options (for income-based net pricing)
  const familyIncomeOptions = [
    { value: '0-30000', label: 'Under $30K', emoji: '💵', description: 'Low income' },
    { value: '30001-48000', label: '$30K-$48K', emoji: '💰', description: 'Lower-middle income' },
    { value: '48001-75000', label: '$48K-$75K', emoji: '💸', description: 'Middle income' },
    { value: '75001-110000', label: '$75K-$110K', emoji: '💎', description: 'Upper-middle income' },
    { value: '110001-plus', label: '$110K+', emoji: '💰', description: 'Higher income' },
  ];

  // Budget options
  const budgetOptions = [
    { value: 'low', label: 'Under $20K/year', emoji: '💵', description: 'Need significant aid' },
    { value: 'medium', label: '$20K-$50K/year', emoji: '💰', description: 'Moderate budget' },
    { value: 'high', label: '$50K+/year', emoji: '💎', description: 'Full tuition available' },
  ];

  // Demographics options (optional, for diversity matching)
  const demographicsOptions = [
    { value: '', label: 'Prefer not to say', emoji: '' },
    { value: 'Hispanic', label: 'Hispanic/Latino', emoji: '🌎' },
    { value: 'Black', label: 'Black/African American', emoji: '✊' },
    { value: 'Asian', label: 'Asian', emoji: '🌏' },
    { value: 'White', label: 'White/Caucasian', emoji: '🤝' },
    { value: 'Native American', label: 'Native American', emoji: '🪶' },
    { value: 'Pacific Islander', label: 'Pacific Islander', emoji: '🏝️' },
    { value: 'Two or More', label: 'Two or More Races', emoji: '🌈' },
  ];

  // US States
  const states = [
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
    'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCardSelect = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // Auto-calculate graduation year when grade is selected
    if (field === 'grade') {
      const gradeNum = parseInt(value.replace(/\D/g, ''));
      const yearsUntilGrad = 12 - gradeNum + 1;
      setFormData(prev => ({
        ...prev,
        graduation_year: new Date().getFullYear() + yearsUntilGrad
      }));
    }
  };

  const handleCheckbox = (field) => {
    setFormData(prev => ({ ...prev, [field]: !prev[field] }));
  };

  // Handle multiple interest selection
  const handleInterestToggle = (value) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(value)
        ? prev.interests.filter(i => i !== value)
        : [...prev.interests, value],
      // Clear specific major if category deselected
      specific_major: prev.interests.includes(value) ? '' : prev.specific_major
    }));
  };

  // Get available majors based on selected interests
  const getAvailableMajors = () => {
    if (formData.interests.length === 0) return [];

    const majors = [];
    formData.interests.forEach(interest => {
      const category = interestOptions.find(opt => opt.value === interest);
      if (category) {
        majors.push(...category.majors);
      }
    });
    return majors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const gpaValue = formData.gpa !== '' ? Number(formData.gpa) : null;
    if (gpaValue !== null && (Number.isNaN(gpaValue) || gpaValue < 0 || gpaValue > 4)) {
      setError('GPA must be between 0.0 and 4.0');
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const satValue = formData.sat_score !== '' ? Number(formData.sat_score) : null;
    if (satValue !== null && (Number.isNaN(satValue) || satValue < 400 || satValue > 1600)) {
      setError('SAT score must be between 400 and 1600');
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const actValue = formData.act_score !== '' ? Number(formData.act_score) : null;
    if (actValue !== null && (Number.isNaN(actValue) || actValue < 1 || actValue > 36)) {
      setError('ACT score must be between 1 and 36');
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const toeflValue = formData.toefl_score !== '' ? Number(formData.toefl_score) : null;
    if (toeflValue !== null && (Number.isNaN(toeflValue) || toeflValue < 0 || toeflValue > 120)) {
      setError('TOEFL score must be between 0 and 120');
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Validate required fields
    const residency = formData.residency_country || 'US';
    const needsUSState = residency === 'US';
    const needsIndiaRegion = residency === 'India';

    if (
      !formData.grade ||
      formData.interests.length === 0 ||
      !formData.budget ||
      (needsUSState && !formData.state) ||
      (needsIndiaRegion && !formData.residency_region)
    ) {
      setError(
        needsUSState
          ? 'Please fill in all required fields: Grade, State, Interests, and Budget'
          : 'Please fill in all required fields: Grade, State (India), Interests, and Budget'
      );
      setLoading(false);
      // Scroll to top to show error message
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const profileData = {
      full_name: formData.full_name,
      grade: formData.grade,
      graduation_year: parseInt(formData.graduation_year),
      // Residency
      residency_country: residency,
      residency_region: needsIndiaRegion ? (formData.residency_region || null) : null,
      // Location
      state: needsUSState ? formData.state : null,
      // Academic fields (NEW)
      gpa: formData.gpa ? parseFloat(formData.gpa) : null,
      test_type: formData.test_type || null,
      sat_score: formData.sat_score ? parseInt(formData.sat_score) : null,
      act_score: formData.act_score ? parseInt(formData.act_score) : null,
      sat_test_date: formData.sat_test_date || null,
      // TOEFL (India)
      toefl_score: formData.toefl_score ? parseInt(formData.toefl_score) : null,
      toefl_test_date: formData.toefl_test_date || null,
      // Interests
      interests: formData.interests,
      major: formData.specific_major ? [formData.specific_major] : [],
      budget: formData.budget,
      // Enhanced matching fields (NEW)
      family_income: formData.family_income || null,
      demographics: formData.demographics || null,
      first_generation: formData.first_generation || false,
      high_school: formData.high_school || 'Not specified',
      // Extracurriculars (NEW - Phase 2)
      extracurriculars: activities,
      // Awards & Honors (Holistic admissions)
      awards: awards,
      profile_complete: true,
    };

    try {
      const isGuest = StorageHelper.isGuest(user);
      console.log(`🔍 Guest mode: ${isGuest}`);

      const isUnderclassman =
        profileData.grade === '9th' ||
        profileData.grade === '10th' ||
        profileData.grade === '11th';
      const nextPath =
        MarketConfig.isIndia &&
        profileData.residency_country === 'India' &&
        isUnderclassman
          ? '/explore'
          : '/results';

      if (isGuest) {
        // Guest mode: localStorage only
        const saved = StorageHelper.save('profile', profileData);

        if (!saved) {
          throw new Error('Failed to save profile to localStorage');
        }

        console.log('✅ Guest profile saved to localStorage');
        console.log(`🎯 Navigating to ${nextPath}`);
        navigate(nextPath);

      } else {
        // Authenticated: Supabase + localStorage fallback
        try {
          const { data, error: updateError } = await updateUserProfile(user.id, {
            full_name: profileData.full_name,
            grade: profileData.grade,
            graduation_year: profileData.graduation_year,
            state: profileData.state,
            residency_country: profileData.residency_country,
            residency_region: profileData.residency_region,
            gpa: profileData.gpa,
            test_type: profileData.test_type,
            sat_score: profileData.sat_score,
            act_score: profileData.act_score,
            sat_test_date: profileData.sat_test_date,
            toefl_score: profileData.toefl_score,
            toefl_test_date: profileData.toefl_test_date,
            interests: profileData.interests,
            major: profileData.major,
            budget: profileData.budget,
            family_income: profileData.family_income,
            demographics: profileData.demographics,
            first_generation: profileData.first_generation,
            high_school: profileData.high_school,
          });

          if (updateError) {
            console.error('❌ Database update error:', updateError);
            throw updateError;
          }

          console.log('✅ Profile updated in database');

          // Mark profile as complete
          const { error: completeError } = await markProfileComplete(user.id);
          if (completeError) {
            console.warn('⚠️ Failed to mark profile complete:', completeError);
          }

          console.log('✅ Profile marked as complete in database');

          // Save to localStorage as well
          StorageHelper.save('profile', profileData);

          console.log(`🎯 Navigating to ${nextPath}`);
          navigate(nextPath);

        } catch (dbError) {
          console.warn('⚠️ Database save failed, falling back to localStorage', dbError);

          const saved = StorageHelper.save('profile', profileData);

          if (!saved) {
            throw new Error('Failed to save profile (database and localStorage both failed)');
          }

          console.log('✅ Profile saved to localStorage (fallback)');
          console.log(`🎯 Navigating to ${nextPath}`);
          navigate(nextPath);
        }
      }

    } catch (err) {
      console.error('❌ Profile submission failed:', err);
      setError(err.message || 'Failed to complete profile');
      setLoading(false);
    }
  };

  const availableMajors = getAvailableMajors();

  const handleStartFresh = () => {
    if (window.confirm('Are you sure you want to start fresh? This will clear all your saved data.')) {
      StorageHelper.clear();
      window.location.href = '/';
    }
  };

  return (
    <>
      <GuestModeBanner />

      <div className="gradient-bg min-h-screen flex items-center justify-center p-4 md:p-6">
        <div className="glass rounded-2xl p-6 md:p-8 max-w-4xl w-full">
          {/* Header */}
          <div className="text-center mb-6 md:mb-8">
            <div className="text-5xl md:text-6xl mb-3">🎓</div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
              Complete Your Profile
            </h1>
            <p className="text-white/70 text-sm md:text-base">
              Tell us about yourself to find your perfect college matches
            </p>
            {/* Start Fresh Button */}
            <button
              type="button"
              onClick={handleStartFresh}
              className="mt-4 px-4 py-2 text-xs text-white/60 hover:text-white/90 hover:bg-white/10 rounded-lg transition-all"
            >
              🔄 Start Fresh
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8">
            {error && (
              <div className="bg-red-500/20 border border-red-500 rounded-xl p-4 text-white text-sm" data-testid="form-error">
                {error}
              </div>
            )}

            {/* 1. Full Name */}
            <div>
              <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                👤 What's your name?
              </label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 md:py-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-base md:text-lg"
                placeholder="Your full name"
              />
            </div>

            {/* 2. Grade */}
            <div>
              <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                📚 What grade are you in?
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {gradeOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleCardSelect('grade', option.value)}
                    className={`
                      relative p-4 md:p-6 rounded-xl transition-all duration-200
                      ${formData.grade === option.value
                        ? 'bg-gradient-to-br from-blue-500/30 to-purple-500/30 border-2 border-blue-400 shadow-lg scale-105'
                        : 'bg-white/10 border-2 border-white/20 hover:bg-white/15 hover:border-white/30'
                      }
                    `}
                  >
                    <div className="text-3xl md:text-4xl mb-2">{option.emoji}</div>
                    <div className="text-white font-medium text-sm md:text-base">{option.label}</div>
                    {formData.grade === option.value && (
                      <div className="absolute top-2 right-2 text-xl">✓</div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Academic Info (NEW - Like Alpha) */}
            <div className="bg-white/5 rounded-xl p-4 md:p-6 border border-white/10">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <span className="text-2xl">📊</span>
                Academic Information (Optional but recommended)
              </h3>

              {/* Residency selector (NEW - India pilot) */}
              <div className="mb-6">
                <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                  🌍 Where do you currently attend school?
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleCardSelect('residency_country', 'US')}
                    className={`
                      relative p-4 md:p-5 rounded-xl transition-all duration-200 text-left
                      ${formData.residency_country === 'US'
                        ? 'bg-gradient-to-br from-blue-500/30 to-purple-500/30 border-2 border-blue-400 shadow-lg'
                        : 'bg-white/10 border-2 border-white/20 hover:bg-white/15 hover:border-white/30'
                      }
                    `}
                  >
                    <div className="text-2xl md:text-3xl mb-2">🇺🇸</div>
                    <div className="text-white font-medium text-sm md:text-base">United States</div>
                    <div className="text-white/60 text-xs mt-1">US resident student flow</div>
                    {formData.residency_country === 'US' && (
                      <div className="absolute top-2 right-2 text-xl">✓</div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCardSelect('residency_country', 'India')}
                    className={`
                      relative p-4 md:p-5 rounded-xl transition-all duration-200 text-left
                      ${formData.residency_country === 'India'
                        ? 'bg-gradient-to-br from-blue-500/30 to-purple-500/30 border-2 border-blue-400 shadow-lg'
                        : 'bg-white/10 border-2 border-white/20 hover:bg-white/15 hover:border-white/30'
                      }
                    `}
                  >
                    <div className="text-2xl md:text-3xl mb-2">🇮🇳</div>
                    <div className="text-white font-medium text-sm md:text-base">India</div>
                    <div className="text-white/60 text-xs mt-1">SAT + TOEFL timeline support</div>
                    {formData.residency_country === 'India' && (
                      <div className="absolute top-2 right-2 text-xl">✓</div>
                    )}
                  </button>
                </div>

                {/* India state/region (required when India) */}
                {formData.residency_country === 'India' && (
                  <div className="mt-4">
                    <label className="block text-white/90 mb-2 text-sm">
                      📍 State (India)
                    </label>
                    <input
                      type="text"
                      name="residency_region"
                      value={formData.residency_region}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Rajasthan"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* GPA */}
                <div>
                  <label className="block text-white/90 mb-2 text-sm">
                    GPA (0.0 - 4.0)
                  </label>
                  <input
                    type="number"
                    name="gpa"
                    value={formData.gpa}
                    onChange={handleChange}
                    min="0"
                    max="4.0"
                    step="0.1"
                    data-testid="gpa-input"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="3.5"
                  />
                </div>

                {/* Test Type */}
                <div>
                  <label className="block text-white/90 mb-2 text-sm">
                    Standardized Test
                  </label>
                  <select
                    name="test_type"
                    value={formData.test_type}
                    onChange={handleChange}
                    data-testid="test-type-select"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select test type</option>
                    {testTypeOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.emoji} {opt.label}</option>
                    ))}
                  </select>
                </div>

                {/* SAT Score (conditional) */}
                {(formData.test_type === 'sat' || formData.test_type === 'both') && (
                  <div>
                    <label className="block text-white/90 mb-2 text-sm">
                      SAT Score (400-1600)
                    </label>
                    <input
                      type="number"
                      name="sat_score"
                      value={formData.sat_score}
                      onChange={handleChange}
                      min="400"
                      max="1600"
                      data-testid="sat-input"
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="1200"
                    />
                  </div>
                )}

                {/* SAT Test Date (India - optional but used for timeline) */}
                {formData.residency_country === 'India' &&
                  (formData.test_type === 'sat' || formData.test_type === 'both') && (
                    <div>
                      <label className="block text-white/90 mb-2 text-sm">
                        SAT Test Date <span className="text-white/60">(Optional)</span>
                      </label>
                      <input
                        type="date"
                        name="sat_test_date"
                        value={formData.sat_test_date}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}

                {/* ACT Score (conditional) */}
                {(formData.test_type === 'act' || formData.test_type === 'both') && (
                  <div>
                    <label className="block text-white/90 mb-2 text-sm">
                      ACT Score (1-36)
                    </label>
                    <input
                      type="number"
                      name="act_score"
                      value={formData.act_score}
                      onChange={handleChange}
                      min="1"
                      max="36"
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="24"
                    />
                  </div>
                )}

                {/* TOEFL (India only) */}
                {formData.residency_country === 'India' && (
                  <>
                    <div>
                      <label className="block text-white/90 mb-2 text-sm">
                        TOEFL Score (0-120) <span className="text-white/60">(Recommended)</span>
                      </label>
                      <input
                        type="number"
                        name="toefl_score"
                        value={formData.toefl_score}
                        onChange={handleChange}
                        min="0"
                        max="120"
                        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="105"
                      />
                    </div>
                    <div>
                      <label className="block text-white/90 mb-2 text-sm">
                        TOEFL Test Date <span className="text-white/60">(Optional)</span>
                      </label>
                      <input
                        type="date"
                        name="toefl_test_date"
                        value={formData.toefl_test_date}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* 4. State */}
            {formData.residency_country === 'US' && (
              <div>
                <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                  📍 What state do you live in?
                </label>
                <select
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 md:py-4 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-base md:text-lg"
                >
                  <option value="">Select your state</option>
                  {states.map(state => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>
            )}

            {/* 5. Interests - Multi-select */}
            <div>
              <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                💡 What are you interested in studying? <span className="text-white/60">(Select all that apply)</span>
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {interestOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleInterestToggle(option.value)}
                    className={`
                      relative p-4 rounded-xl transition-all duration-200 text-left
                      ${formData.interests.includes(option.value)
                        ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400 shadow-lg'
                        : 'bg-white/10 border-2 border-white/20 hover:bg-white/15 hover:border-white/30'
                      }
                    `}
                  >
                    <div className="text-2xl md:text-3xl mb-1">{option.emoji}</div>
                    <div className="text-white font-medium text-xs md:text-sm">{option.label}</div>
                    {formData.interests.includes(option.value) && (
                      <div className="absolute top-2 right-2 text-lg">✓</div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* 6. Specific Major (NEW - Like Alpha) */}
            {availableMajors.length > 0 && (
              <div>
                <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                  🎯 Which specific major interests you most? <span className="text-white/60">(Optional)</span>
                </label>
                <select
                  name="specific_major"
                  value={formData.specific_major}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-base"
                >
                  <option value="">Select a specific major</option>
                  {availableMajors.map(major => (
                    <option key={major} value={major}>{major}</option>
                  ))}
                </select>
              </div>
            )}

            {/* 7. Budget */}
            <div>
              <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                💰 What's your annual college budget?
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {budgetOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleCardSelect('budget', option.value)}
                    className={`
                      relative p-4 md:p-5 rounded-xl transition-all duration-200 text-left
                      ${formData.budget === option.value
                        ? 'bg-gradient-to-br from-green-500/30 to-emerald-500/30 border-2 border-green-400 shadow-lg scale-105'
                        : 'bg-white/10 border-2 border-white/20 hover:bg-white/15 hover:border-white/30'
                      }
                    `}
                  >
                    <div className="text-2xl md:text-3xl mb-2">{option.emoji}</div>
                    <div className="text-white font-medium text-sm md:text-base mb-1">{option.label}</div>
                    <div className="text-white/60 text-xs">{option.description}</div>
                    {formData.budget === option.value && (
                      <div className="absolute top-2 right-2 text-xl">✓</div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Enhanced Matching Section */}
            <div className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 rounded-xl p-4 md:p-6 border border-purple-500/20">
              <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                <span className="text-2xl">✨</span>
                Enhanced Matching (Optional but Recommended)
              </h3>
              <p className="text-white/60 text-sm mb-4">
                Help us find schools that match your financial needs and community preferences
              </p>

              <div className="space-y-4">
                {/* 7a. Family Income */}
                <div>
                  <label className="block text-white/90 mb-2 text-sm">
                    💵 Family Income Range <span className="text-white/60">(for financial aid estimates)</span>
                  </label>
                  <select
                    name="family_income"
                    value={formData.family_income}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-base"
                  >
                    <option value="">Select income range</option>
                    {familyIncomeOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.emoji} {option.label} - {option.description}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 7b. Demographics */}
                <div>
                  <label className="block text-white/90 mb-2 text-sm">
                    🌍 Race/Ethnicity <span className="text-white/60">(optional - helps find diverse campuses)</span>
                  </label>
                  <select
                    name="demographics"
                    value={formData.demographics}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-base"
                  >
                    {demographicsOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.emoji} {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 7c. First Generation */}
                <div>
                  <label className="flex items-center gap-3 cursor-pointer bg-white/5 hover:bg-white/10 p-4 rounded-xl transition-all border border-white/10">
                    <input
                      type="checkbox"
                      checked={formData.first_generation}
                      onChange={() => handleCheckbox('first_generation')}
                      className="w-5 h-5 rounded bg-white/10 border-white/20 text-purple-500 focus:ring-2 focus:ring-purple-500"
                    />
                    <div>
                      <div className="text-white font-medium flex items-center gap-2">
                        <span className="text-xl">🎓</span>
                        First-generation college student
                      </div>
                      <div className="text-white/60 text-sm mt-1">
                        Neither parent has a 4-year college degree
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* 8. High School (Optional) */}
            <div>
              <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                🏫 High School <span className="text-white/60">(Optional)</span>
              </label>
              <input
                type="text"
                name="high_school"
                value={formData.high_school}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                placeholder="Lincoln High School"
              />
            </div>

            {/* 9. Extracurricular Activities (NEW - with Gamification) */}
            <div>
              <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                🎯 Extracurricular Activities <span className="text-white/60">(Optional but Recommended)</span>
              </label>
              <ActivitiesInput
                activities={activities}
                onChange={setActivities}
              />
            </div>

            {/* 10. Awards & Honors (Holistic Admissions) */}
            <div>
              <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                🏆 Awards & Honors <span className="text-white/60">(Optional but Recommended)</span>
              </label>
              <p className="text-white/60 text-sm mb-3">
                Academic awards, competition wins, and recognition showcase your achievements
              </p>
              <AwardsInput
                awards={awards}
                onChange={setAwards}
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              data-testid="profile-enhance-submit"
              className={`
                w-full py-4 md:py-5 rounded-xl font-semibold text-lg md:text-xl transition-all duration-200
                ${loading
                  ? 'bg-white/20 cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 shadow-lg hover:shadow-xl transform hover:scale-105'
                }
                text-white
              `}
            >
              {loading ? '⏳ Saving...' : '🎯 Find My Perfect Colleges'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
