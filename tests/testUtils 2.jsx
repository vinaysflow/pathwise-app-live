/**
 * Test Utilities
 *
 * Enhanced testing utilities for landing page TDD implementation.
 * Provides renderWithProviders and custom matchers.
 */

import React from 'react';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../src/contexts/AuthContext';
import { vi } from 'vitest';

/**
 * Render component with all required providers
 *
 * @param {ReactElement} ui - Component to render
 * @param {Object} options - Render options
 * @param {string} options.route - Initial route (default: '/')
 * @param {Object} options.authValue - Mock auth context values
 * @param {Object} options.renderOptions - Additional @testing-library/react options
 * @returns {RenderResult} Testing library render result
 *
 * @example
 * renderWithProviders(<MyComponent />, {
 *   route: '/dashboard',
 *   authValue: { user: mockUser, isGuest: false }
 * });
 */
export function renderWithProviders(ui, options = {}) {
  const {
    route = '/',
    authValue = {},
    ...renderOptions
  } = options;

  // Set initial route
  window.history.pushState({}, 'Test page', route);

  // Default auth context values
  const defaultAuthValue = {
    user: null,
    profile: null,
    userRole: null,
    session: null,
    loading: false,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    setRole: vi.fn(),
    signInAsGuest: vi.fn(),
    isGuest: false,
    ...authValue,
  };

  // Create wrapper with all providers
  function Wrapper({ children }) {
    return (
      <BrowserRouter>
        <AuthProvider value={defaultAuthValue}>
          {children}
        </AuthProvider>
      </BrowserRouter>
    );
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}

/**
 * Mock useNavigate hook
 *
 * @returns {Function} Mock navigate function
 *
 * @example
 * const mockNavigate = mockUseNavigate();
 * // In test: expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
 */
export function mockUseNavigate() {
  const navigate = vi.fn();
  vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
      ...actual,
      useNavigate: () => navigate,
    };
  });
  return navigate;
}

/**
 * Create mock user object
 *
 * @param {Object} overrides - Properties to override
 * @returns {Object} Mock user object
 *
 * @example
 * const guestUser = createMockUser({ isGuest: true, role: 'student' });
 */
export function createMockUser(overrides = {}) {
  return {
    id: 'test-user-id',
    email: 'test@example.com',
    role: 'student',
    isGuest: false,
    ...overrides,
  };
}

/**
 * Create mock profile object
 *
 * @param {Object} overrides - Properties to override
 * @returns {Object} Mock profile object
 *
 * @example
 * const profile = createMockProfile({ gpa: 3.8, sat: 1400 });
 */
export function createMockProfile(overrides = {}) {
  return {
    id: 'test-profile-id',
    userId: 'test-user-id',
    graduationYear: 2025,
    gpa: 3.5,
    sat: 1200,
    act: null,
    stateCode: 'CA',
    ...overrides,
  };
}

/**
 * Wait for animations to complete
 *
 * @param {number} duration - Duration in milliseconds (default: 1000ms)
 * @returns {Promise} Promise that resolves after duration
 *
 * @example
 * await waitForAnimation(500);
 * expect(screen.getByTestId('card')).toHaveClass('opacity-100');
 */
export function waitForAnimation(duration = 1000) {
  return new Promise(resolve => setTimeout(resolve, duration));
}

/**
 * Simulate viewport resize
 *
 * @param {number} width - Viewport width
 * @param {number} height - Viewport height
 *
 * @example
 * resizeViewport(375, 667);  // iPhone SE
 * expect(screen.getByTestId('mobile-menu')).toBeInTheDocument();
 */
export function resizeViewport(width, height = 800) {
  global.innerWidth = width;
  global.innerHeight = height;
  global.dispatchEvent(new Event('resize'));
}

/**
 * Common viewport sizes for responsive testing
 */
export const VIEWPORTS = {
  mobile: { width: 375, height: 667 },    // iPhone SE
  mobileLarge: { width: 414, height: 896 }, // iPhone 11 Pro Max
  tablet: { width: 768, height: 1024 },   // iPad
  desktop: { width: 1280, height: 800 },  // Desktop
  desktopLarge: { width: 1920, height: 1080 }, // Full HD
};

/**
 * Mock IntersectionObserver entries
 *
 * @param {boolean} isIntersecting - Whether element is intersecting
 * @returns {Object} Mock IntersectionObserver entry
 */
export function createIntersectionObserverEntry(isIntersecting = true) {
  return {
    isIntersecting,
    intersectionRatio: isIntersecting ? 1 : 0,
    target: document.createElement('div'),
    boundingClientRect: {},
    intersectionRect: {},
    rootBounds: {},
    time: Date.now(),
  };
}

/**
 * Custom matcher: toHaveAccessibleName
 *
 * Checks if element has accessible name (aria-label, aria-labelledby, or text content)
 *
 * @example
 * expect(button).toHaveAccessibleName('Submit');
 */
export function toHaveAccessibleName(element, expectedName) {
  const accessibleName =
    element.getAttribute('aria-label') ||
    element.textContent ||
    '';

  const pass = accessibleName === expectedName;

  return {
    pass,
    message: () =>
      pass
        ? `Expected element not to have accessible name "${expectedName}"`
        : `Expected element to have accessible name "${expectedName}", but got "${accessibleName}"`,
  };
}

/**
 * Custom matcher: toHaveMinimumTouchTarget
 *
 * Checks if element meets WCAG 44px minimum touch target size
 *
 * @example
 * expect(button).toHaveMinimumTouchTarget();
 */
export function toHaveMinimumTouchTarget(element) {
  const rect = element.getBoundingClientRect();
  const width = rect.width;
  const height = rect.height;
  const minSize = 44;

  const pass = width >= minSize && height >= minSize;

  return {
    pass,
    message: () =>
      pass
        ? `Expected element not to have minimum touch target size (44px x 44px)`
        : `Expected element to have minimum touch target size (44px x 44px), but got ${width}px x ${height}px`,
  };
}

/**
 * Setup custom matchers
 * Call this in test setup file to enable custom matchers
 */
export function setupCustomMatchers(expect) {
  expect.extend({
    toHaveAccessibleName,
    toHaveMinimumTouchTarget,
  });
}

export default {
  renderWithProviders,
  mockUseNavigate,
  createMockUser,
  createMockProfile,
  waitForAnimation,
  resizeViewport,
  VIEWPORTS,
  createIntersectionObserverEntry,
  setupCustomMatchers,
};
