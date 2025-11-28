# Landing Page TDD Implementation Plan
**Date:** November 28, 2025
**Branch:** feature/landing-page
**Approach:** Test-Driven Development (RED → GREEN → REFACTOR)
**Quality Standard:** Top 1% Developer + Top 1% QA

---

## Executive Summary

**Goal:** Build a production-ready marketing landing page using strict TDD methodology.

**Philosophy:**
```
STOP and READ → AUDIT and VERIFY → ASK before CODING → Code with TDD
```

**Quality Gates:**
- ✅ 100% test coverage for all components
- ✅ No code written without failing test first
- ✅ Accessibility: WCAG 2.1 AA compliance
- ✅ Performance: Lighthouse score 90+ (all categories)
- ✅ Cross-browser: Chrome, Firefox, Safari, Edge
- ✅ Responsive: 320px - 1920px tested
- ✅ Zero regressions in existing app

---

## Phase 0: STOP and READ (Day 1 Morning - 2 hours)

**Before writing ANY code, we audit the existing codebase**

### Task 0.1: Audit Existing Routing
```bash
# Find all route definitions
grep -r "Route path" src/App.jsx src/routes/ src/main.jsx
```

**Questions to answer:**
- What is the current root route (`/`)?
- How is LandingPage.jsx currently used?
- Will changing routes break any existing flows?
- Are there any hardcoded navigation links to `/`?

**Document findings in:** `ROUTING_AUDIT.md`

---

### Task 0.2: Audit Existing Components
```bash
# Find components that might conflict
find src/components -name "*Landing*" -o -name "*Marketing*" -o -name "*Hero*"
```

**Questions to answer:**
- Do we have any existing marketing components?
- Are there naming conflicts?
- Can we reuse any existing components?

**Document findings in:** `COMPONENT_AUDIT.md`

---

### Task 0.3: Audit Styling System
```bash
# Check Tailwind config
cat tailwind.config.js

# Check for custom CSS classes
grep -r "class.*gradient" src/
```

**Questions to answer:**
- What gradient classes exist? (`gradient-bg`)
- What glass morphism classes exist? (`glass`)
- What animation classes exist? (`fade-in`, `slide-in-up`, etc.)
- Are there any custom marketing-specific styles?

**Document findings in:** `STYLING_AUDIT.md`

---

### Task 0.4: Audit Authentication Flow
```bash
# Check how auth works
cat src/contexts/AuthContext.jsx | grep -A 10 "signInAsGuest"
```

**Questions to answer:**
- How does guest mode work?
- What happens when user clicks "Get Started"?
- Do we need to modify auth flow?
- Where is session storage used?

**Document findings in:** `AUTH_FLOW_AUDIT.md`

---

## Phase 1: Test Setup & Infrastructure (Day 1 Afternoon - 3 hours)

### Task 1.1: Set Up Testing Environment

**Goal:** Ensure we can write and run tests for React components

**Step 1: Check existing test setup**
```bash
# Check if Jest/Vitest is configured
cat package.json | grep -A 5 "test"
cat vite.config.js | grep -i test

# Check for existing tests
find src -name "*.test.js" -o -name "*.test.jsx" -o -name "*.test.ts" -o -name "*.test.tsx"
```

**Step 2: Install testing dependencies (if needed)**
```bash
npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event vitest jsdom
```

**Step 3: Create test config**
```javascript
// vite.config.test.js or add to existing vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/test/',
      ]
    }
  }
})
```

**Step 4: Create test setup file**
```javascript
// src/test/setup.js
import { expect, afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import * as matchers from '@testing-library/jest-dom/matchers'

expect.extend(matchers)

// Cleanup after each test
afterEach(() => {
  cleanup()
})

// Mock window.matchMedia (for responsive tests)
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
})

// Mock IntersectionObserver (for scroll animations)
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  takeRecords() { return [] }
  unobserve() {}
}
```

