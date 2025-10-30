# Compliance Components

FERPA and regulatory compliance components for PathWise.

## Components

### AgeVerificationModal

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

## Adding New Compliance Components

When adding new compliance components:

1. Create component file: `ComponentName.tsx`
2. Create types file: `ComponentName.types.ts`
3. Create tests: `__tests__/ComponentName.test.tsx`
4. Export from `index.ts`
5. Update this README
6. Document FERPA/regulatory requirements
