import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { updateUserProfile, markProfileComplete } from '../services/profileService';
import { StorageHelper } from '../utils/storage';
import GuestModeBanner from '../components/ui/GuestModeBanner';

/**
 * Profile Setup Page (Single-Screen Quick Profile)
 *
 * Gen Alpha-optimized onboarding:
 * - 5 essential fields on ONE screen (not multi-step)
 * - Card-based selections (visual, not dropdowns)
 * - Mobile-first with 48px touch targets
 * - Glass morphism + emoji styling
 * - 60 seconds to completion
 */

const ProfileSetupPage = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    full_name: profile?.full_name || '',
    grade: '',
    graduation_year: new Date().getFullYear() + 4,
    state: '',
    interests: [],
    budget: '',
    high_school: '',
  });

  // Grade options with emojis
  const gradeOptions = [
    { value: '9th', label: '9th', emoji: '🎒' },
    { value: '10th', label: '10th', emoji: '📚' },
    { value: '11th', label: '11th', emoji: '📖' },
    { value: '12th', label: '12th', emoji: '🎓' },
  ];

  // Interest options with emojis
  const interestOptions = [
    { value: 'arts', label: 'Arts & Design', emoji: '🎨' },
    { value: 'tech', label: 'Technology', emoji: '💻' },
    { value: 'business', label: 'Business', emoji: '💼' },
    { value: 'law', label: 'Pre-Law', emoji: '⚖️' },
    { value: 'medicine', label: 'Pre-Med', emoji: '⚕️' },
    { value: 'undecided', label: 'Undecided', emoji: '🤔' },
  ];

  // Budget options with emojis
  const budgetOptions = [
    { value: 'low', label: 'Under $20K/year', emoji: '💵', description: 'Need significant aid' },
    { value: 'medium', label: '$20K-$50K/year', emoji: '💰', description: 'Moderate budget' },
    { value: 'high', label: '$50K+/year', emoji: '💎', description: 'Full tuition available' },
  ];

  // US States (abbreviated list for now)
  const states = [
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
    'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle card selection for grade/budget
  const handleCardSelect = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Auto-calculate graduation year from grade
    if (field === 'grade') {
      const gradeNum = parseInt(value.replace(/\D/g, ''));
      const yearsUntilGrad = 12 - gradeNum + 1;
      setFormData(prev => ({
        ...prev,
        graduation_year: new Date().getFullYear() + yearsUntilGrad
      }));
    }
  };

  // Handle multiple interest selection
  const handleInterestToggle = (value) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(value)
        ? prev.interests.filter(i => i !== value)
        : [...prev.interests, value]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    console.log('🚀 Profile submit started');
    console.log('👤 User:', user);
    console.log('📊 Form data:', formData);

    // Prepare profile data
    const profileData = {
      full_name: formData.full_name,
      grade: formData.grade,
      graduation_year: parseInt(formData.graduation_year),
      state: formData.state,
      interests: formData.interests,
      budget: formData.budget,
      high_school: formData.high_school || 'Not specified',
      profile_complete: true,
    };

    try {
      // Check if user is in guest mode
      const isGuest = StorageHelper.isGuest(user);
      const hasValidSession = user?.id && user?.email && !user?.email.includes('guest');

      console.log('🔍 ProfileSetupPage: Save mode check:', {
        isGuest,
        hasValidSession,
        userId: user?.id,
        userEmail: user?.email
      });

      if (isGuest || !hasValidSession) {
        // GUEST MODE or PENDING VERIFICATION: Save to localStorage only
        console.log('💾 Guest/pending mode - saving to localStorage');

        const saved = StorageHelper.save('profile', profileData);

        if (!saved) {
          throw new Error('Failed to save profile to localStorage');
        }

        console.log('✅ Profile saved to localStorage');
        console.log('🎯 Navigating to /results');

        // Navigate to results page
        navigate('/results');

        console.log('✅ Navigation complete');
        return;
      }

      // AUTHENTICATED MODE: Save to database with localStorage fallback
      console.log('🔐 Authenticated mode - saving to database');

      try {
        // Update user profile
        const { error: updateError } = await updateUserProfile(user.id, {
          full_name: profileData.full_name,
          grade: profileData.grade,
          graduation_year: profileData.graduation_year,
          state: profileData.state,
          interests: profileData.interests,
          budget: profileData.budget,
          high_school: profileData.high_school,
        });

        if (updateError) {
          console.error('❌ Database update error:', updateError);
          throw updateError;
        }

        console.log('✅ Profile updated in database');

        // Mark profile as completed
        const { error: completeError } = await markProfileComplete(user.id);

        if (completeError) {
          console.error('❌ Mark complete error:', completeError);
          throw completeError;
        }

        console.log('✅ Profile marked as complete in database');

        // Save to localStorage as well for immediate access
        StorageHelper.save('profile', profileData);

        console.log('🎯 Navigating to /results');

        // Navigate to results page (no reload needed - localStorage is updated)
        navigate('/results');

      } catch (dbError) {
        // Database failed - fallback to localStorage
        console.warn('⚠️ Database save failed, falling back to localStorage', dbError);

        const saved = StorageHelper.save('profile', profileData);

        if (!saved) {
          throw new Error('Failed to save profile (database and localStorage both failed)');
        }

        console.log('✅ Profile saved to localStorage (fallback)');
        console.log('🎯 Navigating to /results');

        // Navigate to results page
        navigate('/results');
      }

    } catch (err) {
      console.error('❌ Profile submission failed:', err);
      setError(err.message || 'Failed to complete profile');
      setLoading(false);
    }
  };

  return (
    <>
      <GuestModeBanner />

      <div className="gradient-bg min-h-screen flex items-center justify-center p-4 md:p-6">
        <div className="glass rounded-2xl p-6 md:p-8 max-w-3xl w-full">
          {/* Header */}
          <div className="text-center mb-6 md:mb-8">
            <div className="text-5xl md:text-6xl mb-3">🎓</div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
              Quick Profile Setup
            </h1>
            <p className="text-white/70 text-sm md:text-base">
              60 seconds to find your perfect college matches
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8">
            {error && (
              <div className="bg-red-500/20 border border-red-500 rounded-xl p-4 text-white text-sm">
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

            {/* 2. Grade - Card Selection */}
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

            {/* 3. State - Dropdown */}
            <div>
              <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                📍 Which state do you live in?
              </label>
              <select
                name="state"
                value={formData.state}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 md:py-4 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-base md:text-lg"
              >
                <option value="" className="bg-gray-800">Select your state</option>
                {states.map(state => (
                  <option key={state} value={state} className="bg-gray-800">{state}</option>
                ))}
              </select>
            </div>

            {/* 4. Interests - Multiple Card Selection */}
            <div>
              <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                ✨ What are you interested in? <span className="text-white/50 text-xs">(Select all that apply)</span>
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

            {/* 5. Budget - Card Selection */}
            <div>
              <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
                💰 What's your college budget per year?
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

            {/* High School (Optional) - Collapsed by default */}
            <details className="group">
              <summary className="cursor-pointer text-white/70 text-sm hover:text-white/90 transition-colors">
                + Add high school (optional)
              </summary>
              <div className="mt-3">
                <input
                  type="text"
                  name="high_school"
                  value={formData.high_school}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Your high school name"
                />
              </div>
            </details>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 md:py-5 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg text-base md:text-lg"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin">⏳</span>
                  Finding your matches...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <span>Find My Colleges</span>
                  <span>→</span>
                </span>
              )}
            </button>
          </form>

          <p className="text-white/50 text-xs md:text-sm text-center mt-6">
            ⚡ You can add more details later in Settings
          </p>
        </div>
      </div>
    </>
  );
};

export default ProfileSetupPage;