**Step 5: Verify tests work**
```bash
# Create a simple smoke test
cat > src/test/smoke.test.js << 'EOF'
import { describe, it, expect } from 'vitest'

describe('Test Environment', () => {
  it('should run basic tests', () => {
    expect(1 + 1).toBe(2)
  })
})
EOF

# Run tests
npm test
```

**Expected Output:**
```
✓ src/test/smoke.test.js (1)
  ✓ Test Environment (1)
    ✓ should run basic tests

Test Files  1 passed (1)
Tests  1 passed (1)
```

**Quality Gate:** ✅ All tests pass before proceeding

---

### Task 1.2: Create Test Utilities

**Goal:** Reusable helpers for testing React components

**File:** `src/test/testUtils.jsx`

```javascript
import { render } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '../contexts/AuthContext'

/**
 * Custom render function that wraps components with necessary providers
 *
 * @param {ReactElement} ui - Component to render
 * @param {Object} options - Render options
 * @returns {Object} - Testing library render result
 */
export function renderWithProviders(ui, options = {}) {
  const {
    route = '/',
    authValue = {},
    ...renderOptions
  } = options

  // Set initial route
  window.history.pushState({}, 'Test page', route)

  const Wrapper = ({ children }) => (
    <BrowserRouter>
      <AuthProvider value={authValue}>
        {children}
      </AuthProvider>
    </BrowserRouter>
  )

  return render(ui, { wrapper: Wrapper, ...renderOptions })
}

/**
 * Wait for async updates (useful for testing loading states)
 */
export const waitForLoadingToFinish = () =>
  new Promise(resolve => setTimeout(resolve, 0))

// Re-export everything from testing-library
export * from '@testing-library/react'
export { default as userEvent } from '@testing-library/user-event'
```

**Test the test utilities:**
```javascript
// src/test/testUtils.test.jsx
import { describe, it, expect } from 'vitest'
import { renderWithProviders, screen } from './testUtils'

describe('Test Utilities', () => {
  it('should render components with providers', () => {
    const TestComponent = () => <div>Test Content</div>
    renderWithProviders(<TestComponent />)
    expect(screen.getByText('Test Content')).toBeInTheDocument()
  })
})
```

**Quality Gate:** ✅ Test utilities tests pass

---

## Phase 2: Component Development with TDD (Day 2-3 - 12 hours)

**We will build 8 components in order of dependency:**
1. MarketingNavbar (no dependencies)
2. HeroSection (no dependencies)
3. ValueCards (no dependencies)
4. HowItWorks (no dependencies)
5. AppPreview (no dependencies)
6. SocialProof (no dependencies)
7. FinalCTA (no dependencies)
8. MarketingFooter (no dependencies)
9. MarketingLandingPage (depends on all above)

**For EACH component, we follow this exact process:**

---

### Component Template: [ComponentName]

**Time Budget:** 1-1.5 hours per component

#### Step 1: RED - Write Failing Tests First (20 minutes)

**File:** `src/components/marketing/__tests__/[ComponentName].test.jsx`

**Test Categories:**
1. **Rendering Tests** - Component renders without crashing
2. **Content Tests** - All expected text/elements are present
3. **Interaction Tests** - User interactions work correctly
4. **Accessibility Tests** - ARIA labels, keyboard navigation
5. **Responsive Tests** - Mobile vs desktop rendering
6. **Edge Cases** - Missing props, error states

