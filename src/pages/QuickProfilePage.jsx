import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { StorageHelper } from '../utils/storage';
import { EmailService } from '../services/emailService';
import { StartFreshService } from '../services/data/StartFreshService';

/**
 * Quick Profile Page - Lightweight onboarding
 *
 * GOAL: Get users to matches FAST
 * - Only 6 fields (not 15+)
 * - Ranges, not exact values
 * - Alpha design (glass, gradients, emojis)
 * - Navigate to /results immediately
 *
 * AFTER seeing matches, user can "Enhance Profile" for better results
 */

export default function QuickProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [savedProfileData, setSavedProfileData] = useState(null);
  const [startingFresh, setStartingFresh] = useState(false);

  // Feature flag for Start Fresh button (DISABLED - routing issue in production)
  const ENABLE_START_FRESH = false;

  const [formData, setFormData] = useState({
    residency_country: 'US',
    residency_region: '',
    grade: '',
    state: '',
    gpa_range: '',
    test_score_range: '',
    budget: '',
    major_interests: []
  });

  // Grade options
  const gradeOptions = [
    { value: '9th', label: '9th Grade', emoji: '🎒' },
    { value: '10th', label: '10th Grade', emoji: '📚' },
    { value: '11th', label: '11th Grade', emoji: '📖' },
    { value: '12th', label: '12th Grade', emoji: '🎓' }
  ];

  // GPA Range (NOT exact)
  const gpaRanges = [
    { value: 'none', label: "I don't have a GPA yet", emoji: '📝', gpa: null },
    { value: '4.0+', label: '4.0+', emoji: '🌟', gpa: 4.0 },
    { value: '3.5-3.9', label: '3.5-3.9', emoji: '⭐', gpa: 3.7 },
    { value: '3.0-3.4', label: '3.0-3.4', emoji: '✨', gpa: 3.2 },
    { value: '2.5-2.9', label: '2.5-2.9', emoji: '💫', gpa: 2.7 },
    { value: '<2.5', label: 'Below 2.5', emoji: '📚', gpa: 2.3 }
  ];

  // Test Score Range (NOT exact)
  const testScoreRanges = [
    { value: '1400+', label: '1400+ SAT / 32+ ACT', emoji: '🎯', sat: 1500 },
    { value: '1200-1390', label: '1200-1390 SAT / 26-31 ACT', emoji: '📊', sat: 1300 },
    { value: '1000-1190', label: '1000-1190 SAT / 20-25 ACT', emoji: '📈', sat: 1100 },
    { value: '800-990', label: '800-990 SAT / 14-19 ACT', emoji: '📝', sat: 900 },
    { value: 'not_taken', label: 'Haven\'t taken yet', emoji: '⏳', sat: null }
  ];

  // Budget (3 cards)
  const budgetOptions = [
    { value: 'low', label: 'Need Aid', emoji: '💵', description: 'Under $20K/year' },
    { value: 'medium', label: 'Moderate', emoji: '💰', description: '$20K-$50K/year' },
    { value: 'high', label: 'Full Pay', emoji: '💎', description: '$50K+/year' }
  ];

  // Major Interests (multi-select chips)
  const majorInterests = [
    { value: 'tech', label: 'Technology', emoji: '💻' },
    { value: 'business', label: 'Business', emoji: '💼' },
    { value: 'arts', label: 'Arts', emoji: '🎨' },
    { value: 'science', label: 'Science', emoji: '🔬' },
    { value: 'health', label: 'Health', emoji: '🏥' },
    { value: 'education', label: 'Education', emoji: '📚' },
    { value: 'engineering', label: 'Engineering', emoji: '⚙️' },
    { value: 'undecided', label: 'Undecided', emoji: '🤔' }
  ];

  // US States
  const states = [
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
    'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
  ];

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleInterestToggle = (interest) => {
    setFormData(prev => ({
      ...prev,
      major_interests: prev.major_interests.includes(interest)
        ? prev.major_interests.filter(i => i !== interest)
        : [...prev.major_interests, interest]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate required fields
    const isUnderclassman = formData.grade === '9th' || formData.grade === '10th';
    const gpaRequired = !isUnderclassman; // Only require GPA for 11th/12th graders

    if (!formData.grade || 
        (gpaRequired && !formData.gpa_range) ||
        !formData.test_score_range || 
        !formData.budget || 
        formData.major_interests.length === 0) {
      setError(gpaRequired 
        ? 'Please fill in all required fields' 
        : 'Please fill in all required fields (GPA is optional for 9th/10th graders)');
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // State is required for US, residency_region for India
    if (formData.residency_country === 'US' && !formData.state) {
      setError('Please select your state');
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (formData.residency_country === 'India' && !formData.residency_region) {
      setError('Please enter your state/region in India');
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Parse range boundaries for matching (cast wider net!)
    const parseGPARange = (rangeStr) => {
      if (!rangeStr || rangeStr === 'none') {
        return { min: null, max: null, display: 'No GPA yet' };
      }
      if (rangeStr === '4.0+') return { min: 4.0, max: 4.0, display: '4.0+' };
      if (rangeStr === '<2.5') return { min: 2.0, max: 2.5, display: 'Below 2.5' };
      const [min, max] = rangeStr.split('-').map(n => parseFloat(n));
      return { min, max, display: rangeStr };
    };

    const parseTestRange = (rangeStr) => {
      if (rangeStr === 'not_taken') return { min: null, max: null, display: 'Not taken yet' };
      if (rangeStr === '1400+') return { min: 1400, max: 1600, display: '1400+ SAT' };
      if (rangeStr === '800-990') return { min: 800, max: 990, display: '800-990 SAT' };
      if (rangeStr === '1000-1190') return { min: 1000, max: 1190, display: '1000-1190 SAT' };
      if (rangeStr === '1200-1390') return { min: 1200, max: 1390, display: '1200-1390 SAT' };
      return { min: null, max: null, display: rangeStr };
    };

    const testRange = parseTestRange(formData.test_score_range);

    const profileData = {
      grade: formData.grade,
      state: formData.state,
      residency_country: formData.residency_country,
      residency_region: formData.residency_region || null,
      gpa_range: formData.gpa_range ? parseGPARange(formData.gpa_range) : null, // Allow null
      test_score_range: testRange, // Save full range
      budget: formData.budget,
      interests: formData.major_interests,
      profile_complete: true,
      quick_profile: true // Flag to show "enhance" CTA
    };

    try {
      const isGuest = StorageHelper.isGuest(user);

      if (isGuest) {
        StorageHelper.save('profile', profileData);
      } else {
        // Save to Supabase if logged in
        // TODO: implement Supabase save
        StorageHelper.save('profile', profileData);
      }

      // Save profile data for later
      setSavedProfileData(profileData);

      // Check if email already provided (use sessionStorage for auto-reset)
      const savedEmail = sessionStorage.getItem('beta_email');
      const isUnderclassman = 
        profileData.grade === '9th' || 
        profileData.grade === '10th' || 
        profileData.grade === '11th';
      
      if (savedEmail || sessionStorage.getItem('guest_mode') === 'true') {
        // Email already provided or guest mode
        // For underclassmen, offer optional goal setting
        if (isUnderclassman) {
          // Check if user already has goals
          const hasGoals = profileData.goalSettingComplete;
          if (!hasGoals) {
            navigate('/goals');
            return; // Don't navigate to explore yet
          }
        }
        const nextPath = isUnderclassman ? '/explore' : '/results';
        navigate(nextPath);
      } else {
        // Show email modal first
        setShowEmailModal(true);
      }
    } catch (err) {
      console.error('Failed to save profile:', err);
      setError('Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const handleEmailSubmit = async () => {
    if (!email || !validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }

    // Save to Supabase + Google Analytics
    const result = await EmailService.saveEmail(email, {
      role: 'student',
      source: 'quick_profile'
    });

    if (result.success) {
      // Also save to sessionStorage (auto-clears on tab close for guest mode)
      sessionStorage.setItem('beta_email', email);
      // Determine redirect path based on grade
      const isUnderclassman = 
        savedProfileData?.grade === '9th' || 
        savedProfileData?.grade === '10th' || 
        savedProfileData?.grade === '11th';
      const nextPath = isUnderclassman ? '/explore' : '/results';
      navigate(nextPath);
    } else {
      setEmailError(result.error || 'Failed to save email. Please try again.');
    }
  };

  const handleSkipEmail = () => {
    sessionStorage.setItem('guest_mode', 'true');

    // Track skip event in Google Analytics
    EmailService.trackEmailSkip();

    // Determine redirect path based on grade
    const isUnderclassman = 
      savedProfileData?.grade === '9th' || 
      savedProfileData?.grade === '10th' || 
      savedProfileData?.grade === '11th';
    
      // For underclassmen, offer optional goal setting
      if (isUnderclassman && !savedProfileData?.goalSettingComplete) {
        setShowEmailModal(false);
        navigate('/goals');
        return;
      } else {
      const nextPath = isUnderclassman ? '/explore' : '/results';
      navigate(nextPath);
    }
  };


  const handleStartFresh = async () => {
    if (!ENABLE_START_FRESH) {
      return;
    }

    if (!user?.id) {
      console.error('❌ No user ID available');
      return;
    }

    // Confirm with user
    const confirmed = window.confirm(
      '⚠️ This will delete ALL your data (applications, essays, profile, etc.) and start completely fresh.\n\n' +
      'This action cannot be undone.\n\n' +
      'Are you sure you want to continue?'
    );

    if (!confirmed) {
      return;
    }

    try {
      setStartingFresh(true);

      // Call the safe cleanup service
      const result = await StartFreshService.startFresh(user.id);


      // Reload to Quick Profile (consent flags preserved, skip onboarding)
      // User goes directly to profile without re-consenting
      window.location.reload();

    } catch (error) {
      console.error('❌ Start Fresh failed:', error);
      setError('Something went wrong. Please try refreshing the page manually.');
      setStartingFresh(false);
    }
  };

  return (
    <div className="gradient-bg min-h-screen flex items-center justify-center p-4 md:p-6">
      <div className="glass rounded-2xl p-6 md:p-8 max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-6 md:mb-8">
          <div className="text-5xl md:text-6xl mb-3">✨</div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
            Tell Us About Yourself
          </h1>
          <p className="text-white/70 text-sm md:text-base">
            Just 6 quick questions to find your perfect college matches
          </p>

          {/* Start Fresh Button - Feature Flagged (disabled by default) */}
          {ENABLE_START_FRESH && (
            <div className="mt-4">
              <button
                type="button"
                onClick={handleStartFresh}
                disabled={startingFresh}
                className="text-xs text-white/40 hover:text-white/60 underline transition-colors disabled:opacity-50"
              >
                {startingFresh ? '🧹 Clearing data...' : 'Start Fresh (Clear All Data)'}
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8">
          {error && (
            <div className="bg-red-500/20 border border-red-500 rounded-xl p-4 text-white text-sm">
              {error}
            </div>
          )}

          {/* 0. Country Selection */}
          <div>
            <label className="block text-white/90 mb-3 font-medium text-sm md:text-base">
              🌍 Where do you currently attend school?
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleChange('residency_country', 'US')}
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
                onClick={() => handleChange('residency_country', 'India')}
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
                  onChange={(e) => handleChange('residency_region', e.target.value)}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Rajasthan"
                />
              </div>
            )}
          </div>

          {/* 1. Grade */}
          <div>
            <label className="block text-white font-medium mb-3 text-sm md:text-base">
              🎓 What grade are you in?
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {gradeOptions.map(option => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleChange('grade', option.value)}
                  className={`
                    p-4 rounded-xl transition-all duration-200 text-left
                    ${formData.grade === option.value
                      ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400 shadow-lg'
                      : 'bg-white/10 border-2 border-white/20 hover:bg-white/15'
                    }
                  `}
                >
                  <div className="text-2xl mb-1">{option.emoji}</div>
                  <div className="text-white font-medium text-sm">{option.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 2. State (US only) */}
          {formData.residency_country === 'US' && (
            <div>
              <label className="block text-white font-medium mb-3 text-sm md:text-base">
                📍 What state do you live in?
              </label>
              <select
                value={formData.state}
                onChange={(e) => handleChange('state', e.target.value)}
                required
                className="w-full px-4 py-3 md:py-4 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-base md:text-lg"
              >
                <option value="">Select your state</option>
                {states.map(state => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>
          )}

          {/* 3. GPA Range */}
          <div>
            <label className="block text-white font-medium mb-3 text-sm md:text-base">
              📊 What's your GPA range?
              {(formData.grade === '9th' || formData.grade === '10th') && (
                <span className="block text-white/60 text-xs mt-1 font-normal">
                  Don't have a GPA yet? Select "I don't have a GPA yet" - that's totally normal for {formData.grade} graders!
                </span>
              )}
            </label>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {gpaRanges.map(range => (
                <button
                  key={range.value}
                  type="button"
                  onClick={() => handleChange('gpa_range', range.value)}
                  className={`
                    p-4 rounded-xl transition-all duration-200 text-center
                    ${formData.gpa_range === range.value
                      ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400 shadow-lg'
                      : 'bg-white/10 border-2 border-white/20 hover:bg-white/15'
                    }
                  `}
                >
                  <div className="text-2xl mb-1">{range.emoji}</div>
                  <div className="text-white font-medium text-sm">{range.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 4. Test Score Range */}
          <div>
            <label className="block text-white font-medium mb-3 text-sm md:text-base">
              🎯 What's your test score range?
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {testScoreRanges.map(range => (
                <button
                  key={range.value}
                  type="button"
                  onClick={() => handleChange('test_score_range', range.value)}
                  className={`
                    p-4 rounded-xl transition-all duration-200 text-left
                    ${formData.test_score_range === range.value
                      ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400 shadow-lg'
                      : 'bg-white/10 border-2 border-white/20 hover:bg-white/15'
                    }
                  `}
                >
                  <div className="text-2xl mb-1">{range.emoji}</div>
                  <div className="text-white font-medium text-sm">{range.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 5. Budget */}
          <div>
            <label className="block text-white font-medium mb-3 text-sm md:text-base">
              💰 What's your annual college budget?
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {budgetOptions.map(option => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleChange('budget', option.value)}
                  className={`
                    p-5 rounded-xl transition-all duration-200 text-left
                    ${formData.budget === option.value
                      ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400 shadow-lg'
                      : 'bg-white/10 border-2 border-white/20 hover:bg-white/15'
                    }
                  `}
                >
                  <div className="text-3xl mb-2">{option.emoji}</div>
                  <div className="text-white font-bold text-lg mb-1">{option.label}</div>
                  <div className="text-white/70 text-sm">{option.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 6. Major Interests */}
          <div>
            <label className="block text-white font-medium mb-3 text-sm md:text-base">
              💡 What are you interested in studying?
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {majorInterests.map(interest => (
                <button
                  key={interest.value}
                  type="button"
                  onClick={() => handleInterestToggle(interest.value)}
                  className={`
                    p-4 rounded-xl transition-all duration-200 text-left relative
                    ${formData.major_interests.includes(interest.value)
                      ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400 shadow-lg'
                      : 'bg-white/10 border-2 border-white/20 hover:bg-white/15'
                    }
                  `}
                >
                  <div className="text-2xl mb-1">{interest.emoji}</div>
                  <div className="text-white font-medium text-sm">{interest.label}</div>
                  {formData.major_interests.includes(interest.value) && (
                    <div className="absolute top-2 right-2 text-lg">✓</div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`
              w-full py-4 md:py-5 rounded-xl font-semibold text-lg md:text-xl transition-all duration-200
              ${loading
                ? 'bg-white/20 cursor-not-allowed'
                : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg hover:shadow-xl transform hover:scale-105'
              }
              text-white
            `}
          >
            {loading ? '⏳ Finding Matches...' : '🎯 Find My Perfect Colleges'}
          </button>
        </form>
      </div>

      {/* Email Capture Modal - Shows AFTER profile submission */}
      {showEmailModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="glass rounded-2xl p-6 md:p-8 max-w-md w-full fade-in">
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">📧</div>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
                Get Your Matches!
              </h2>
              <p className="text-white/70 text-sm">
                We'll email your college matches and save your progress
              </p>
            </div>

            {emailError && (
              <div className="bg-red-500/20 border border-red-500 rounded-lg p-3 mb-4 text-white text-sm">
                {emailError}
              </div>
            )}

            <div className="space-y-4">
              <input
                type="email"
                placeholder="your.email@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError('');
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleEmailSubmit()}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500"
                autoFocus
              />

              <button
                onClick={handleEmailSubmit}
                className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl text-white font-semibold hover:from-purple-600 hover:to-pink-600 transition-all"
              >
                See My Matches →
              </button>

              <button
                onClick={handleSkipEmail}
                className="w-full py-3 bg-white/10 border border-white/20 rounded-xl text-white/70 font-medium hover:bg-white/15 transition-all text-sm"
              >
                Skip for now
              </button>
            </div>

            <p className="text-white/50 text-xs text-center mt-4">
              We respect your privacy. You can add your email anytime.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
