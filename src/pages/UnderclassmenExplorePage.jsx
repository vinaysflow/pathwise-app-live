import PropTypes from 'prop-types';
import React, { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { StorageHelper } from '../utils/storage';
import { MarketConfig } from '../config/market';

const STORAGE_KEY = 'underclassmen_assessment_v1';

const UnderclassmenExplorePage = () => {
  const navigate = useNavigate();
  const profile = useMemo(() => StorageHelper.load('profile') || {}, []);

  const grade = String(profile.grade || '').toLowerCase();
  const isUnderclassman = grade === '9th' || grade === '10th' || grade === '11th';
  const isIndia = MarketConfig.isIndia && (profile.residency_country || 'US') === 'India';

  const existing = useMemo(() => StorageHelper.load(STORAGE_KEY) || {}, []);
  const [focusArea, setFocusArea] = useState(existing.focusArea || '');
  const [applyAbroad, setApplyAbroad] = useState(existing.applyAbroad || '');
  const [notes, setNotes] = useState(existing.notes || '');
  const [saved, setSaved] = useState(false);

  if (!MarketConfig.isIndia) return <Navigate to="/dashboard" replace />;
  if (!isIndia) return <Navigate to="/dashboard" replace />;
  if (!isUnderclassman) return <Navigate to="/results" replace />;

  const handleSave = () => {
    StorageHelper.save(STORAGE_KEY, {
      focusArea,
      applyAbroad,
      notes,
      savedAt: new Date().toISOString(),
    });
    setSaved(true);
  };

  return (
    <div className="fade-in space-y-4 md:space-y-6">
      <div className="glass rounded-xl p-5 md:p-6 border border-white/10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
              Exploration (Grades 9–11)
            </h1>
            <p className="text-sm md:text-base text-white/70">
              A quick baseline check so we can guide the next 3–6 months.
            </p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
          >
            Back
          </button>
        </div>
      </div>

      <div className="glass rounded-xl p-5 md:p-6">
        <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
          <span>🧭</span>
          <span>Micro-assessment (v1)</span>
        </h2>

        <div className="space-y-5">
          <div>
            <label className="block text-white/90 mb-3 font-medium">
              What do you want help with right now?
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { value: 'academics', label: 'Academics & course planning', emoji: '📚' },
                { value: 'activities', label: 'Activities & profile building', emoji: '🏆' },
                { value: 'tests', label: 'SAT/TOEFL test prep plan', emoji: '🧪' },
                { value: 'explore', label: 'Explore colleges & careers', emoji: '🏫' },
              ].map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFocusArea(opt.value)}
                  className={`
                    relative p-4 rounded-xl transition-all duration-200 text-left
                    ${focusArea === opt.value
                      ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400 shadow-lg'
                      : 'bg-white/10 border-2 border-white/20 hover:bg-white/15 hover:border-white/30'
                    }
                  `}
                >
                  <div className="text-2xl mb-1">{opt.emoji}</div>
                  <div className="text-white font-medium text-sm">{opt.label}</div>
                  {focusArea === opt.value && (
                    <div className="absolute top-2 right-2 text-lg">✓</div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-white/90 mb-3 font-medium">
              Are you considering studying abroad?
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { value: 'yes', label: 'Yes', emoji: '🌍' },
                { value: 'no', label: 'No (India)', emoji: '🇮🇳' },
                { value: 'unsure', label: 'Not sure yet', emoji: '🤔' },
              ].map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setApplyAbroad(opt.value)}
                  className={`
                    relative p-4 rounded-xl transition-all duration-200 text-left
                    ${applyAbroad === opt.value
                      ? 'bg-gradient-to-br from-blue-500/30 to-purple-500/30 border-2 border-blue-400 shadow-lg'
                      : 'bg-white/10 border-2 border-white/20 hover:bg-white/15 hover:border-white/30'
                    }
                  `}
                >
                  <div className="text-2xl mb-1">{opt.emoji}</div>
                  <div className="text-white font-medium text-sm">{opt.label}</div>
                  {applyAbroad === opt.value && (
                    <div className="absolute top-2 right-2 text-lg">✓</div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-white/90 mb-2 font-medium">
              Anything else you want your counselor/parent to know? <span className="text-white/60">(Optional)</span>
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="e.g., I’m unsure between CS and business…"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleSave}
              disabled={!focusArea || !applyAbroad}
              className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                !focusArea || !applyAbroad
                  ? 'bg-white/10 text-white/40 cursor-not-allowed'
                  : 'bg-purple-600 text-white hover:bg-purple-700'
              }`}
            >
              Save
            </button>
            <button
              onClick={() => navigate('/results')}
              className="px-6 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
            >
              Continue to Results
            </button>
          </div>

          {saved && (
            <div className="text-green-300 text-sm">
              Saved. We’ll use this to personalize your next steps.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UnderclassmenExplorePage;