**Example Test Structure:**
```javascript
import { describe, it, expect, vi } from 'vitest'
import { renderWithProviders, screen, userEvent } from '../../../test/testUtils'
import ComponentName from '../ComponentName'

describe('ComponentName', () => {
  // 1. Rendering Tests
  describe('Rendering', () => {
    it('should render without crashing', () => {
      renderWithProviders(<ComponentName />)
      expect(screen.getByTestId('component-name')).toBeInTheDocument()
    })

    it('should render with correct structure', () => {
      const { container } = renderWithProviders(<ComponentName />)
      expect(container.firstChild).toHaveClass('expected-class')
    })
  })

  // 2. Content Tests
  describe('Content', () => {
    it('should display expected headline', () => {
      renderWithProviders(<ComponentName />)
      expect(screen.getByText('Expected Headline')).toBeInTheDocument()
    })

    it('should display all required elements', () => {
      renderWithProviders(<ComponentName />)
      expect(screen.getByRole('button')).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    })
  })

  // 3. Interaction Tests
  describe('Interactions', () => {
    it('should call onClick when button is clicked', async () => {
      const mockOnClick = vi.fn()
      const user = userEvent.setup()

      renderWithProviders(<ComponentName onClick={mockOnClick} />)
      const button = screen.getByRole('button')

      await user.click(button)
      expect(mockOnClick).toHaveBeenCalledTimes(1)
    })
  })

  // 4. Accessibility Tests
  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      renderWithProviders(<ComponentName />)
      const button = screen.getByRole('button')
      expect(button).toHaveAttribute('aria-label')
    })

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup()
      renderWithProviders(<ComponentName />)

      const button = screen.getByRole('button')
      button.focus()
      expect(button).toHaveFocus()

      await user.keyboard('{Enter}')
      // Assert expected behavior
    })

    it('should have proper heading hierarchy', () => {
      renderWithProviders(<ComponentName />)
      const h1 = screen.getByRole('heading', { level: 1 })
      expect(h1).toBeInTheDocument()
    })
  })

  // 5. Responsive Tests
  describe('Responsive Design', () => {
    it('should render mobile layout on small screens', () => {
      // Mock window.innerWidth
      global.innerWidth = 375
      global.dispatchEvent(new Event('resize'))

      renderWithProviders(<ComponentName />)
      const container = screen.getByTestId('component-name')
      expect(container).toHaveClass('expected-mobile-class')
    })

    it('should render desktop layout on large screens', () => {
      global.innerWidth = 1920
      global.dispatchEvent(new Event('resize'))

      renderWithProviders(<ComponentName />)
      const container = screen.getByTestId('component-name')
      expect(container).toHaveClass('expected-desktop-class')
    })
  })

  // 6. Edge Cases
  describe('Edge Cases', () => {
    it('should handle missing optional props gracefully', () => {
      renderWithProviders(<ComponentName />)
      expect(screen.getByTestId('component-name')).toBeInTheDocument()
    })

    it('should display error state when appropriate', () => {
      renderWithProviders(<ComponentName error="Test error" />)
      expect(screen.getByText('Test error')).toBeInTheDocument()
    })
  })
})
```

**Run tests - they should FAIL:**
```bash
npm test -- ComponentName.test.jsx
```

**Expected Output:**
```
❌ FAIL src/components/marketing/__tests__/ComponentName.test.jsx
  ● Cannot find module '../ComponentName' from 'ComponentName.test.jsx'
```

**Quality Gate:** ✅ Tests fail as expected (RED phase)

---

#### Step 2: GREEN - Write Minimal Code to Pass Tests (30 minutes)

**File:** `src/components/marketing/ComponentName.jsx`

**Start with minimal implementation:**
```javascript
import React from 'react';

const ComponentName = ({ onClick, error }) => {
  return (
    <div data-testid="component-name" className="expected-class">
      <h1>Expected Headline</h1>
      <button
        onClick={onClick}
        aria-label="Component button"
      >
        Click Me
      </button>
      {error && <div>{error}</div>}
    </div>
  );
};

export default ComponentName;
```

**Run tests - they should PASS:**
```bash
npm test -- ComponentName.test.jsx
```

