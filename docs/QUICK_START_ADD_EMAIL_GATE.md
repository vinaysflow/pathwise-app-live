# Quick Start: Add Email Gate to Any Feature

## TL;DR

Adding an email gate takes **5 minutes** and **3 simple steps**:

```javascript
// Step 1: Import & initialize hook
import { useEmailGate } from '../hooks/useEmailGate';
const myGate = useEmailGate();

// Step 2: Wrap your action
onClick={() => myGate.gateAction(
  () => handleMyFeature(), // Your function
  { feature: 'My Feature', metadata: { key: 'value' } }
)}

// Step 3: Render modal
<EmailGateModal {...myGate.emailGateProps} />
```

**That's it!** ✅

---

## Copy-Paste Examples

### Example 1: Gate a Button Click

```javascript
import { useEmailGate } from '../hooks/useEmailGate';
import EmailGateModal from '../components/auth/EmailGateModal';

const MyComponent = () => {
  const exportGate = useEmailGate();

  const handleExport = () => {
    // Your export logic
    console.log('Exporting...');
  };

  return (
    <>
      <button
        onClick={() => exportGate.gateAction(
          () => handleExport(),
          {
            feature: 'Export Results',
            metadata: { format: 'PDF', school_count: 10 }
          }
        )}
      >
        Export to PDF
      </button>

      <EmailGateModal {...exportGate.emailGateProps} />
    </>
  );
};
```

### Example 2: Gate an Async Action

```javascript
const saveGate = useEmailGate();

const handleSaveList = async () => {
  await saveToDatabase(myList);
  toast.success('List saved!');
};

return (
  <>
    <button
      onClick={() => saveGate.gateAction(
        () => handleSaveList(), // Async function - works fine!
        {
          feature: 'Save College List',
          metadata: { list_size: myList.length }
        }
      )}
    >
      Save List
    </button>

    <EmailGateModal {...saveGate.emailGateProps} />
  </>
);
```

### Example 3: Gate with Dynamic Context

```javascript
const detailsGate = useEmailGate();

const handleViewSchool = (school) => {
  setSelectedSchool(school);
};

return (
  <>
    {schools.map(school => (
      <button
        key={school.id}
        onClick={() => detailsGate.gateAction(
          () => handleViewSchool(school),
          {
            feature: 'View School Details',
            metadata: {
              school_name: school.name,
              category: school.category,
              match_score: school.matchScore
            }
          }
        )}
      >
        View Details
      </button>
    ))}

    <EmailGateModal {...detailsGate.emailGateProps} />
  </>
);
```

### Example 4: Multiple Gates in One Component

```javascript
const exportGate = useEmailGate();
const compareGate = useEmailGate();
const saveGate = useEmailGate();

return (
  <>
    <button onClick={() => exportGate.gateAction(...)}>Export</button>
    <button onClick={() => compareGate.gateAction(...)}>Compare</button>
    <button onClick={() => saveGate.gateAction(...)}>Save</button>

    {/* Render all modals */}
    <EmailGateModal {...exportGate.emailGateProps} />
    <EmailGateModal {...compareGate.emailGateProps} />
    <EmailGateModal {...saveGate.emailGateProps} />
  </>
);
```

---

## What Gets Tracked Automatically

When you use `gateAction()`, these events are **automatically tracked** in Google Analytics:

### For Guest Users:
1. `email_gate.show` - When modal opens
2. `email_gate.signup_success` - When they sign up
3. `email_gate.dismiss` - When they close modal
4. `conversion.guest_to_user` - Conversion event
5. `conversion_source.[feature_name]` - Which feature drove conversion

### For Authenticated Users:
1. `feature_use.authenticated.[feature_name]` - Direct usage tracking

**No extra code needed!** 🎉

---

## What Admin Gets Notified About

When a guest signs up, admin (`vinay@aurviaglobal.com`) receives an email with:

- 📧 User's email address
- ⏰ Signup timestamp
- 🎯 Feature that triggered signup (from your `feature` param)
- 📊 Metadata you provided (school name, etc.)
- 🔗 Quick links to Supabase & Analytics

**All automatic!** The hook passes your `feature` and `metadata` to Supabase Auth, which triggers the database function, which calls the Edge Function, which sends the email.

---

## Best Practices

### Do's ✅

1. **Use descriptive feature names**
   ```javascript
   feature: 'Export Results'  // ✅ Clear
   feature: 'Export'          // ❌ Too vague
   ```

2. **Include useful metadata**
   ```javascript
   metadata: {
     school_name: 'Stanford University',
     category: 'reach',
     match_score: 85
   }
   ```

3. **One gate per feature**
   ```javascript
   const exportGate = useEmailGate();  // ✅ Separate hook
   ```

