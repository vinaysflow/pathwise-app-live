# Compliance Components

FERPA and regulatory compliance components for PathWise.

## Components

### 1. AgeVerificationModal

Modal that verifies user age for FERPA compliance before allowing access to educational data collection.

**Features:**
- Two verification methods: direct age (13+) or grade level (9+)
- Blocks users under 13 or below grade 9
- Stores verification in sessionStorage
- Retry mechanism for blocked users
- FERPA compliance notice

**Usage:**

```tsx
import { AgeVerificationModal } from '@/components/compliance';

function App() {
  const [ageVerified, setAgeVerified] = useState(false);

  return (
    <>
      {!ageVerified && (
        <AgeVerificationModal onAgeVerified={() => setAgeVerified(true)} />
      )}
      {/* Rest of your app */}
    </>
  );
}
```

**Props:**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `onAgeVerified` | `() => void` | Yes | Callback when age is successfully verified |

**Constants:**

```tsx
import { AGE_VERIFICATION_CONSTANTS } from '@/components/compliance';

// Available constants:
AGE_VERIFICATION_CONSTANTS.MINIMUM_AGE        // 13
AGE_VERIFICATION_CONSTANTS.MINIMUM_GRADE      // 9
AGE_VERIFICATION_CONSTANTS.STORAGE_KEY        // 'age_verified'
AGE_VERIFICATION_CONSTANTS.VERIFIED_VALUE     // 'true'
```

**SessionStorage:**

The component stores verification status in `sessionStorage` with key `'age_verified'` and value `'true'`. This persists across page refreshes but not browser sessions.

To check if user is verified:
```tsx
const isVerified = sessionStorage.getItem('age_verified') === 'true';
```

**Testing:**

Run tests with:
```bash
npm run test -- AgeVerificationModal
```

**FERPA Compliance:**

This component helps ensure FERPA compliance by:
1. Verifying users are 13+ (COPPA requirement)
2. Ensuring users understand educational data will be collected
3. Providing clear notice about parental consent requirements for younger users
4. Blocking access for users who don't meet age requirements

---

### 2. ConsentModal

Modal that obtains user consent for data collection during alpha testing phase.

**Features:**
- Clear disclosure of what data is collected
- Option to accept or decline consent
- Retry mechanism for declined users
- Exit flow with optional parent callback
- Stores consent in sessionStorage

**Usage:**

```tsx
import { ConsentModal } from '@/components/compliance';

function App() {
  const [consentGiven, setConsentGiven] = useState(false);

  const handleExit = () => {
    // Optional: Reset app state
    sessionStorage.clear();
    // Navigate or reload as needed
  };

  return (
    <>
      {!consentGiven && (
        <ConsentModal
          onConsentGiven={() => setConsentGiven(true)}
          onExit={handleExit}
        />
      )}
      {/* Rest of your app */}
    </>
  );
}
```

**Props:**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `onConsentGiven` | `() => void` | Yes | Callback when consent is successfully given |
| `onExit` | `() => void` | No | Callback when user exits without consent |

**Constants:**

```tsx
import { CONSENT_CONSTANTS, DATA_COLLECTION_ITEMS } from '@/components/compliance';

// Available constants:
CONSENT_CONSTANTS.STORAGE_KEY        // 'consent_given'
CONSENT_CONSTANTS.VERIFIED_VALUE     // 'true'

// Data collection disclosure items
DATA_COLLECTION_ITEMS                // Array of {category, purpose}
```

**SessionStorage:**

The component stores consent status in `sessionStorage` with key `'consent_given'` and value `'true'`.

To check if user consented:
```tsx
const hasConsented = sessionStorage.getItem('consent_given') === 'true';
```

**Testing:**

Run tests with:
```bash
npm run test -- ConsentModal
```

**Data Collection Disclosure:**

The component discloses the following data collection:
- **Name:** For personalization
- **Academic data:** GPA, test scores for matching
- **Preferences:** Interests, budget for recommendations

**Alpha Testing Notice:**

This component includes language specific to alpha testing. Update the component for production use.

---

### 3. PrivacyPolicyModal

Modal that displays the application's privacy policy.

**Features:**
- Clear privacy policy disclosure
- Five structured sections (Data Collection, Storage, Sharing, Rights, Contact)
- Close button to dismiss
- Scrollable content for long text
- Extracted content to constants for easy updates

**Usage:**

```tsx
import { PrivacyPolicyModal } from '@/components/compliance';

function App() {
  const [showPrivacy, setShowPrivacy] = useState(false);

  return (
    <>
      <button onClick={() => setShowPrivacy(true)}>
        View Privacy Policy
      </button>

      {showPrivacy && (
        <PrivacyPolicyModal onClose={() => setShowPrivacy(false)} />
      )}
    </>
  );
}
```

**Props:**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `onClose` | `() => void` | Yes | Callback when user closes the modal |

**Constants:**

```tsx
import { PRIVACY_SECTIONS } from '@/components/compliance';

// Privacy policy content sections
PRIVACY_SECTIONS  // Array of {title, content, items?}
```

**Testing:**

Run tests with:
```bash
npm run test -- PrivacyPolicyModal
```

**Privacy Policy Content:**

The component displays:
- **Data Collection:** What data is collected (name, academic data, preferences, feedback)
- **Data Storage:** Where data is stored (locally in browser)
- **Data Sharing:** Who data is shared with (nobody)
- **Your Rights:** How to delete data (Clear All Data button or close browser)
- **Contact:** Support email for privacy questions

**Content Updates:**

Privacy policy content is defined in `PRIVACY_SECTIONS` constant in the types file. Update this constant to change the policy content.

---

## Typical Usage Flow

Most applications will use both components in sequence:

```tsx
function App() {
  const [ageVerified, setAgeVerified] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);

  // Check storage on mount
  useEffect(() => {
    const storedAge = sessionStorage.getItem('age_verified');
    const storedConsent = sessionStorage.getItem('consent_given');

    if (storedAge === 'true') setAgeVerified(true);
    if (storedConsent === 'true') setConsentGiven(true);
  }, []);

  return (
    <>
      {/* Step 1: Age Verification */}
      {!ageVerified && (
        <AgeVerificationModal onAgeVerified={() => setAgeVerified(true)} />
      )}

      {/* Step 2: Consent (only after age verified) */}
      {ageVerified && !consentGiven && (
        <ConsentModal onConsentGiven={() => setConsentGiven(true)} />
      )}

      {/* Step 3: Main Application */}
      {ageVerified && consentGiven && (
        <div>Your application content here</div>
      )}
    </>
  );
}
```

## Adding New Compliance Components

When adding new compliance components:

1. Create component file: `ComponentName.tsx`
2. Create types file: `ComponentName.types.ts`
3. Create tests: `__tests__/ComponentName.test.tsx`
4. Export from `index.ts`
5. Update this README
6. Document FERPA/regulatory requirements