**Expected Output:**
```
✓ src/components/marketing/__tests__/ComponentName.test.jsx (X)
  ✓ ComponentName (X)
    ✓ Rendering (2)
    ✓ Content (2)
    ✓ Interactions (1)
    ✓ Accessibility (3)
    ✓ Responsive Design (2)
    ✓ Edge Cases (2)

Test Files  1 passed (1)
Tests  12 passed (12)
```

**Quality Gate:** ✅ All tests pass (GREEN phase)

---

#### Step 3: REFACTOR - Improve Code Quality (20 minutes)

**Refactoring checklist:**
- [ ] Extract repeated logic into helper functions
- [ ] Add PropTypes or TypeScript types
- [ ] Optimize performance (React.memo if needed)
- [ ] Improve readability (meaningful variable names)
- [ ] Add JSDoc comments
- [ ] Ensure consistent styling patterns

**Example refactored component:**
```javascript
import React from 'react';
import PropTypes from 'prop-types';

/**
 * ComponentName - Description of what this component does
 *
 * @param {Function} onClick - Handler for button click
 * @param {string} error - Error message to display
 * @returns {JSX.Element}
 */
const ComponentName = ({ onClick, error }) => {
  const handleClick = () => {
    if (onClick) {
      onClick();
    }
  };

  return (
    <div
      data-testid="component-name"
      className="max-w-7xl mx-auto px-4 py-8"
    >
      <h1 className="text-4xl font-bold text-white mb-6">
        Expected Headline
      </h1>

      <button
        onClick={handleClick}
        aria-label="Component action button"
        className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:scale-105 transition-transform"
      >
        Click Me
      </button>

      {error && (
        <div
          role="alert"
          className="mt-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-white"
        >
          {error}
        </div>
      )}
    </div>
  );
};

ComponentName.propTypes = {
  onClick: PropTypes.func,
  error: PropTypes.string,
};

ComponentName.defaultProps = {
  onClick: null,
  error: null,
};

export default ComponentName;
```

**Run tests again - should still pass:**
```bash
npm test -- ComponentName.test.jsx
```

**Quality Gate:** ✅ Tests still pass after refactoring (REFACTOR phase complete)

---

### Specific Component Test Plans

Let me detail the test plan for each of the 8 components:

---

## Component 1: MarketingNavbar

**File:** `src/components/marketing/MarketingNavbar.jsx`

**Props:**
- `onLoginClick?: () => void` - Handler for login button

**Test Plan:**

```javascript
describe('MarketingNavbar', () => {
  describe('Rendering', () => {
    it('should render logo', () => {
      // Test: Logo "PathWiz" is visible
    })

    it('should render login button', () => {
      // Test: "Login" button is visible
    })

    it('should have fixed positioning', () => {
      // Test: Has "fixed" and "top-0" classes
    })

    it('should have glass morphism styling', () => {
      // Test: Has backdrop-blur and bg-white/10 classes
    })
  })

  describe('Interactions', () => {
    it('should call onLoginClick when login is clicked', async () => {
      // Test: Mock function is called on click
    })

    it('should navigate to login page if no handler provided', () => {
      // Test: Default navigation behavior
    })
  })

  describe('Accessibility', () => {
    it('should have navigation landmark', () => {
      // Test: <nav> element with role="navigation"
    })

    it('should have accessible button', () => {
      // Test: Login button has proper aria-label
    })
  })

  describe('Responsive', () => {
    it('should be full width on all screens', () => {
      // Test: Takes full width on mobile and desktop
    })
  })
})
```

**Success Criteria:**
- ✅ 8+ tests
- ✅ 100% code coverage
- ✅ All tests pass

---

## Component 2: HeroSection

**File:** `src/components/marketing/HeroSection.jsx`

**Props:**
- `onGetStarted: () => void` - Handler for CTA button (required)

**Test Plan:**