4. **Gate high-value actions**
   - Viewing detailed info
   - Exporting data
   - Using tools/calculators
   - Saving progress

### Don'ts ❌

1. **Don't gate browsing**
   ```javascript
   // ❌ BAD: Gates basic navigation
   onClick={() => gate.gateAction(() => navigate('/results'))}

   // ✅ GOOD: Let them browse, gate actions
   onClick={() => gate.gateAction(() => exportResults())}
   ```

2. **Don't gate repeatedly**
   ```javascript
   // ❌ BAD: Multiple gates for same user
   onClick={gate1} // First gate
   onClick={gate2} // Second gate (annoying!)

   // ✅ GOOD: One gate, then free access
   onClick={gate1} // Only gate - after this, no more gates
   ```

3. **Don't use generic names**
   ```javascript
   // ❌ BAD
   feature: 'Button Click'

   // ✅ GOOD
   feature: 'Download College Comparison Report'
   ```

---

## Common Patterns

### Pattern 1: Gate Modal Opening

```javascript
const modalGate = useEmailGate();

const openModal = () => {
  setIsOpen(true);
};

// Gate the modal opening
<button onClick={() => modalGate.gateAction(
  () => openModal(),
  { feature: 'View Detailed Statistics', metadata: {...} }
)}>
  View Stats
</button>
```

### Pattern 2: Gate Data Download

```javascript
const downloadGate = useEmailGate();

const downloadPDF = () => {
  const pdf = generatePDF();
  pdf.save('my-colleges.pdf');
};

<button onClick={() => downloadGate.gateAction(
  () => downloadPDF(),
  { feature: 'Download PDF Report', metadata: { page_count: 5 } }
)}>
  Download PDF
</button>
```

### Pattern 3: Gate Feature Unlock

```javascript
const unlockGate = useEmailGate();

const unlockFeature = () => {
  setFeatureUnlocked(true);
};

<button onClick={() => unlockGate.gateAction(
  () => unlockFeature(),
  { feature: 'Unlock Premium Recommendations', metadata: {} }
)}>
  Unlock
</button>
```

---

## Debugging

### Check if Gate is Working

1. Open DevTools → Console
2. Look for logs:
   - `🚪 Email gate triggered for: [feature]` - Gate shown
   - `✅ User authenticated - executing action directly` - Authenticated user
   - `✅ Email gate signup successful: [email]` - Signup worked
   - `🎬 Executing pending action after signup` - Action executed

### Check Analytics

1. Open DevTools → Console
2. Trigger gate
3. Look for: `trackGAEvent('email_gate', 'show', 'Feature Name')`
4. Complete signup
5. Look for: `trackGAEvent('email_gate', 'signup_success', 'Feature Name')`

### Test Guest vs Authenticated

```javascript
// Check current user status
import { StorageHelper } from '../utils/storage';
const isGuest = StorageHelper.isGuest(user);
console.log('Guest mode:', isGuest);
```

---

## FAQ

**Q: Can I gate multiple actions with one hook?**

A: Yes! But each action will show the same modal. For different contexts, use separate hooks:

```javascript
const gate1 = useEmailGate(); // For feature 1
const gate2 = useEmailGate(); // For feature 2
```

**Q: What if the user dismisses the modal?**

A: The action is cancelled. Nothing happens. Analytics tracks the dismissal.

**Q: Can I customize the modal text?**

A: Yes! Edit `EmailGateModal.jsx` to change the heading/description based on `feature` prop.

**Q: Does the gate work with React Router navigation?**

A: Yes! Any function works:

```javascript
gateAction(() => navigate('/some-page'), {...})
```

**Q: Can I pass data between gate and action?**

A: Yes! Use closures:

```javascript
const school = selectedSchool;
gateAction(() => {
  // 'school' variable is captured from outer scope
  handleViewDetails(school);
}, {...})
```

---

## Checklist: Before Adding a New Gate

- [ ] Feature is high-value (not basic navigation)
- [ ] Feature name is descriptive
- [ ] Metadata includes useful context
- [ ] Hook is initialized at component level
- [ ] Modal is rendered in component JSX
- [ ] Tested with guest user
- [ ] Tested with authenticated user
- [ ] Analytics events verified in console
- [ ] Admin notification received (if Edge Function deployed)

---

## Need Help?

- **Setup Guide**: `docs/ADMIN_NOTIFICATIONS_SETUP.md`
- **Full Documentation**: `docs/FEATURE_6_IMPLEMENTATION.md`
- **Strategy**: `docs/EMAIL_GATE_STRATEGY.md`
- **Hook Source**: `src/hooks/useEmailGate.js`
- **Modal Source**: `src/components/auth/EmailGateModal.jsx`

---

**Last Updated**: January 14, 2025
