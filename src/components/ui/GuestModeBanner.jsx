import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { StorageHelper } from '../../utils/storage';

/**
 * Guest Mode Banner
 * 
 * Shows a warning banner at the top of pages when user is in guest mode
 * Indicates that data is saved locally and prompts to create an account
 */

const GuestModeBanner = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isGuest = StorageHelper.isGuest(user);

  // Don't show if user is authenticated
  if (!isGuest) {
    return null;
  }

  return (
    <div className="bg-yellow-500/20 border-b border-yellow-500/30 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 text-2xl">
              👤
            </div>
            <div>
              <p className="text-white font-medium text-sm">
                Guest Mode - Data saved locally
              </p>
              <p className="text-white/70 text-xs">
                Create an account to sync your data across devices
              </p>
            </div>
          </div>
          
          <button
            onClick={() => navigate('/auth')}
            className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-gray-900 font-medium rounded-lg text-sm transition-colors whitespace-nowrap"
          >
            Create Account
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuestModeBanner;
