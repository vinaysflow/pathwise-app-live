import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { AuthProvider } from './contexts/AuthContext';
import { Toaster } from 'react-hot-toast';
import { NetworkStatusProvider } from './lib/networkStatus';

// Layout
import MainLayout from './components/layout/MainLayout';

// Auth Components
import ProtectedRoute, { PublicOnlyRoute } from './components/auth/ProtectedRoute';

// Error Boundary
import ErrorBoundary from './components/error/ErrorBoundary';

// Analytics
import { Analytics } from './services/analytics';
import { PageTracker } from './components/analytics/PageTracker';

// Pages (lazy loaded for code splitting)
const LandingPage = lazy(() => import('./pages/LandingPage'));
const MarketingPreview = lazy(() => import('./pages/MarketingPreview')); // NEW: Complete marketing landing page
const AuthPage = lazy(() => import('./pages/AuthPage'));
const ProfileSetupPage = lazy(() => import('./pages/QuickProfilePage')); // Lightweight 6-field quick profile
const ProfileEnhancementPage = lazy(() => import('./pages/ProfileSetupPageEnhanced')); // Optional enhanced profile with ECAs
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const SchoolSearchPage = lazy(() => import('./pages/SchoolSearchPage'));
const ApplicationsPage = lazy(() => import('./pages/ApplicationsPage'));
const EssaysPage = lazy(() => import('./pages/EssaysPage'));
const FinancialAidPage = lazy(() => import('./pages/FinancialAidPage'));
const ScholarshipsPage = lazy(() => import('./pages/ScholarshipsPage'));
const RecommendationsPage = lazy(() => import('./pages/RecommendationsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const MorePage = lazy(() => import('./pages/MorePage'));
const TestModal = lazy(() => import('./pages/TestModal'));
const ResultsPage = lazy(() => import('./pages/ResultsPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const TestProfileForm = lazy(() => import('./pages/TestProfileForm'));
const TestScoreBreakdown = lazy(() => import('./pages/TestScoreBreakdown'));
const TestE2EFlow = lazy(() => import('./pages/TestE2EFlow'));
const TestSchoolData = lazy(() => import('./pages/TestSchoolData'));
const UpdateSchoolStrengths = lazy(() => import('./pages/UpdateSchoolStrengths'));
import { MarketConfig } from './config/market';
const ParentDashboardPage = lazy(() => import('./pages/ParentDashboardPage'));
const UnderclassmenExplorePage = lazy(() => import('./pages/UnderclassmenExplorePage'));
const IndiaStudentDashboard = lazy(() => import('./pages/IndiaStudentDashboard'));
const GoalSettingPage = lazy(() => import('./pages/GoalSettingPage'));
const GoalProgressPage = lazy(() => import('./pages/GoalProgressPage'));
const GoalDetailPage = lazy(() => import('./pages/GoalDetailPage'));
const SchoolComparisonPage = lazy(() => import('./pages/SchoolComparisonPage'));
const MobileWelcomeScreen = lazy(() => import('./components/mobile/MobileWelcomeScreen'));

/**
 * Main App Component
 *
 * Sets up routing, authentication, and layout structure
 * Integrates all 50 modular components into a working application
 */

function App() {
  React.useEffect(() => {
    Analytics.init();
  }, []);

  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.log('🌍 MarketConfig:', { market: MarketConfig.market });
  }

  return (
    <BrowserRouter>
      <PageTracker />
      <NetworkStatusProvider>
      <AuthProvider>
        <Toaster
          position="bottom-center"
          toastOptions={{
            duration: 3000,
            style: {
              background: 'rgba(255, 255, 255, 0.95)',
              color: '#1f2937',
              backdropFilter: 'blur(8px)',
              borderRadius: '12px',
              padding: '12px 20px',
              fontSize: '14px',
              fontWeight: '500',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
        <Suspense fallback={
          <div className="min-h-screen-dvh bg-gradient-to-br from-purple-900 via-blue-900 to-black text-white flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin text-4xl mb-4">⏳</div>
              <p className="text-white/70">Loading...</p>
            </div>
          </div>
        }>
          <Routes>
          {/* Public Routes */}
          <Route path="/" element={Capacitor.isNativePlatform() ? <MobileWelcomeScreen /> : <MarketingPreview />} />
          <Route path="/splash" element={<LandingPage />} /> {/* Splash screen moved to /splash */}
          <Route
            path="/auth"
            element={
              <PublicOnlyRoute redirectTo="/dashboard">
                <AuthPage />
              </PublicOnlyRoute>
            }
          />
          <Route path="/privacy" element={<PrivacyPolicyPage />} /> {/* Privacy Policy */}
          <Route path="/terms" element={<PrivacyPolicyPage />} /> {/* Terms (reuse privacy for now) */}
          <Route path="/pricing" element={<PricingPage />} />
          {import.meta.env.DEV && (
            <>
              <Route path="/test-profile" element={<TestProfileForm />} />
              <Route path="/test-scores" element={<TestScoreBreakdown />} />
              <Route path="/test-e2e" element={<TestE2EFlow />} />
              <Route path="/test-school-data" element={<TestSchoolData />} />
              <Route path="/update-strengths" element={<UpdateSchoolStrengths />} />
            </>
          )}

          {/* Profile Setup - Protected but standalone */}
          <Route
            path="/profile-setup"
            element={
              <ProtectedRoute requireProfileComplete={false}>
                <ProfileSetupPage />
              </ProtectedRoute>
            }
          />

          {/* Profile Enhancement - Optional detailed profile */}
          <Route
            path="/profile-enhance"
            element={
              <ProtectedRoute requireProfileComplete={false}>
                <ProfileEnhancementPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Routes - Wrapped in MainLayout */}
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="parent" element={<ParentDashboardPage />} />
            <Route path="explore" element={<ErrorBoundary><UnderclassmenExplorePage /></ErrorBoundary>} />
            <Route path="goals" element={<ErrorBoundary><GoalProgressPage /></ErrorBoundary>} />
            <Route path="goals/new" element={<ErrorBoundary><GoalSettingPage /></ErrorBoundary>} />
            <Route path="goals/:id" element={<ErrorBoundary><GoalDetailPage /></ErrorBoundary>} />
            <Route path="goals/progress" element={<ErrorBoundary><GoalProgressPage /></ErrorBoundary>} />
            <Route path="india-dashboard" element={<ErrorBoundary><IndiaStudentDashboard /></ErrorBoundary>} />
            <Route path="results" element={<ErrorBoundary><ResultsPage /></ErrorBoundary>} />
            <Route path="schools" element={<SchoolSearchPage />} />
            <Route path="schools/compare" element={<SchoolComparisonPage />} />
            <Route path="applications" element={<ApplicationsPage />} />
            <Route path="more" element={<MorePage />} />
            <Route path="essays" element={<ErrorBoundary><EssaysPage /></ErrorBoundary>} />
            <Route path="financial-aid" element={<FinancialAidPage />} />
            <Route path="scholarships" element={<ErrorBoundary><ScholarshipsPage /></ErrorBoundary>} />
            <Route path="recommendations" element={<RecommendationsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            {import.meta.env.DEV && (
              <Route path="test-modal" element={<TestModal />} />
            )}

            {/* Redirect any unmatched routes to dashboard */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
      </NetworkStatusProvider>
    </BrowserRouter>
  );
}

export default App;
