import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Analytics } from '../../services/analytics';

const PAGE_NAMES: Record<string, string> = {
  '/': 'Landing',
  '/splash': 'Splash',
  '/auth': 'Auth',
  '/privacy': 'Privacy Policy',
  '/terms': 'Terms',
  '/pricing': 'Pricing',
  '/profile-setup': 'Profile Setup',
  '/profile-enhance': 'Profile Enhanced',
  '/dashboard': 'Dashboard',
  '/parent': 'Parent Dashboard',
  '/explore': 'Underclassmen Explore',
  '/goals': 'Goal Progress',
  '/goals/new': 'Goal Setting',
  '/goals/progress': 'Goal Progress',
  '/india-dashboard': 'India Dashboard',
  '/results': 'Results / College Match',
  '/schools': 'School Search',
  '/schools/compare': 'School Comparison',
  '/applications': 'Applications',
  '/more': 'More',
  '/essays': 'Essays',
  '/financial-aid': 'Financial Aid',
  '/scholarships': 'Scholarships',
  '/recommendations': 'Recommendations',
  '/settings': 'Settings',
};

export function PageTracker() {
  const location = useLocation();

  useEffect(() => {
    const pageName = PAGE_NAMES[location.pathname] || location.pathname;
    Analytics.page(pageName, {
      path: location.pathname,
      search: location.search,
      hash: location.hash,
    });
  }, [location.pathname]);

  return null;
}