```javascript
describe('HeroSection', () => {
  describe('Rendering', () => {
    it('should render headline', () => {
      // Test: "Find Your Perfect College Match" is visible
    })

    it('should render subheadline', () => {
      // Test: Subheadline text is visible
    })

    it('should render CTA button', () => {
      // Test: "Try it for FREE 🚀" button is visible
    })

    it('should render trust badge', () => {
      // Test: "No credit card required" text is visible
    })

    it('should have gradient background', () => {
      // Test: Has "gradient-bg" class
    })

    it('should have proper spacing', () => {
      // Test: Min-height and padding classes
    })
  })

  describe('Interactions', () => {
    it('should call onGetStarted when CTA is clicked', async () => {
      // Test: Mock function is called
    })

    it('should show hover effect on CTA button', () => {
      // Test: hover:scale-105 class exists
    })
  })

  describe('Accessibility', () => {
    it('should have proper heading hierarchy', () => {
      // Test: h1 for main headline
    })

    it('should have descriptive button text', () => {
      // Test: Button text explains action
    })

    it('should be keyboard accessible', async () => {
      // Test: Tab navigation works, Enter triggers CTA
    })
  })

  describe('Animations', () => {
    it('should have fade-in animation on headline', () => {
      // Test: animate-fade-in class
    })

    it('should have slide-up animation on subheadline', () => {
      // Test: animate-slide-in-up class
    })

    it('should have bounce animation on CTA', () => {
      // Test: animate-bounce-in class
    })
  })

  describe('Edge Cases', () => {
    it('should throw error if onGetStarted is missing', () => {
      // Test: PropTypes validation
    })
  })
})
```

**Success Criteria:**
- ✅ 15+ tests
- ✅ 100% code coverage
- ✅ All tests pass

---

## Component 3: ValueCards

**File:** `src/components/marketing/ValueCards.jsx`

**Props:** None (static content)

**Test Plan:**

```javascript
describe('ValueCards', () => {
  describe('Rendering', () => {
    it('should render section heading', () => {
      // Test: "Why PathWiz?" heading
    })

    it('should render all 4 cards', () => {
      // Test: 4 card elements exist
    })

    it('should render Card 1: Goals', () => {
      // Test: Icon 🎯, title, description, highlights
    })

    it('should render Card 2: Fit', () => {
      // Test: Icon 🏆, title, description, highlights
    })

    it('should render Card 3: Financial', () => {
      // Test: Icon 💰, title, description, highlights
    })

    it('should render Card 4: vs Counselor', () => {
      // Test: Icon 💼, title, "$4K-$30K" text, highlights
    })

    it('should have glass morphism on cards', () => {
      // Test: Cards have "glass" class
    })
  })

  describe('Layout', () => {
    it('should use grid layout', () => {
      // Test: grid class exists
    })

    it('should be 1 column on mobile', () => {
      // Test: grid-cols-1 for mobile
    })

    it('should be 2 columns on tablet', () => {
      // Test: md:grid-cols-2
    })

    it('should be 4 columns on desktop', () => {
      // Test: lg:grid-cols-4
    })
  })

  describe('Interactions', () => {
    it('should have hover effect on cards', () => {
      // Test: hover:scale-105 transition
    })
  })

  describe('Accessibility', () => {
    it('should have semantic section element', () => {
      // Test: <section> with proper role
    })

    it('should have list structure for highlights', () => {
      // Test: <ul> and <li> elements
    })
  })

  describe('Content Accuracy', () => {
    it('should show correct private counselor pricing', () => {
      // Test: "$4,000-$30,000" or "$4K-$30K" in Card 4
    })

    it('should NOT show PathWiz pricing', () => {
      // Test: "$90" or "$89" should NOT appear
    })
  })
})
```

**Success Criteria:**
- ✅ 18+ tests
- ✅ 100% code coverage
- ✅ Content accuracy verified

---

## Component 4: HowItWorks

**Test Plan:** 12+ tests covering 3 steps, icons, responsive grid

## Component 5: AppPreview

**Test Plan:** 15+ tests covering screenshots, captions, carousel/grid

## Component 6: SocialProof

