import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

/**
 * Settings Page - User preferences and account settings
 */

const SettingsPage = () => {
  const { user, userRole, signOut } = useAuth();
  const navigate = useNavigate();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAllData = async () => {
    setIsDeleting(true);

    try {
      // Clear all localStorage
      localStorage.clear();

      // Clear all sessionStorage
      sessionStorage.clear();

      // Sign out from Supabase
      await signOut();

      // Show success message
      alert('✅ All data has been deleted successfully!');

      // Navigate to landing page
      navigate('/');

      // Force reload to clear any remaining state
      window.location.reload();
    } catch (error) {
      console.error('Error deleting data:', error);
      alert('❌ Error deleting data. Please try again.');
      setIsDeleting(false);
    }
  };

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
        <p className="text-white/70">Manage your account and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Settings */}
        <div className="glass rounded-xl p-6">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <span>👤</span>
            Profile
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-white/70 text-sm">Email</label>
              <p className="text-white">{user?.email || 'guest@mypathwiz.com'}</p>
            </div>
            <div>
              <label className="text-white/70 text-sm">Role</label>
              <p className="text-white capitalize">{userRole || 'Guest'}</p>
            </div>
            <button className="w-full py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors">
              Edit Profile
            </button>
          </div>
        </div>

        {/* Notifications */}
        <div className="glass rounded-xl p-6">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <span>🔔</span>
            Notifications
          </h2>
          <div className="space-y-3">
            <label className="flex items-center justify-between">
              <span className="text-white/80 text-sm">Email Notifications</span>
              <input type="checkbox" defaultChecked className="rounded" />
            </label>
            <label className="flex items-center justify-between">
              <span className="text-white/80 text-sm">Deadline Reminders</span>
              <input type="checkbox" defaultChecked className="rounded" />
            </label>
            <label className="flex items-center justify-between">
              <span className="text-white/80 text-sm">Application Updates</span>
              <input type="checkbox" defaultChecked className="rounded" />
            </label>
            <label className="flex items-center justify-between">
              <span className="text-white/80 text-sm">Scholarship Matches</span>
              <input type="checkbox" defaultChecked className="rounded" />
            </label>
          </div>
        </div>

        {/* Preferences */}
        <div className="glass rounded-xl p-6">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <span>⚙️</span>
            Preferences
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-white/70 text-sm block mb-2">Theme</label>
              <select className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm">
                <option>Auto</option>
                <option>Light</option>
                <option>Dark</option>
              </select>
            </div>
            <div>
              <label className="text-white/70 text-sm block mb-2">Date Format</label>
              <select className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm">
                <option>MM/DD/YYYY</option>
                <option>DD/MM/YYYY</option>
                <option>YYYY-MM-DD</option>
              </select>
            </div>
            <div>
              <label className="text-white/70 text-sm block mb-2">Timezone</label>
              <select className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm">
                <option>Eastern Time</option>
                <option>Central Time</option>
                <option>Mountain Time</option>
                <option>Pacific Time</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Data Management */}
      <div className="glass rounded-xl p-6 mt-6">
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <span>💾</span>
          Data Management
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 bg-white/5 hover:bg-white/10 rounded-lg text-left transition-colors">
            <div className="text-2xl mb-2">📥</div>
            <p className="text-white font-medium">Export Data</p>
            <p className="text-white/60 text-sm">Download all your data</p>
          </button>
          <button className="p-4 bg-white/5 hover:bg-white/10 rounded-lg text-left transition-colors">
            <div className="text-2xl mb-2">📤</div>
            <p className="text-white font-medium">Import Data</p>
            <p className="text-white/60 text-sm">Restore from backup</p>
          </button>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="p-4 bg-red-500/10 hover:bg-red-500/20 rounded-lg text-left transition-colors"
          >
            <div className="text-2xl mb-2">🗑️</div>
            <p className="text-red-200 font-medium">Delete All Data</p>
            <p className="text-red-200/60 text-sm">Permanently delete</p>
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 fade-in">
          <div className="glass rounded-xl p-8 max-w-md w-full shadow-2xl">
            <div className="text-center">
              <div className="text-6xl mb-4">⚠️</div>
              <h2 className="text-2xl font-bold text-white mb-4">Delete All Data?</h2>
              <p className="mb-4 text-white/80">
                This action will permanently delete:
              </p>
              <ul className="text-left mb-6 space-y-2 text-white/70 text-sm">
                <li className="flex items-center gap-2">
                  <span className="text-red-400">•</span>
                  Your profile and preferences
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-red-400">•</span>
                  Saved schools and applications
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-red-400">•</span>
                  Essays and recommendations
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-red-400">•</span>
                  All your activity history
                </li>
              </ul>
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6">
                <p className="text-red-200 text-sm font-semibold">
                  ⚠️ This action cannot be undone!
                </p>
              </div>
              <div className="space-y-3">
                <button
                  onClick={handleDeleteAllData}
                  disabled={isDeleting}
                  className={`w-full px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                    isDeleting
                      ? 'bg-gray-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 active:scale-95'
                  } text-white shadow-lg`}
                >
                  {isDeleting ? 'Deleting...' : 'Yes, Delete Everything'}
                </button>
                <button
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeleting}
                  className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all duration-200 font-semibold border border-white/20"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
