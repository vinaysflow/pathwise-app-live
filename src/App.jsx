import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Toaster } from 'react-hot-toast';

// Layout
import MainLayout from './components/layout/MainLayout';

// Auth Components
import ProtectedRoute from './components/auth/ProtectedRoute';

// Pages
import LandingPage from './pages/LandingPage';
import MarketingPreview from './pages/MarketingPreview'; // NEW: Complete marketing landing page
import AuthPage from './pages/AuthPage';
import ProfileSetupPage from './pages/QuickProfilePage'; // Lightweight 6-field quick profile
import ProfileEnhancementPage from './pages/ProfileSetupPageEnhanced'; // Optional enhanced profile with ECAs
import DashboardPage from './pages/DashboardPage';
import SchoolSearchPage from './pages/SchoolSearchPage';
import ApplicationsPage from './pages/ApplicationsPage';
import EssaysPage from './pages/EssaysPage';
import FinancialAidPage from './pages/FinancialAidPage';
import ScholarshipsPage from './pages/ScholarshipsPage';
import RecommendationsPage from './pages/RecommendationsPage';
import SettingsPage from './pages/SettingsPage';
import MorePage from './pages/MorePage';
import TestModal from './pages/TestModal';
import ResultsPage from './pages/ResultsPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TestProfileForm from './pages/TestProfileForm';
import TestScoreBreakdown from './pages/TestScoreBreakdown';
import TestE2EFlow from './pages/TestE2EFlow';
import TestSchoolData from './pages/TestSchoolData';
import UpdateSchoolStrengths from './pages/UpdateSchoolStrengths';
import { MarketConfig } from './config/market';
import ParentDashboardPage from './pages/ParentDashboardPage';
import UnderclassmenExplorePage from './pages/UnderclassmenExplorePage';

/**
 * Main App Component
 *
 * Sets up routing, authentication, and layout structure
 * Integrates all 50 modular components into a working application
 */

function App() {
  // Helpful debug in staging builds (does not affect UI/behavior).
  // eslint-disable-next-line no-console
  console.log('🌍 MarketConfig:', { market: MarketConfig.market });

  return (
    <BrowserRouter>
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
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<MarketingPreview />} /> {/* INVESTOR-READY: Marketing page is now home */}
          <Route path="/splash" element={<LandingPage />} /> {/* Splash screen moved to /splash */}
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} /> {/* Privacy Policy */}
          <Route path="/terms" element={<PrivacyPolicyPage />} /> {/* Terms (reuse privacy for now) */}
          <Route path="/test-profile" element={<TestProfileForm />} />
          <Route path="/test-scores" element={<TestScoreBreakdown />} />
          <Route path="/test-e2e" element={<TestE2EFlow />} />
          <Route path="/test-school-data" element={<TestSchoolData />} />
          <Route path="/update-strengths" element={<UpdateSchoolStrengths />} />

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
            <Route path="explore" element={<UnderclassmenExplorePage />} />
            <Route path="results" element={<ResultsPage />} />
            <Route path="schools" element={<SchoolSearchPage />} />
            <Route path="applications" element={<ApplicationsPage />} />
            <Route path="more" element={<MorePage />} />
            <Route path="essays" element={<EssaysPage />} />
            <Route path="financial-aid" element={<FinancialAidPage />} />
            <Route path="scholarships" element={<ScholarshipsPage />} />
            <Route path="recommendations" element={<RecommendationsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="test-modal" element={<TestModal />} />

            {/* Redirect any unmatched routes to dashboard */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