**Test Plan:** 18+ tests covering stats (1K users, 631.8% DAU/WAU, $2B scholarships, etc.), testimonials

## Component 7: FinalCTA

**Test Plan:** 10+ tests covering headline, CTA button, trust elements

## Component 8: MarketingFooter

**Test Plan:** 8+ tests covering links, copyright, responsive layout

---

## Phase 3: Integration Testing (Day 4 Morning - 3 hours)

### Task 3.1: MarketingLandingPage Integration Tests

**File:** `src/pages/__tests__/MarketingLandingPage.test.jsx`

```javascript
describe('MarketingLandingPage Integration', () => {
  describe('Full Page Rendering', () => {
    it('should render all sections in correct order', () => {
      // Test: Navbar → Hero → ValueCards → HowItWorks → AppPreview → SocialProof → FinalCTA → Footer
    })

    it('should scroll through entire page', () => {
      // Test: All sections are visible when scrolling
    })
  })

  describe('CTA Flow', () => {
    it('should navigate to splash when hero CTA is clicked', async () => {
      // Test: /splash route is called
    })

    it('should navigate to splash when final CTA is clicked', async () => {
      // Test: Both CTAs go to same place
    })

    it('should set session storage before navigation', () => {
      // Test: show_splash is set
    })
  })

  describe('Responsive Behavior', () => {
    it('should render mobile layout correctly', () => {
      // Test: All sections adapt to mobile
    })

    it('should render desktop layout correctly', () => {
      // Test: All sections use desktop layout
    })
  })

  describe('Performance', () => {
    it('should load in under 3 seconds', async () => {
      // Test: Component mounts quickly
    })

    it('should not cause memory leaks', () => {
      // Test: Cleanup after unmount
    })
  })
})
```

**Success Criteria:**
- ✅ 10+ integration tests
- ✅ Full user journey tested
- ✅ All tests pass

---

### Task 3.2: Routing Integration Tests

**File:** `src/__tests__/routing.test.jsx`

```javascript
describe('Routing Integration', () => {
  it('should show MarketingLandingPage on root route', () => {
    // Test: / → MarketingLandingPage
  })

  it('should show splash screen on /splash route', () => {
    // Test: /splash → LandingPage (splash)
  })

  it('should redirect after splash completes', () => {
    // Test: Splash → OnboardingModal → /profile-setup
  })

  it('should not break existing authenticated routes', () => {
    // Test: /dashboard, /results, etc. still work
  })
})
```

**Success Criteria:**
- ✅ Routing tests pass
- ✅ No regressions in existing routes

---

## Phase 4: Quality Assurance (Day 4 Afternoon - 4 hours)

### Task 4.1: Accessibility Audit

**Tool:** axe-core + manual testing

```bash
# Install axe
npm install --save-dev @axe-core/react
```

**Test:**
```javascript
// src/test/accessibility.test.jsx
import { axe, toHaveNoViolations } from 'jest-axe'
expect.extend(toHaveNoViolations)

describe('Accessibility', () => {
  it('should have no accessibility violations', async () => {
    const { container } = renderWithProviders(<MarketingLandingPage />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
```

**Manual Checklist:**
- [ ] Tab navigation works through entire page
- [ ] Screen reader announces all content correctly
- [ ] Color contrast meets WCAG AA (4.5:1)
- [ ] All images have alt text
- [ ] Focus indicators are visible
- [ ] No keyboard traps

**Quality Gate:** ✅ Zero accessibility violations

---

### Task 4.2: Cross-Browser Testing

**Browsers to test:**
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

**Test Matrix:**

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Layout | ✅ | ✅ | ✅ | ✅ |
| Animations | ✅ | ✅ | ✅ | ✅ |
| CTA Click | ✅ | ✅ | ✅ | ✅ |
| Responsive | ✅ | ✅ | ✅ | ✅ |
| Scroll | ✅ | ✅ | ✅ | ✅ |

