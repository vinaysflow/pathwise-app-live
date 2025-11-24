# PathWiz Landing Page - Implementation Plan

## Overview
Build a compelling, modular landing page that integrates seamlessly with the existing PathWiz application.

---

## Architecture

### File Structure
```
src/
├── pages/
│   ├── LandingPage.jsx          # Main landing page (NEW)
│   └── Dashboard.jsx             # Existing app entry
├── components/
│   ├── landing/                  # NEW - All landing page components
│   │   ├── LandingHeader.jsx
│   │   ├── HeroSection.jsx
│   │   ├── ValuePropsSection.jsx
│   │   ├── HowItWorksSection.jsx
│   │   ├── FeaturesSection.jsx
│   │   ├── StatsSection.jsx
│   │   ├── CTASection.jsx
│   │   └── LandingFooter.jsx
│   ├── auth/                     # NEW - Auth components
│   │   ├── SignUpModal.jsx
│   │   └── SignInModal.jsx
│   └── [existing components]
├── hooks/
│   └── useLandingAnimation.js    # NEW - Optional animations
└── styles/
    └── landing.css               # NEW - Landing-specific styles
```

---

## Component Specifications

### 1. LandingPage.jsx (Container)
**Purpose:** Main landing page container
**Props:** None
**State:** Modal visibility (sign up/sign in)
**Integration:** Routes to `/` when user not authenticated

### 2. LandingHeader.jsx
**Purpose:** Navigation header with logo and sign-in
**Features:**
- PathWiz logo (left)
- "Sign In" button (right)
- Sticky header on scroll
- Mobile responsive

### 3. HeroSection.jsx
**Purpose:** Above-the-fold hero with main CTA
**Features:**
- Compelling headline
- Subheadline with value prop
- Primary CTA button ("Get Started Free")
- Dashboard preview image/animation
- Gradient background

### 4. ValuePropsSection.jsx
**Purpose:** 4 key value propositions
**Features:**
- Icon + Title + Description cards
- Grid layout (2x2 on desktop, stacked on mobile)
- Icons: Target, Dollar, Chart, Checklist

### 5. HowItWorksSection.jsx
**Purpose:** Simple 3-step process
**Features:**
- Step 1: Build Profile
- Step 2: Get Matched
- Step 3: Apply Confidently
- Visual connectors between steps

### 6. FeaturesSection.jsx
**Purpose:** Detailed feature showcase
**Features:**
- Feature cards with screenshots
- Alternating layout (image left/right)
- Key features:
  - Smart Matching
  - Admission Probabilities
  - Financial Aid Insights
  - Portfolio Balancing

### 7. StatsSection.jsx
**Purpose:** Social proof with numbers
**Features:**
- 1,000+ Schools
- 100% Data Coverage
- [Future: Students Helped]
- Trust indicators

### 8. CTASection.jsx
**Purpose:** Final call to action
**Features:**
- Strong headline
- Prominent CTA button
- Subtle background

### 9. LandingFooter.jsx
**Purpose:** Footer with links
**Features:**
- Product links
- Legal links (Privacy, Terms)
- Contact info
- Copyright

---

## Authentication Integration

### Flow Options

#### Option A: Modal-Based (Recommended)
```
Landing Page → [Get Started] → Sign Up Modal Opens
                                ↓
                           User Signs Up
                                ↓
                        Profile Onboarding
                                ↓
                            Dashboard
```

#### Option B: Separate Pages
```
Landing Page → [Get Started] → /signup Page
                                    ↓
                               User Signs Up
                                    ↓
                            Profile Onboarding
                                    ↓
                                Dashboard
```

**Recommendation:** Option A (Modal) for better UX and less context switching.

---

## Routing Strategy

### New Routes
```javascript
// Routes configuration
const routes = [
  // Landing (unauthenticated)
  { path: '/', element: <LandingPage />, public: true },

  // Auth pages (if using Option B)
  { path: '/signup', element: <SignUpPage />, public: true },
  { path: '/signin', element: <SignInPage />, public: true },

  // App (authenticated)
  { path: '/dashboard', element: <Dashboard />, protected: true },
  { path: '/profile', element: <ProfilePage />, protected: true },
  { path: '/schools', element: <SchoolSearchPage />, protected: true },
  // ... existing routes
];
```

### Route Protection
```javascript
// ProtectedRoute wrapper
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/" />;

  return children;
}

// PublicRoute wrapper (redirect if already authenticated)
function PublicRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingSpinner />;
  if (user) return <Navigate to="/dashboard" />;

  return children;
}
```

---

## Design System

### Color Palette
```css
:root {
  /* Primary */
  --primary-50: #EFF6FF;
  --primary-100: #DBEAFE;
  --primary-500: #3B82F6;
  --primary-600: #2563EB;
  --primary-700: #1D4ED8;

  /* Accent */
  --accent-500: #10B981;
  --accent-600: #059669;

  /* Neutral */
  --gray-50: #F9FAFB;
  --gray-100: #F3F4F6;
  --gray-600: #4B5563;
  --gray-900: #111827;

  /* Semantic */
  --success: #10B981;
  --warning: #F59E0B;
  --error: #EF4444;
}
```

### Typography Scale
```css
:root {
  /* Display */
  --text-display: 3.75rem; /* 60px */
  --text-h1: 3rem;         /* 48px */
  --text-h2: 2.25rem;      /* 36px */
  --text-h3: 1.875rem;     /* 30px */
  --text-h4: 1.5rem;       /* 24px */

  /* Body */
  --text-lg: 1.125rem;     /* 18px */
  --text-base: 1rem;       /* 16px */
  --text-sm: 0.875rem;     /* 14px */
  --text-xs: 0.75rem;      /* 12px */

  /* Line Heights */
  --leading-tight: 1.25;
  --leading-normal: 1.5;
  --leading-relaxed: 1.75;
}
```

