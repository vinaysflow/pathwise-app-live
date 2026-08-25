import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSubscription } from '../hooks/useSubscription';
import { openBillingPortal } from '../services/stripeService';
import { PRICING } from '../config/pricing';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { storageAdapter, sessionAdapter } from '../lib/storage';
import { Capacitor } from '@capacitor/core';

/**
 * Settings Page - User preferences and account settings
 */

const SettingsPage = () => {
  const { user, userRole, signOut } = useAuth();
  const navigate = useNavigate();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const { tier, isPremium, isPastDue, status, stripeCustomerId, endsAt,
    isLoading: subLoading } = useSubscription();
  const [searchParams, setSearchParams] = useSearchParams();
  const [portalLoading, setPortalLoading] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordResetSent, setPasswordResetSent] = useState(false);
  const premiumFeatures = PRICING.premium_monthly.features;
  const monthlyPrice = PRICING.premium_monthly.price;
  const annualPrice = PRICING.premium_annual.price;

  // Handle Stripe success/cancel redirect
  useEffect(() => {
    const subStatus = searchParams.get('subscription');
    if (subStatus === 'success') {
      toast.success('🎉 Welcome to Premium! Your subscription is active.');
      searchParams.delete('subscription');
      setSearchParams(searchParams);
    }
    if (subStatus === 'canceled') {
      searchParams.delete('subscription');
      setSearchParams(searchParams);
    }
  }, [searchParams, setSearchParams]);

  const handleManageBilling = async () => {
    if (!stripeCustomerId) return;
    setPortalLoading(true);
    try {
      await openBillingPortal(stripeCustomerId);
    } catch (err) {
      console.error('Portal error:', err);
      toast.error('Failed to open billing portal');
    } finally {
      setPortalLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);

    try {
      // Call the Edge Function to delete all server-side data + auth user
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('You must be signed in to delete your account.');
        setIsDeleting(false);
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-account`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Account deletion failed');
      }

      // Clear all local storage
      storageAdapter.clear();
      sessionAdapter.clear();

      toast.success('Your account and all data have been permanently deleted.');
      navigate('/');
      window.location.reload();
    } catch (error) {
      console.error('Error deleting account:', error);
      toast.error('Failed to delete account. Please try again or contact support.');
      setIsDeleting(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user?.email) return;
    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: Capacitor.isNativePlatform()
          ? 'com.mypathwiz.app://auth?mode=reset'
          : `${window.location.origin}/auth?mode=reset`,
      });
      if (error) throw error;
      setPasswordResetSent(true);
      toast.success('Password reset email sent!');
    } catch (err) {
      toast.error(err.message || 'Failed to send reset email');
    } finally {
      setChangingPassword(false);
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

        {/* Subscription */}
        <div className="glass rounded-xl p-6">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <span>💎</span>
            Subscription
          </h2>
          {subLoading ? (
            <div className="animate-pulse space-y-3">
              <div className="h-4 bg-white/10 rounded w-1/2" />
              <div className="h-4 bg-white/10 rounded w-3/4" />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Past due warning */}
              {isPastDue && (
                <div className="bg-red-500/20 border border-red-500/40 rounded-lg p-3 flex items-start gap-3">
                  <span className="text-red-400 text-lg mt-0.5">!</span>
                  <div className="flex-1">
                    <p className="text-red-200 text-sm font-medium">Payment failed</p>
                    <p className="text-red-200/70 text-xs mt-1">
                      Your last payment did not go through. Please update your payment method to keep Premium access.
                    </p>
                    {stripeCustomerId && (
                      <button
                        type="button"
                        onClick={handleManageBilling}
                        className="mt-2 px-3 py-1 rounded bg-red-500/30 text-red-200 text-xs font-medium hover:bg-red-500/40 transition-colors"
                      >
                        Update Payment Method
                      </button>
                    )}
                  </div>
                </div>
              )}
              <div>
                <label className="text-white/70 text-sm">Current Plan</label>
                <div className="flex items-center gap-2 mt-1">
                  {isPremium ? (
                    <>
                      <span className="px-3 py-1 bg-gradient-to-r from-purple-600
                        to-pink-600 rounded-full text-white text-sm font-medium">
                        Premium
                      </span>
                      {status === 'canceled' && (
                        <span className="text-yellow-400 text-xs">(Cancels soon)</span>
                      )}
                    </>
                  ) : (
                    <span className="px-3 py-1 bg-white/10 rounded-full
                      text-white/70 text-sm">Free</span>
                  )}
                </div>
              </div>

              {isPremium && endsAt && (
                <div>
                  <label className="text-white/70 text-sm">
                    {status === 'canceled' ? 'Access Until' : 'Next Billing'}
                  </label>
                  <p className="text-white">
                    {endsAt.toLocaleDateString('en-US', {
                      month: 'long', day: 'numeric', year: 'numeric'
                    })}
                  </p>
                </div>
              )}

              {isPremium ? (
                Capacitor.isNativePlatform() ? (
                  <p className="text-white/60 text-sm text-center py-2">
                    Manage your subscription at mypathwiz.com
                  </p>
                ) : (
                  <button
                    onClick={handleManageBilling}
                    disabled={portalLoading}
                    className="w-full py-2 bg-white/10 hover:bg-white/20
                      text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {portalLoading ? 'Opening...' : 'Manage Billing'}
                  </button>
                )
              ) : (
                <button
                  onClick={() => navigate('/pricing')}
                  className="w-full py-2 bg-gradient-to-r from-purple-600
                    to-pink-600 hover:from-purple-500 hover:to-pink-500
                    text-white font-medium rounded-lg transition-all"
                >
                  Upgrade to Premium
                </button>
              )}

              {!isPremium && (
                <div className="pt-3 border-t border-white/10">
                  <p className="text-white/50 text-xs mb-2">Premium includes:</p>
                  <ul className="text-white/70 text-sm space-y-1">
                    {premiumFeatures.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                  <p className="text-white/50 text-xs mt-2">
                    ${monthlyPrice}/mo or ${annualPrice}/yr for the first 500 users
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Account Security */}
      <div className="glass rounded-xl p-6 mt-6">
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <span>🔒</span>
          Account Security
        </h2>
        <div className="space-y-4">
          <div>
            <label className="text-white/70 text-sm">Email</label>
            <p className="text-white">{user?.email || 'Not set'}</p>
          </div>
          <button
            onClick={handleChangePassword}
            disabled={changingPassword}
            className="w-full py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            {changingPassword ? 'Sending...' : 'Change Password'}
          </button>
          {passwordResetSent && (
            <p className="text-green-400 text-sm">
              ✅ Password reset email sent! Check your inbox.
            </p>
          )}
        </div>
      </div>

      {/* Data Management */}
      <div className="glass rounded-xl p-6 mt-6">
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <span>💾</span>
          Data Management
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            className="p-4 bg-white/5 rounded-lg text-left opacity-50 cursor-not-allowed"
            disabled
            title="Coming soon"
          >
            <div className="text-2xl mb-2">📥</div>
            <p className="text-white font-medium">Export Data</p>
            <p className="text-white/60 text-sm">Coming soon</p>
          </button>
          <button
            className="p-4 bg-white/5 rounded-lg text-left opacity-50 cursor-not-allowed"
            disabled
            title="Coming soon"
          >
            <div className="text-2xl mb-2">📤</div>
            <p className="text-white font-medium">Import Data</p>
            <p className="text-white/60 text-sm">Coming soon</p>
          </button>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="p-4 bg-red-500/10 hover:bg-red-500/20 rounded-lg text-left transition-colors"
          >
            <div className="text-2xl mb-2">🗑️</div>
            <p className="text-red-200 font-medium">Delete Account</p>
            <p className="text-red-200/60 text-sm">Permanently delete your account</p>
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 fade-in">
          <div className="glass rounded-xl p-8 max-w-md w-full shadow-2xl">
            <div className="text-center">
              <div className="text-6xl mb-4">⚠️</div>
              <h2 className="text-2xl font-bold text-white mb-4">Delete Your Account?</h2>
              <p className="mb-4 text-white/80">
                This will permanently delete your account and all associated data:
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
                <li className="flex items-center gap-2">
                  <span className="text-red-400">•</span>
                  Your authentication credentials
                </li>
              </ul>
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-4">
                <p className="text-red-200 text-sm font-semibold">
                  This action cannot be undone!
                </p>
              </div>
              <p className="text-white/80 text-sm mb-2">
                Type <strong className="text-red-300">DELETE</strong> to confirm:
              </p>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE"
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/30 mb-4"
                autoComplete="off"
              />
              <div className="space-y-3">
                <button
                  onClick={handleDeleteAccount}
                  disabled={isDeleting || deleteConfirmText !== 'DELETE'}
                  className={`w-full px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                    isDeleting || deleteConfirmText !== 'DELETE'
                      ? 'bg-gray-500 cursor-not-allowed opacity-50'
                      : 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 active:scale-95'
                  } text-white shadow-lg`}
                >
                  {isDeleting ? 'Deleting Account...' : 'Permanently Delete Account'}
                </button>
                <button
                  onClick={() => { setShowDeleteModal(false); setDeleteConfirmText(''); }}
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
