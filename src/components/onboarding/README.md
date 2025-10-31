# Onboarding Components

User onboarding flow components for PathWise.

## Components

### 1. RoleSelector

First user interaction after compliance screens. Allows users to identify their role (Student/Parent/Counselor) and optionally join the beta waitlist.

**Features:**
- Beta waitlist signup form with email validation
- Three role selection options with icons and descriptions
- Loading states for async operations
- Optional toast notifications and analytics tracking
- Responsive gradient design
- Keyboard accessibility (Enter key submission)
- Success/error state handling

**Usage:**

```tsx
import { RoleSelector } from '@/components/onboarding';

function App() {
  const [userRole, setUserRole] = useState('');

  const handleRoleSelect = (role) => {
    setUserRole(role);
    // Navigate to next step
    navigateToProfileSetup();
  };

  return (
    <RoleSelector
      onRoleSelect={handleRoleSelect}
      showToast={(message, type) => toast(message, { type })}
      trackEvent={(event, params) => gtag('event', event, params)}
    />
  );
}
```

**Props:**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `onRoleSelect` | `(role: UserRole) => void` | Yes | Callback when user selects a role |
| `onWaitlistSubmit` | `(email: string) => Promise<void>` | No | Custom waitlist submission handler. If not provided, uses default Web3Forms integration |
| `showToast` | `(message: string, type: 'success' \| 'error' \| 'info') => void` | No | Toast notification callback |
| `trackEvent` | `(event: string, params?: Record<string, unknown>) => void` | No | Analytics tracking callback |

**Role Types:**

```tsx
type UserRole = 'student' | 'parent' | 'counselor';
```

**Constants:**

```tsx
import { ROLE_OPTIONS, WAITLIST_CONSTANTS } from '@/components/onboarding';

// Role options with descriptions
ROLE_OPTIONS = [
  {
    id: 'student',
    title: 'I am a Student',
    description: 'Find colleges that match your profile and goals',
    icon: '🎓',
  },
  {
    id: 'parent',
    title: 'I am a Parent',
    description: 'Help your child discover the right college fit',
    icon: '👨‍👩‍👧',
  },
  {
    id: 'counselor',
    title: 'I am a Counselor',
    description: 'Guide multiple students through college planning',
    icon: '📚',
  },
];

// Waitlist validation constants
WAITLIST_CONSTANTS = {
  MIN_EMAIL_LENGTH: 5,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  BUTTON_TEXT: {
    IDLE: 'Join Waitlist',
    SUBMITTING: 'Joining...',
    SUCCESS: 'Joined!',
  },
};
```

**Waitlist Submission:**

The component includes a built-in waitlist form that submits to Web3Forms by default. You can customize this behavior:

**Option 1: Use Default Web3Forms Integration**

Ensure `VITE_WEB3FORMS_ACCESS_KEY` is set in your `.env` file:

```bash
VITE_WEB3FORMS_ACCESS_KEY=your_key_here
```

The component will automatically handle submission:

```tsx
<RoleSelector
  onRoleSelect={handleRoleSelect}
  showToast={toast}
/>
```

**Option 2: Provide Custom Submission Handler**

```tsx
const handleWaitlistSubmit = async (email: string) => {
  // Your custom logic
  await fetch('/api/waitlist', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
};

<RoleSelector
  onRoleSelect={handleRoleSelect}
  onWaitlistSubmit={handleWaitlistSubmit}
  showToast={toast}
/>
```

**Testing:**

Run tests with:
```bash
npm run test -- RoleSelector
```

Check coverage:
```bash
npm run test -- RoleSelector --coverage
```

**Test Coverage:**

- **Component:** 98.29% (35 test cases)
- **Types:** 100%
- **Total Tests:** 35

**Accessibility:**

- Proper ARIA labels on all interactive elements
- Keyboard navigation support (Enter key for form submission)
- Screen reader friendly with semantic HTML
- Focus management
- Loading/success states announced with `aria-live`

**Analytics Events:**

When `trackEvent` is provided, the component tracks:

```tsx
// Role selection
trackEvent('role_selected', {
  event_category: 'onboarding',
  event_label: 'student' | 'parent' | 'counselor',
});

// Waitlist signup
trackEvent('waitlist_signup', {
  event_category: 'engagement',
  event_label: 'beta_waitlist',
});
```

**Toast Notifications:**

When `showToast` is provided, the component shows:

```tsx
// Success
showToast('Successfully joined the waitlist!', 'success');

// Error - Invalid email
showToast('Please enter a valid email address', 'error');

// Error - Submission failed
showToast('Failed to join waitlist. Please try again.', 'error');
```

**Styling:**

The component uses Tailwind CSS with a purple gradient theme:
- Background: `bg-gradient-to-br from-purple-600 via-purple-500 to-indigo-600`
- Cards: White with hover effects and scale transitions
- Responsive: Full-width on mobile, grid layout on desktop
- Glassmorphism for waitlist banner

**UI States:**

1. **Initial State:** Shows waitlist banner and role cards
2. **Loading State:** Button shows "Joining...", input/button disabled
3. **Success State:** Waitlist banner replaced with success message
4. **Error State:** Toast notification (if `showToast` provided)

**Browser Support:**

- Modern browsers with ES6+ support
- Requires `fetch` API for waitlist submission
- Uses `navigator.userAgent` for tracking

**Error Handling:**

The component handles errors gracefully:
- Invalid email validation before submission
- Network errors during submission
- Missing Web3Forms key (console error + optional toast)
- All errors logged to console for debugging

---

## Typical Usage Flow

In a complete onboarding flow, RoleSelector comes after compliance components:

```tsx
function App() {
  const [ageVerified, setAgeVerified] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [userRole, setUserRole] = useState('');

  return (
    <>
      {/* Step 1: Age Verification */}
      {!ageVerified && (
        <AgeVerificationModal onAgeVerified={() => setAgeVerified(true)} />
      )}

      {/* Step 2: Consent */}
      {ageVerified && !consentGiven && (
        <ConsentModal onConsentGiven={() => setConsentGiven(true)} />
      )}

      {/* Step 3: Role Selection */}
      {ageVerified && consentGiven && !userRole && (
        <RoleSelector
          onRoleSelect={(role) => {
            setUserRole(role);
            navigateToProfile();
          }}
        />
      )}

      {/* Step 4: Main App */}
      {ageVerified && consentGiven && userRole && (
        <MainApp userRole={userRole} />
      )}
    </>
  );
}
```

---

## Adding New Onboarding Components

When adding new onboarding components:

1. Create component file: `ComponentName.tsx`
2. Create types file: `ComponentName.types.ts`
3. Create tests: `__tests__/ComponentName.test.tsx`
4. Export from `index.ts`
5. Update this README
6. Document user flow integration

---

## Environment Variables

Required for RoleSelector:

```bash
# .env.local
VITE_WEB3FORMS_ACCESS_KEY=your_key_here
```

See `SECURITY_SETUP.md` in the project root for deployment configuration.