**Quality Gate:** ✅ Works in all 4 browsers

---

### Task 4.3: Responsive Testing

**Devices to test:**
- Mobile: 320px, 375px, 414px
- Tablet: 768px, 1024px
- Desktop: 1280px, 1440px, 1920px

**Test Checklist:**
- [ ] Text is readable at all sizes
- [ ] Images scale properly
- [ ] Cards stack correctly on mobile
- [ ] CTA buttons are tappable (min 44x44px)
- [ ] No horizontal scroll
- [ ] Navigation is accessible

**Quality Gate:** ✅ Works on all screen sizes

---

### Task 4.4: Performance Testing

**Tool:** Lighthouse CI

```bash
# Install Lighthouse CI
npm install --save-dev @lhci/cli

# Create config
cat > lighthouserc.js << 'EOF'
module.exports = {
  ci: {
    collect: {
      url: ['http://localhost:3000/'],
      numberOfRuns: 3,
    },
    assert: {
      preset: 'lighthouse:recommended',
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 0.9 }],
      },
    },
  },
}
EOF

# Run Lighthouse
npm run build
npx lhci autorun
```

**Quality Gate:** ✅ All Lighthouse scores ≥ 90

---

### Task 4.5: Security Testing

**Checklist:**
- [ ] No console.log with sensitive data
- [ ] No exposed API keys in client code
- [ ] XSS protection (React escapes by default)
- [ ] CSRF tokens for forms (if applicable)
- [ ] HTTPS only (production)
- [ ] Content Security Policy headers

**Quality Gate:** ✅ No security vulnerabilities

---

## Phase 5: Documentation & Handoff (Day 5 Morning - 2 hours)

### Task 5.1: Component Documentation

**For each component, create:**

```markdown
# ComponentName

## Purpose
Brief description of what this component does.

## Props
| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| propName | string | Yes | - | What it does |

## Usage
\`\`\`jsx
import ComponentName from './ComponentName'

<ComponentName propName="value" />
\`\`\`

## Accessibility
- Keyboard navigation: Tab, Enter
- ARIA labels: ...
- Screen reader: ...

## Tests
- Location: `src/components/marketing/__tests__/ComponentName.test.jsx`
- Coverage: 100%
- Tests: 12 passing

## Related Components
- Uses: ...
- Used by: ...
```

---

### Task 5.2: Testing Documentation

**Create:** `TESTING_GUIDE.md`

```markdown
# Landing Page Testing Guide

## Running Tests

### All Tests
\`\`\`bash
npm test
\`\`\`

### Single Component
\`\`\`bash
npm test -- HeroSection.test.jsx
\`\`\`

### Watch Mode
\`\`\`bash
npm test -- --watch
\`\`\`

### Coverage Report
\`\`\`bash
npm test -- --coverage
\`\`\`

## Test Structure
- Unit tests: Individual components
- Integration tests: Full page flow
- Accessibility tests: axe-core
- Performance tests: Lighthouse CI

## Quality Gates
✅ 100% test coverage
✅ 0 accessibility violations
✅ Lighthouse scores ≥ 90
✅ Works in Chrome, Firefox, Safari, Edge
✅ Responsive 320px - 1920px

## Troubleshooting
[Common issues and solutions]
```

---

## Phase 6: Deployment Checklist (Day 5 Afternoon - 2 hours)

### Task 6.1: Pre-Deploy Checklist