### Spacing System
```css
:root {
  --spacing-1: 0.25rem;   /* 4px */
  --spacing-2: 0.5rem;    /* 8px */
  --spacing-3: 0.75rem;   /* 12px */
  --spacing-4: 1rem;      /* 16px */
  --spacing-6: 1.5rem;    /* 24px */
  --spacing-8: 2rem;      /* 32px */
  --spacing-12: 3rem;     /* 48px */
  --spacing-16: 4rem;     /* 64px */
  --spacing-24: 6rem;     /* 96px */
  --spacing-32: 8rem;     /* 128px */
}
```

### Component Styles

#### Buttons
```css
/* Primary CTA */
.btn-primary {
  background: var(--primary-600);
  color: white;
  padding: 1rem 2rem;
  border-radius: 0.5rem;
  font-weight: 600;
  font-size: 1.125rem;
  transition: all 0.2s;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.btn-primary:hover {
  background: var(--primary-700);
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.15);
}

/* Secondary */
.btn-secondary {
  background: transparent;
  color: var(--primary-600);
  border: 2px solid var(--primary-600);
  padding: 0.875rem 1.75rem;
  border-radius: 0.5rem;
  font-weight: 600;
}
```

#### Cards
```css
.feature-card {
  background: white;
  border-radius: 1rem;
  padding: 2rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.3s;
}

.feature-card:hover {
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
  transform: translateY(-4px);
}
```

---

## Content Copy

### Hero Section
**Headline:** "Find Your Perfect College Match"
**Subheadline:** "Data-driven recommendations, real admission probabilities, and financial clarity—all in one place"
**CTA:** "Get Started Free"

### Value Props
1. **Smart Matching**
   - Icon: 🎯
   - "Discover colleges that fit your profile with AI-powered matching"

2. **Financial Clarity**
   - Icon: 💰
   - "See real costs and scholarship opportunities before you apply"

3. **Know Your Chances**
   - Icon: 📊
   - "Get realistic admission probabilities based on your academics"

4. **Stay Organized**
   - Icon: ✅
   - "Track applications, essays, and deadlines in one hub"

### Stats
- "1,000+ Schools" - "Comprehensive database"
- "100% Data Coverage" - "Complete GPA and admission data"
- "Smart Algorithms" - "Data-driven recommendations"
- "100% Free" - "No hidden fees or paywalls"

---

## Technical Implementation

### Dependencies (Already in project)
- React Router (routing)
- Supabase (authentication)
- Tailwind CSS or existing styles
- React hooks for state management

### New Dependencies (Optional)
- `framer-motion` - For smooth animations
- `react-intersection-observer` - For scroll animations
- `react-icons` - For consistent icons

### Performance Considerations
1. **Lazy Loading:** Load components below fold lazily
2. **Image Optimization:** Use WebP format, lazy load images
3. **Code Splitting:** Separate landing page bundle
4. **Critical CSS:** Inline above-fold styles

---

## Integration Steps

### Phase 1: Setup (Day 1)
1. Create folder structure
2. Set up routing with public/protected routes
3. Create base components (empty shells)
4. Test navigation flow

### Phase 2: Build Components (Day 2-3)
1. Build LandingHeader
2. Build HeroSection
3. Build ValuePropsSection
4. Build HowItWorksSection
5. Build FeaturesSection
6. Build StatsSection
7. Build CTASection
8. Build LandingFooter

### Phase 3: Authentication Integration (Day 4)
1. Create SignUpModal/SignInModal
2. Connect to Supabase auth
3. Test sign-up flow
4. Test sign-in flow
5. Test redirect to dashboard

### Phase 4: Polish (Day 5)
1. Add animations
2. Responsive design testing
3. Performance optimization
4. Accessibility audit
5. Cross-browser testing

### Phase 5: Deploy
1. Test production build
2. Deploy to hosting
3. Set up analytics (optional)
4. Monitor performance

---

## Success Metrics

### Key Metrics to Track
1. **Visitor Engagement**
   - Time on landing page
   - Scroll depth
   - CTA click rate

2. **Conversion**
   - Sign-up rate
   - Sign-up to profile completion
   - Profile to first match

3. **Technical**
   - Page load time (<3s)
   - Mobile responsiveness
   - Accessibility score (>90)

---

## Future Enhancements (Post-Launch)

### Phase 2 Features
- Video demo or walkthrough
- Interactive demo (no sign-up required)
- Testimonials/social proof
- Blog or resources section
- FAQ section

### Marketing Integration
- Email capture form
- Waitlist functionality
- Referral program
- A/B testing framework

---

## Risk Mitigation

### Potential Issues
1. **Auth Flow Complexity**
   - Solution: Keep it simple, use modals, test thoroughly

2. **Mobile Experience**
   - Solution: Mobile-first design, test on real devices

3. **Performance**
   - Solution: Lazy loading, code splitting, optimize images

4. **User Confusion**
   - Solution: Clear CTAs, simple navigation, onboarding flow

---

## Next Steps

1. ✅ Review and approve plan
2. Create folder structure
3. Build base components
4. Integrate with existing app
5. Test and iterate
6. Deploy

---

**Estimated Timeline:** 5-7 days
**Priority:** High (User acquisition blocker)
**Status:** Planning Complete, Ready to Build
