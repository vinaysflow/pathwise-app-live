# Authentication Components

Optional authentication components for saving progress across devices.

## Components

### 1. AuthModal

Modal for optional user authentication (sign up / sign in) with guest continuation option.

**Features:**
- Dual mode: Sign up or Sign in with easy switching
- Email and password validation (min 6 characters)
- Success screen with auto-close after 1.5s
- Error handling and display
- "Continue as Guest" option
- Session storage tracking for auth prompts
- Decoupled from authentication backend
- Loading states during async operations
- Accessibility with ARIA labels and live regions

**Usage:**

```tsx
import { AuthModal } from '@/components/auth';

function App() {
  const [showAuth, setShowAuth] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // Authentication handlers
  const handleSignUp = async (email: string, password: string) => {
    try {
      const response = await authService.signUp(email, password);
      return {
        success: true,
        user: response.user
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  };

  const handleSignIn = async (email: string, password: string) => {
    try {
      const response = await authService.signIn(email, password);
      return {
        success: true,
        user: response.user
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  };

  return (
    <>
      <button onClick={() => setShowAuth(true)}>
        Sign In / Sign Up
      </button>

      <AuthModal
        show={showAuth}
        onClose={() => setShowAuth(false)}
        mode="signup"
        onSignUp={handleSignUp}
        onSignIn={handleSignIn}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          setIsAuthenticated(true);
        }}
        onContinueAsGuest={() => {
          console.log('User continued as guest');
        }}
      />
    </>
  );
}
```

**Props:**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `show` | `boolean` | Yes | Whether the modal is visible |
| `onClose` | `() => void` | Yes | Callback when modal should close |
| `mode` | `'signup' \| 'login'` | No | Initial mode (default: 'signup') |
| `onSignUp` | `(email, password) => Promise<AuthResult>` | Yes | Async handler for sign up |
| `onSignIn` | `(email, password) => Promise<AuthResult>` | Yes | Async handler for sign in |
| `onAuthSuccess` | `(user) => void` | No | Called after successful authentication |
| `onContinueAsGuest` | `() => void` | No | Called when user chooses guest mode |

**AuthResult Type:**

```typescript
interface AuthResult {
  success: boolean;
  user?: {
    id: string;
    email: string;
    [key: string]: unknown;
  };
  error?: string;
}
```

**Constants:**

```tsx
import { AUTH_CONSTANTS, ACCOUNT_BENEFITS } from '@/components/auth';

// Authentication constants
AUTH_CONSTANTS.MIN_PASSWORD_LENGTH        // 6
AUTH_CONSTANTS.SUCCESS_SCREEN_DURATION    // 1500ms
AUTH_CONSTANTS.AUTH_PROMPT_KEY            // 'auth_prompt_shown'
AUTH_CONSTANTS.BUTTON_TEXT.SIGNUP         // 'Create Free Account'
AUTH_CONSTANTS.BUTTON_TEXT.LOGIN          // 'Sign In'
AUTH_CONSTANTS.BUTTON_TEXT.LOADING        // 'Loading...'

// Account benefits displayed in modal
ACCOUNT_BENEFITS  // Array of { icon, label, description }
```

**Session Storage:**

The component sets `'auth_prompt_shown'` in sessionStorage when the user clicks "Continue as Guest". This allows you to track whether the auth prompt has been shown:

```typescript
const hasSeenAuthPrompt = sessionStorage.getItem('auth_prompt_shown') === 'true';
```

**Backend Integration:**

The component is **decoupled from any specific auth backend**. You provide your own authentication handlers:

**Example with Supabase:**

```tsx
import { supabase } from '@/lib/supabase';

const handleSignUp = async (email: string, password: string) => {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;

    return { success: true, user: data.user };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const handleSignIn = async (email: string, password: string) => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    return { success: true, user: data.user };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

<AuthModal
  show={showAuth}
  onClose={() => setShowAuth(false)}
  onSignUp={handleSignUp}
  onSignIn={handleSignIn}
  onAuthSuccess={(user) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
  }}
/>
```

**Example with Custom API:**

```tsx
const handleSignUp = async (email: string, password: string) => {
  try {
    const response = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      return { success: false, error: data.message };
    }

    return { success: true, user: data.user };
  } catch (error) {
    return { success: false, error: 'Network error' };
  }
};
```

**Testing:**

Run tests with:
```bash
npm run test -- AuthModal
```

Check coverage:
```bash
npm run test -- AuthModal --coverage
```

**Test Coverage:**
- **Component:** 100% (36 test cases)
- **Types:** 100%
- All edge cases covered

**Accessibility:**

- Proper form labels with `htmlFor` and `id` attributes
- ARIA labels on all interactive elements
- Success messages use `role="status"` with `aria-live="polite"`
- Error messages use `role="alert"` with `aria-live="assertive"`
- Keyboard accessible
- Screen reader friendly

**UI States:**

1. **Initial State (Sign Up):**
   - Cloud icon ☁️
   - "Save Your Progress (Optional)" heading
   - Account benefits list
   - Email and password fields
   - "Create Free Account" button
   - "Have an account? Sign in" link
   - "Continue as Guest →" link