```markdown
## Code Quality
- [ ] All tests pass (npm test)
- [ ] 100% test coverage
- [ ] No console.log statements
- [ ] No TODOs in code
- [ ] Code reviewed (self or peer)

## Functionality
- [ ] Marketing landing page renders
- [ ] CTA navigates to splash
- [ ] Splash screen still works
- [ ] Existing routes not broken
- [ ] Mobile responsive
- [ ] Desktop responsive

## Performance
- [ ] Lighthouse Performance ≥ 90
- [ ] Lighthouse Accessibility ≥ 90
- [ ] Lighthouse Best Practices ≥ 90
- [ ] Lighthouse SEO ≥ 90
- [ ] No memory leaks
- [ ] Fast page load (<3s)

## Accessibility
- [ ] 0 axe violations
- [ ] Keyboard navigation works
- [ ] Screen reader compatible
- [ ] Color contrast ≥ 4.5:1

## Browser Testing
- [ ] Chrome works
- [ ] Firefox works
- [ ] Safari works
- [ ] Edge works

## Responsive Testing
- [ ] Mobile 320px-414px works
- [ ] Tablet 768px-1024px works
- [ ] Desktop 1280px+ works

## Security
- [ ] No exposed secrets
- [ ] XSS protection verified
- [ ] HTTPS only

## Documentation
- [ ] Component docs complete
- [ ] Testing guide updated
- [ ] README updated
- [ ] CHANGELOG updated
```

---

### Task 6.2: Rollback Plan

**If issues arise after deploy:**

```bash
# Immediate rollback
git revert HEAD
git push origin feature/landing-page

# Or hide behind feature flag
localStorage.setItem('enable_marketing_landing', 'false')
```

**Monitoring:**
- Watch error logs for 24 hours
- Monitor analytics for bounce rate
- Check user feedback channels

---

## Quality Metrics Summary

**Code Coverage Target:**
```
Statements   : 100%
Branches     : 100%
Functions    : 100%
Lines        : 100%
```

**Test Counts:**
- MarketingNavbar: 8 tests
- HeroSection: 15 tests
- ValueCards: 18 tests
- HowItWorks: 12 tests
- AppPreview: 15 tests
- SocialProof: 18 tests
- FinalCTA: 10 tests
- MarketingFooter: 8 tests
- Integration: 10 tests
- **Total: 114+ tests**

**Performance Targets:**
- Lighthouse Performance: ≥ 90
- Lighthouse Accessibility: ≥ 90
- Lighthouse Best Practices: ≥ 90
- Lighthouse SEO: ≥ 90
- First Contentful Paint: < 1.8s
- Time to Interactive: < 3.9s

**Accessibility Targets:**
- WCAG 2.1 Level AA compliance
- 0 axe violations
- Keyboard navigation: 100%
- Screen reader compatible: 100%

---

## Timeline Summary

**Day 1 (8 hours):**
- Morning: Audit (2h)
- Afternoon: Test setup (3h)
- Evening: Component 1-2 (3h)

**Day 2 (8 hours):**
- Components 3-5 with TDD (8h)

**Day 3 (8 hours):**
- Components 6-8 with TDD (6h)
- Integration component (2h)

**Day 4 (8 hours):**
- Morning: Integration tests (3h)
- Afternoon: QA (4h)
- Evening: Bug fixes (1h)

**Day 5 (4 hours):**
- Morning: Documentation (2h)
- Afternoon: Deploy prep (2h)

**Total: 36 hours (4.5 days)**

---

## Success Criteria

**Must Have:**
- ✅ 100% test coverage
- ✅ 114+ tests passing
- ✅ 0 accessibility violations
- ✅ Lighthouse scores ≥ 90
- ✅ Works in 4 browsers
- ✅ Responsive 320px-1920px
- ✅ Zero regressions

**Nice to Have:**
- 🎯 Animation polish
- 🎯 SEO optimization
- 🎯 Analytics integration
- 🎯 A/B testing hooks

---

## Next Steps After This Plan

1. **Review this plan** - Any questions or concerns?
2. **Start Phase 0** - STOP and READ existing code
3. **Set up tests** - Phase 1
4. **Build with TDD** - Phase 2-3
5. **QA rigorously** - Phase 4
6. **Document everything** - Phase 5
7. **Deploy confidently** - Phase 6

**Ready to start?**
