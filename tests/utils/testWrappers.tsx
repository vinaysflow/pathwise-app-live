/**
 * Test Wrapper Utilities
 *
 * Provides wrapper components for testing components that require context providers.
 *
 * Usage:
 * ```typescript
 * import { renderWithAuth } from '../utils/testWrappers';
 *
 * test('my test', () => {
 *   renderWithAuth(<MyComponent />);
 * });
 * ```
 */

import React from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../src/contexts/AuthContext';

/**
 * Renders a component with AuthProvider wrapper
 *
 * Use this for components that use useAuth() hook
 */
export function renderWithAuth(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <AuthProvider>
      {children}
    </AuthProvider>
  );

  return render(ui, { wrapper: Wrapper, ...options });
}

/**
 * Renders a component with AuthProvider + MemoryRouter wrapper
 *
 * Use this for components that use both useAuth() and React Router hooks
 */
export function renderWithAuthAndRouter(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <MemoryRouter>
      <AuthProvider>
        {children}
      </AuthProvider>
    </MemoryRouter>
  );

  return render(ui, { wrapper: Wrapper, ...options });
}

/**
 * Simple router wrapper (no auth)
 *
 * Use this for components that only need routing
 */
export function renderWithRouter(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <MemoryRouter>
      {children}
    </MemoryRouter>
  );

  return render(ui, { wrapper: Wrapper, ...options });
}