2. **Sign In Mode:**
   - Same layout
   - Button text changes to "Sign In"
   - Link text: "Need an account? Sign up"

3. **Loading State:**
   - Button shows "Loading..."
   - Input fields disabled
   - Submit button disabled

4. **Success State:**
   - Check mark icon ✅
   - "Account Created!" or "Welcome Back!" message
   - "Loading your profile..." text
   - Auto-closes after 1.5 seconds
   - Calls `onAuthSuccess` then `onClose`

5. **Error State:**
   - Error message displayed in red box
   - Form remains editable
   - User can retry

**Mode Switching:**

Users can easily switch between sign up and sign in modes:

```tsx
// The component handles mode switching internally
// Just provide the initial mode:
<AuthModal mode="signup" ... />  // Start in sign up mode
<AuthModal mode="login" ... />   // Start in sign in mode
```

**Error Handling:**

The component handles various error scenarios:

1. **Network errors** - Catches and displays error message
2. **Auth failures** - Displays backend error message
3. **Missing error messages** - Shows generic "Authentication failed"
4. **Non-Error exceptions** - Shows "An unexpected error occurred"

**Validation:**

- Email: Must be valid email format (checked by HTML5)
- Password: Minimum 6 characters (configurable via `AUTH_CONSTANTS.MIN_PASSWORD_LENGTH`)

**Styling:**

The component uses Tailwind CSS with a clean modal design:
- Fixed overlay with blur backdrop
- White modal with rounded corners
- Blue accent colors for buttons
- Smooth transitions and hover states
- Responsive: Full-width on mobile, max-width on desktop

**When to Use:**

Use this component when you want to:
- Offer optional authentication for saving data
- Allow users to continue as guests
- Provide a unified sign up / sign in experience
- Maintain separation between UI and auth backend
- Support multiple auth providers

**When NOT to Use:**

- Required authentication (use a dedicated auth page instead)
- OAuth/social login (this component is email/password only)
- Multi-step registration with additional fields

---

## Adding New Auth Components

When adding new authentication components:

1. Create component file: `ComponentName.tsx`
2. Create types file: `ComponentName.types.ts`
3. Create tests: `__tests__/ComponentName.test.tsx`
4. Export from `index.ts`
5. Update this README
6. Ensure 100% test coverage

---

## Architecture

The auth components follow these principles:

1. **Backend Agnostic:** No hard-coded auth provider dependencies
2. **Callback-Based:** All auth logic provided via props
3. **Type-Safe:** Full TypeScript coverage
4. **Accessible:** ARIA labels and semantic HTML
5. **Tested:** 100% test coverage
6. **Documented:** Comprehensive usage examples

---

## Common Patterns

### Conditional Auth Prompt

Show auth modal after certain user actions:

```tsx
function App() {
  const [showAuth, setShowAuth] = useState(false);
  const [hasSeenPrompt, setHasSeenPrompt] = useState(() => {
    return sessionStorage.getItem('auth_prompt_shown') === 'true';
  });

  // Show auth prompt after user adds 3+ items
  useEffect(() => {
    if (savedItems.length >= 3 && !hasSeenPrompt && !isAuthenticated) {
      setShowAuth(true);
    }
  }, [savedItems.length, hasSeenPrompt, isAuthenticated]);

  return (
    <AuthModal
      show={showAuth}
      onClose={() => setShowAuth(false)}
      onSignUp={handleSignUp}
      onSignIn={handleSignIn}
      onContinueAsGuest={() => {
        setHasSeenPrompt(true);
      }}
    />
  );
}
```

### Integration with User Context

```tsx
import { useAuth } from '@/contexts/AuthContext';

function AppWithAuth() {
  const { signUp, signIn, user, setUser } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  return (
    <AuthModal
      show={showAuth}
      onClose={() => setShowAuth(false)}
      onSignUp={signUp}  // Use context methods
      onSignIn={signIn}
      onAuthSuccess={(user) => {
        setUser(user);
      }}
    />
  );
}
```

---

## Troubleshooting

**Tests timing out:**
- Ensure you're using `fireEvent.submit(form)` not `fireEvent.click(button)`
- Use `await waitFor()` for async assertions
- Check that promises in handlers properly resolve/reject

**Form not submitting:**
- Verify `onSubmit` handler is on the `<form>` element
- Ensure button `type="submit"`
- Check that `e.preventDefault()` is called

**Session storage not persisting:**
- sessionStorage clears when browser/tab closes (by design)
- Use localStorage if you need persistence across sessions

---

## Migration Notes

If migrating from the original inline implementation:

**Breaking Changes:**
1. `setIsAuthenticated` → `onAuthSuccess` callback
2. `setCurrentUser` → `onAuthSuccess` callback parameter
3. `setAuthPromptShown` → `onContinueAsGuest` callback
4. Auth logic (signUp/signIn) now provided via props
5. TypeScript migration with strict typing

**Benefits:**
- Fully tested with 100% coverage
- Decoupled from Supabase (works with any backend)
- Better error handling
- Improved accessibility
- TypeScript type safety
- Reusable across different auth providers
