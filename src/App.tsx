import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';

// Auth pages
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';

// Main app pages
import DashboardPage from './pages/DashboardPage';
import SchoolSearchPage from './pages/SchoolSearchPage';
import ScholarshipsPage from './pages/ScholarshipsPage';
import ApplicationsPage from './pages/ApplicationsPage';
import EssaysPage from './pages/EssaysPage';
import FinancialAidPage from './pages/FinancialAidPage';
import RecommendationsPage from './pages/RecommendationsPage';
import SettingsPage from './pages/SettingsPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';

// Layouts
import MainLayout from './components/layout/MainLayout';

// Protected Route wrapper
import ProtectedRoute from './components/auth/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />

          {/* Protected routes with layout */}
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="schools" element={<SchoolSearchPage />} />
            <Route path="scholarships" element={<ScholarshipsPage />} />
            <Route path="applications" element={<ApplicationsPage />} />
            <Route path="essays" element={<EssaysPage />} />
            <Route path="financial-aid" element={<FinancialAidPage />} />
            <Route path="recommendations" element={<RecommendationsPage />} />
            <Route path="settings" element={<SettingsPage />} />

            {/* Redirect unmatched protected routes to dashboard */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
