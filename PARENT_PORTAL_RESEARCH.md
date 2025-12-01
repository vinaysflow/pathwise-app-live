# Parent Portal: Research & Architecture Decision

**Date:** November 30, 2025
**Status:** Research Phase - NO EXECUTION YET
**Decision Required:** How to link parents to student profiles when students don't have accounts

---

## 🎯 The Core Challenge

**PathWiz's Unique Situation:**
- ✅ Students use app as guests (no signup required)
- ✅ Profile data stored in localStorage
- ✅ Email capture is optional and can be skipped
- ✅ Guest mode is working well and drives adoption

**The Problem:**
> "How do you relate 1 or more student profiles to a parent when students might not have accounts?"

This is NOT a typical parent portal problem. Most platforms solve this after students have accounts. PathWiz needs to solve it BEFORE students have accounts.

---

## 🔍 Research: How Others Handle This

### Model 1: **Education Platforms (Student-First)**

**Example: Scoir** ([Source](https://help.scoir.com/article/vvzwsgqgvr-for-parents-guardians-managing-your-account-linking-to-students))

**Process:**
1. Student creates account first with email
2. Parent creates separate account
3. Parent initiates link request with student's email
4. Student receives notification and approves
5. Link established

**Key Requirements:**
- Student MUST have account with email
- Student MUST approve parent access
- Email is the universal identifier

**Universities Use Similar Approach:** ([ASU](https://registrar.asu.edu/parent-guest-access), [UMN](https://onestop.umn.edu/personal-information/parent-and-guest-access))
- Student grants "Guest Access" to parents
- Student provides parent email + access permissions
- Parent receives validation code
- Parent completes registration with code

**FERPA Compliance:** ([What is FERPA](https://studentprivacy.ed.gov/faq/what-ferpa))
- Students 18+ own their education records
- Parents need explicit permission to access
- Student-initiated permission is legally safest

---

### Model 2: **Family Management (Parent-First)**

**Example: Google Family Link** ([Source](https://families.google/familylink/faq/))

**Process:**
1. Parent creates account first
2. Parent creates supervised child account (under 13)
3. Parent owns and controls child's profile
4. Child uses account created by parent
5. At age 13, child can claim account

**Example: Apple Family Sharing** ([Source](https://support.apple.com/en-us/108380))

**Process:**
1. Parent creates family group
2. Parent creates child Apple ID
3. Child account is permanently linked until age 13
4. Parent has full visibility and control

**Key Characteristics:**
- Parent is "root account"
- Child profile is dependent/supervised
- Age restriction: typically for children under 13
- Parent maintains control

**Why This Works for Consumer Apps:**
- Young children don't have emails
- Parents manage all digital accounts
- Parental controls are primary purpose
- Child eventually "grows into" account

---

### Model 3: **Anonymous-to-Identified Conversion (Modern Web)**

**Best Practices from Identity Resolution Systems:** ([Woopra](https://docs.woopra.com/docs/unique-identifiers-and-profile-merging), [Segment](https://segment.com/docs/connections/spec/best-practices-identify/), [Salesforce](https://help.salesforce.com/s/articleView?id=sf.c360_a_identity_resolution_summary_anonymous_vs_known_profiles.htm&language=en_US&type=5))

**Process:**
1. User visits as anonymous guest
2. System assigns unique anonymous ID (cookie/localStorage)
3. User behavior tracked under anonymous profile
4. When user registers, anonymous ID links to registered account
5. Historical data merges into authenticated profile

**Key Features:**
- Seamless continuity (no data loss)
- Low friction entry point
- Progressive profiling over time
- Anonymous → Identified transition

**Guest-to-Registered Conversion Best Practices:** ([Descope](https://www.descope.com/blog/post/descope-flows-anonymous-users), [WebEngage](https://webengage.com/blog/convert-anonymous-visitors-into-customers/))

**Success Factors:**
- Maintain same user ID through transition
- 92% of users leave sites with complex registration
- Organizations see 50% increase in registration with social login
- Progressive profiling: collect data over time, not upfront
- Value exchange: give users reason to register

---

## 📊 Analysis: PathWiz's Unique Position

### Current PathWiz Architecture

```javascript
// Current guest flow:
1. User visits app → No signup required
2. Profile created in localStorage (anonymous)
3. Takes quiz, gets results, explores schools
4. OPTIONAL: Email capture (can be skipped)
5. OPTIONAL: Create account (guest→registered)

// Anonymous ID system:
- Each guest gets unique ID in localStorage
- Profile data persists in browser
- No backend account required
```

**What Makes PathWiz Different:**

| Feature | Traditional Education Platforms | PathWiz |
|---------|-------------------------------|---------|
| Signup Required | ✅ Yes, upfront | ❌ No, optional |
| Email Required | ✅ Yes, mandatory | ❌ No, can skip |
| Account Creation | Step 1 | Step N (or never) |
| Data Storage | Server (Supabase) | localStorage + optional Supabase |
| Parent Portal | Added after signup | Needs to work WITHOUT student signup |

---

## 🎨 Proposed Models for PathWiz

### Option A: **Claim Code System** (Recommended)

**Architecture:**
```
Student Flow (Guest):
1. Student uses app as guest (no account)
2. In settings/profile, student can generate "Parent Access Code"
3. Student shares 6-digit code with parent (verbally, text, etc.)
4. Student's profile generates unique anonymous ID if not exists

Parent Flow:
1. Parent visits PathWiz parent portal
2. Parent creates account with email
3. Parent enters child's 6-digit claim code
4. System links parent account to student's anonymous ID
5. Parent sees student's data (read-only)

Technical Details:
- Claim code = 6 alphanumeric characters (e.g., "XY3K9M")
- Valid for 7 days, then expires
- One-time use (consumed when parent claims)
- Links parent_email to student_anonymous_id
- Student can generate new code if expires
```

**Pros:**
- ✅ Works with guest students (no account needed)
- ✅ Student maintains control (generates code)
- ✅ FERPA-friendly (student initiates)
- ✅ Simple UX (just 6 characters)
- ✅ No email required from student
- ✅ Parent gets persistent account, student stays guest

**Cons:**
- ⚠️ Student must manually generate code (extra step)
- ⚠️ If student clears localStorage, link breaks
- ⚠️ Codes can be shared (but that's intentional)
- ⚠️ Need backend to store code→anonymous_id mapping

**Similar To:**
- Device pairing (enter code to link devices)
- Two-factor auth codes
- Zoom meeting codes (enter code to join)

---

### Option B: **Email as Universal Link**

**Architecture:**
```
Student Flow (Semi-Guest):
1. Student uses app as guest
2. At some point, student provides email (required for parent linking)
3. Email stored but student still doesn't need password/account

Parent Flow:
1. Parent creates account
2. Parent enters student's email
3. System sends verification to student's email
4. Student clicks link to approve parent access
5. Link established via email as identifier

Technical Details:
- Email becomes shared identifier
- Student doesn't need full account, just email
- Parent→Student link via email address
- Verification link ensures student consent
```

**Pros:**
- ✅ Industry standard (Scoir, universities use this)
- ✅ FERPA-compliant (student approves via email)
- ✅ Secure verification process
- ✅ Easy to understand for users
- ✅ Email as single source of truth

**Cons:**
- ❌ Requires student email (breaks guest-first model)
- ❌ Adds friction to student experience
- ❌ Email verification step can fail/be ignored
- ❌ Forces students to provide email earlier than wanted
- ❌ Goes against PathWiz's low-friction philosophy

**When to Use:**
- If you decide to require email earlier in flow
- If guest mode becomes less important
- If FERPA compliance is #1 priority

---

### Option C: **Parent Creates Student Profile**

**Architecture:**
```
Parent Flow (Parent-First):
1. Parent creates account first
2. Parent creates "child profile" within their account
   - Enters: Child's name, grade, school
   - Creates placeholder profile
3. Parent fills out college preferences on behalf of child
4. Parent generates unique "Claim Link" for child
5. Parent shares link with child

Student Flow (Claims Existing Profile):
1. Student receives link from parent
2. Student clicks link, sees profile parent created
3. Student can:
   - Accept profile (link established)
   - Edit profile (take ownership)
   - Reject profile (create own from scratch)
4. If accepted, student inherits data but gains control

Technical Details:
- Parent account is "root"
- Child profile is dependent initially
- Claim link = unique URL with token
- Student can claim WITHOUT creating account
- After claim, student controls profile, parent has read-only
```

**Pros:**
- ✅ Parents can start without waiting for student
- ✅ Helps with "reluctant students" (parent pushes process)
- ✅ Family account model (multiple children under one parent)
- ✅ Parent drives initial engagement
- ✅ Good for younger students (juniors, sophomores)

**Cons:**
- ⚠️ Flips the control model (parent creates, student claims)
- ⚠️ Potential for parent overreach (helicopter parenting)
- ⚠️ Student may not want profile parent created
- ⚠️ FERPA gray area for 18+ students
- ⚠️ Discourages student ownership
- ⚠️ Parent-entered data may be inaccurate

**When to Use:**
- If target is younger students (9th-10th grade)
- If parents are primary customer
- If family subscription model (parent pays)
- If parental involvement is marketed feature

---

### Option D: **Hybrid Model - Flexible Linking**

**Architecture:**
```
Three Paths to Link Parent+Student:

Path 1: Student-Initiated (Claim Code)
- Student generates code → Parent claims

Path 2: Email-Based (Traditional)
- Student provides email → Parent requests → Student approves

Path 3: Parent-Initiated (Profile Creation)
- Parent creates profile → Student claims

System determines which path based on:
- Student's account status (guest vs registered)
- Student's age (under/over 18)
- Who initiates (student vs parent)
- Email availability

Technical Details:
- Backend supports all three methods
- Single unified parent_student_links table
- Different linking_method column
- Same result: parent has read access to student data
```

**Pros:**
- ✅ Maximum flexibility (works for all scenarios)
- ✅ Users choose path that fits their situation
- ✅ Accommodates both guest and registered students
- ✅ No single point of failure
- ✅ Can evolve over time (start simple, add paths later)

**Cons:**
- ⚠️ More complex to build and maintain
- ⚠️ Confusing UX if not designed well
- ⚠️ Testing complexity (3x scenarios)
- ⚠️ Documentation and support burden
- ⚠️ May delay launch (more to build)

**When to Use:**
- If you can't decide on single model
- If user research shows mixed preferences
- If you want to experiment (A/B test paths)
- Phase 2 after single model proves successful

---

## 🔒 Privacy & Legal Considerations

### FERPA Requirements ([Source](https://studentprivacy.ed.gov/faq/what-ferpa))

**Key Facts:**
- Students 18+ own their education records
- Rights transfer from parents to student at age 18
- Students must grant permission for parent access
- Exception: Parents can access if student is tax dependent

**PathWiz Implications:**
```
Age < 18:
- Parent can create profile OR claim via code
- No consent needed from student
- Parent has full visibility

Age 18+:
- Student MUST initiate or approve
- Claim code model is compliant (student generates)
- Email approval model is compliant (student approves)
- Parent-creates model requires student claim/approval

Recommended:
- Ask student age during profile setup
- For 18+, require student-initiated linking
- For <18, allow parent-initiated or student-initiated
```

---

### Data Storage & Persistence

**Current Challenge:**
```javascript
// Guest student data lives in localStorage:
const guestProfile = localStorage.getItem('guestProfile');

// Problem: localStorage is browser-specific
// If student clears cache or uses different device, data is lost
// Parent portal needs persistent backend storage
```

**Solution Required:**
```javascript
// When parent links to student:
1. Check if student has Supabase account
   - YES: Link parent to existing account
   - NO: Create "shadow profile" in Supabase

2. Shadow profile = backend copy of guest data
   - Triggered by parent linking
   - Synced from localStorage to Supabase
   - Student still uses localStorage (doesn't know it exists)
   - Parent portal reads from Supabase

3. When student eventually creates account:
   - Merge shadow profile with new account
   - Link already-established parent relationship
   - Seamless transition
```

**Database Schema:**
```sql
-- Profiles table (existing + additions)
CREATE TABLE profiles (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE,
  role VARCHAR(20) DEFAULT 'student', -- 'student', 'parent', 'counselor'
  anonymous_id VARCHAR(100) UNIQUE, -- For guest students
  is_shadow_profile BOOLEAN DEFAULT FALSE, -- Created via parent link
  age INTEGER, -- For FERPA compliance
  created_at TIMESTAMP DEFAULT NOW()
);

-- Parent-student relationships
CREATE TABLE parent_student_links (
  id UUID PRIMARY KEY,
  parent_id UUID REFERENCES profiles(id),
  student_id UUID REFERENCES profiles(id), -- Can be shadow profile
  student_anonymous_id VARCHAR(100), -- If student is guest
  linking_method VARCHAR(50), -- 'claim_code', 'email', 'parent_created'
  permissions JSONB DEFAULT '{"view": true, "edit": false}',
  created_at TIMESTAMP DEFAULT NOW(),
  created_by VARCHAR(20) -- 'student' or 'parent'
);

-- Claim codes (Option A)
CREATE TABLE parent_claim_codes (
  id UUID PRIMARY KEY,
  code VARCHAR(6) UNIQUE NOT NULL,
  student_id UUID REFERENCES profiles(id),
  student_anonymous_id VARCHAR(100), -- For guest students
  generated_by_student BOOLEAN DEFAULT TRUE,
  claimed_by_parent_id UUID REFERENCES profiles(id),
  status VARCHAR(20) DEFAULT 'active', -- 'active', 'claimed', 'expired'
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  claimed_at TIMESTAMP
);

-- Email verification (Option B)
CREATE TABLE parent_link_requests (
  id UUID PRIMARY KEY,
  parent_email VARCHAR(255),
  student_email VARCHAR(255),
  verification_token VARCHAR(100) UNIQUE,
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'expired'
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP,
  responded_at TIMESTAMP
);
```

---

## 🎯 Recommendation: Which Model to Choose?

### **Recommended: Option A (Claim Code System)**

**Why This is Best for PathWiz:**

1. **Preserves Guest-First Philosophy**
   - Student doesn't need account
   - No email required
   - Low friction maintained
   - Aligns with current success

2. **Student Control (FERPA-Friendly)**
   - Student generates code = student initiates
   - Parent can't force access
   - Student can revoke by not sharing code
   - Compliant for 18+ students

3. **Simple UX**
   - Parent enters 6-digit code (familiar pattern)
   - No email verification loops
   - No waiting for approvals
   - Immediate linking

4. **Technical Simplicity**
   - Easier to build than hybrid
   - Clean database design
   - Clear security model
   - Easy to test

5. **Solves the Core Problem**
   - Works with anonymous students
   - Links parent to guest data
   - Enables backend persistence
   - Smooth guest→registered transition later

**Implementation Priority:**
```
Phase 1 (Launch): Claim Code Only
- Simplest model
- Get to market fast
- Learn from usage

Phase 2 (Enhance): Add Email Verification
- For students who prefer it
- For students with accounts
- For schools that require it

Phase 3 (Expand): Parent-Initiated Option
- Based on user feedback
- If parents want to start process
- If targeting younger students
```

---

## 🛠️ Technical Implementation Plan (High-Level)

### Student Side (Guest App)

**New Features Needed:**
```javascript
// 1. Generate Parent Access Code
// Location: src/pages/SettingsPage.jsx or src/pages/ProfilePage.jsx

function generateParentCode() {
  // Generate 6-char code (e.g., "XY3K9M")
  const code = generateRandomCode(6);

  // Get student's anonymous ID
  const anonymousId = getOrCreateAnonymousId();

  // Save to backend
  await supabase
    .from('parent_claim_codes')
    .insert({
      code,
      student_anonymous_id: anonymousId,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    });

  // Show code to student
  showCodeToStudent(code); // Display in modal/page
}

// 2. Create Shadow Profile When Code is Claimed
// Triggered by parent using code
function createShadowProfile(anonymousId, parentId) {
  // Copy localStorage data to Supabase
  const guestData = JSON.parse(localStorage.getItem('guestProfile'));

  await supabase
    .from('profiles')
    .insert({
      anonymous_id: anonymousId,
      is_shadow_profile: true,
      ...guestData // GPA, SAT, preferences, etc.
    });

  // Link parent to shadow profile
  await linkParentToStudent(parentId, anonymousId);
}
```

**UI/UX Flow:**
```
Student Settings Page:
┌─────────────────────────────────────┐
│ 👨‍👩‍👧 Parent Access                      │
├─────────────────────────────────────┤
│ Let your parent see your college    │
│ search progress and deadlines.      │
│                                     │
│ [Generate Parent Code]              │
│                                     │
│ They'll have read-only access.      │
│ You stay in control.                │
└─────────────────────────────────────┘

After clicking "Generate":
┌─────────────────────────────────────┐
│ Share This Code With Your Parent    │
├─────────────────────────────────────┤
│         X Y 3 K 9 M                 │
│         ╰─────────╯                 │
│    Expires in 7 days                │
│                                     │
│ [Copy Code] [Send via Text]         │
│                                     │
│ Your parent will enter this code    │
│ on the parent portal website.       │
└─────────────────────────────────────┘
```

---

### Parent Side (Parent Portal)

**New Features Needed:**
```javascript
// 1. Parent Registration
// Location: src/pages/ParentAuthPage.jsx

function registerParent(email, password) {
  // Create parent account
  const { user } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role: 'parent'
      }
    }
  });

  // Create profile
  await supabase
    .from('profiles')
    .insert({
      id: user.id,
      email,
      role: 'parent'
    });
}

// 2. Claim Code Entry
// Location: src/pages/ParentLinkStudentPage.jsx

function claimStudent(code) {
  // Validate code
  const { data: claimCode } = await supabase
    .from('parent_claim_codes')
    .select('*')
    .eq('code', code)
    .eq('status', 'active')
    .single();

  if (!claimCode || new Date(claimCode.expires_at) < new Date()) {
    throw new Error('Invalid or expired code');
  }

  // Mark code as claimed
  await supabase
    .from('parent_claim_codes')
    .update({
      status: 'claimed',
      claimed_by_parent_id: currentParent.id,
      claimed_at: new Date()
    })
    .eq('code', code);

  // Create shadow profile if needed
  const studentProfile = await getOrCreateStudentProfile(claimCode.student_anonymous_id);

  // Link parent to student
  await supabase
    .from('parent_student_links')
    .insert({
      parent_id: currentParent.id,
      student_id: studentProfile.id,
      student_anonymous_id: claimCode.student_anonymous_id,
      linking_method: 'claim_code',
      created_by: 'student'
    });

  return studentProfile;
}
```

**UI/UX Flow:**
```
Parent Portal - Link Student:
┌─────────────────────────────────────┐
│ Connect to Your Child               │
├─────────────────────────────────────┤
│ Ask your child for their Parent     │
│ Access Code from the PathWiz app.   │
│                                     │
│ Enter 6-Character Code:             │
│ [_] [_] [_] [_] [_] [_]            │
│                                     │
│ [Link to Child's Account]           │
│                                     │
│ Don't have a code?                  │
│ Ask your child to generate one in   │
│ their Settings → Parent Access.     │
└─────────────────────────────────────┘

After successful claim:
┌─────────────────────────────────────┐
│ ✅ Connected to Sarah's Profile      │
├─────────────────────────────────────┤
│ You can now view:                   │
│ • College matches                   │
│ • Application deadlines             │
│ • Progress updates                  │
│                                     │
│ [Go to Dashboard]                   │
└─────────────────────────────────────┘
```

---

## 📊 Success Metrics

### Launch Goals (Week 1-2)

- **Technical:**
  - ✅ Code generation works 100% of time
  - ✅ Code claiming success rate > 95%
  - ✅ Shadow profiles create correctly
  - ✅ Zero parent access to wrong student
  - ✅ No security vulnerabilities

- **User Adoption:**
  - 🎯 10% of students generate parent code
  - 🎯 80% of generated codes get claimed
  - 🎯 5% of total users have parent linked

### Month 1 Goals

- **Growth:**
  - 🎯 20% of students generate parent code
  - 🎯 15% of students have active parent link
  - 🎯 50+ parent accounts created

- **Satisfaction:**
  - 🎯 > 4.5/5 parent satisfaction score
  - 🎯 < 5% support tickets about linking
  - 🎯 Parents report "feeling informed"

### Month 3 Goals

- **Maturity:**
  - 🎯 30% of students have parent linked
  - 🎯 200+ active parent accounts
  - 🎯 Parents become referral source (invite other parents)
  - 🎯 Feature ranked as top differentiator in user surveys

---

## 🚨 Risks & Mitigations

### Risk 1: Code Sharing (Student Reluctance)

**Risk:** Students don't want to share progress with parents

**Mitigation:**
- Make it optional (never forced)
- Show value: "Parents can help with deadlines"
- Privacy controls: Student can revoke access
- Read-only: Parent can't edit student data
- Messaging: "Stay connected, not controlled"

---

### Risk 2: localStorage Data Loss

**Risk:** Student clears cache, loses profile, parent portal breaks

**Mitigation:**
- Shadow profile in Supabase persists
- Prompt student to create account: "Don't lose your progress"
- Export localStorage to Supabase when parent links
- Graceful degradation: Parent sees "last synced" date
- Encourage account creation without forcing it

---

### Risk 3: Code Security (Brute Force)

**Risk:** Someone could guess 6-digit codes

**Mitigation:**
- Rate limiting on code attempts (3 tries per hour)
- Short expiration (7 days)
- One-time use (consumed after claim)
- 36^6 = 2.1 billion possible combinations
- Ban IPs after 10 failed attempts

---

### Risk 4: FERPA Compliance (18+ Students)

**Risk:** Parent accessing 18+ student data without consent

**Mitigation:**
- Student-initiated model (student generates code)
- Log who created link (student vs parent)
- Ask student age during profile setup
- For 18+, require explicit consent checkbox
- Provide "Revoke Parent Access" option

---

### Risk 5: Parent Overreach (Helicopter Parenting)

**Risk:** Parents micromanaging, causing student stress

**Mitigation:**
- Read-only access (parent can't edit)
- Student can revoke anytime
- Messaging: "Support, don't control"
- Parent education: "How to help without helicoptering"
- Student notifications if parent views excessively (future)

---

## 🎨 Alternative: What If We Go Parent-First?

**Scenario:** What if we target parents as primary customers?

**Parent-First Model:**
- Parent signs up and pays (subscription)
- Parent creates profiles for multiple children
- Parent invites children to claim profiles
- Parent controls billing and family account

**Pros:**
- ✅ Parents are buyers (easier monetization)
- ✅ Family subscription model (higher LTV)
- ✅ Parent drives adoption (pulls reluctant students in)
- ✅ Appeals to helicopter parents (larger market)

**Cons:**
- ❌ Flips PathWiz's student-first brand
- ❌ Students may reject parent-created profiles
- ❌ Less authentic (parent-entered data inaccurate)
- ❌ Reduces student agency
- ❌ FERPA complications for 18+ students

**Decision:** Recommend starting student-first (aligns with current success), consider parent-first for future family tier.

---

## 🔄 Comparison Matrix

| Criterion | Claim Code (Option A) | Email Link (Option B) | Parent Creates (Option C) | Hybrid (Option D) |
|-----------|---------------------|---------------------|------------------------|----------------|
| Works with guest students | ✅ Yes | ⚠️ Requires email | ✅ Yes | ✅ Yes |
| Student maintains control | ✅ Yes | ✅ Yes | ⚠️ Parent initiates | ✅ Depends on path |
| FERPA compliant (18+) | ✅ Student initiates | ✅ Student approves | ⚠️ Gray area | ✅ Depends on path |
| Simple UX | ✅ 6-digit code | ⚠️ Email loops | ⚠️ Profile claiming | ❌ Complex |
| Development time | ✅ 2-3 days | ✅ 2-3 days | ⚠️ 3-4 days | ❌ 5-7 days |
| Low friction | ✅ Very low | ⚠️ Medium | ✅ Low | ⚠️ Depends |
| Aligns with PathWiz philosophy | ✅ Perfect fit | ⚠️ Breaks guest-first | ❌ Flips control | ⚠️ Unclear |
| Industry standard | ⚠️ Novel | ✅ Standard | ⚠️ Uncommon | ⚠️ No standard |

**Winner:** Option A (Claim Code System)

---

## 📖 Sources & Research

- [Scoir Parent Account Linking](https://help.scoir.com/article/vvzwsgqgvr-for-parents-guardians-managing-your-account-linking-to-students)
- [University Parent/Guest Access - ASU](https://registrar.asu.edu/parent-guest-access)
- [University Parent/Guest Access - UMN](https://onestop.umn.edu/personal-information/parent-and-guest-access)
- [Google Family Link FAQ](https://families.google/familylink/faq/)
- [Apple Family Sharing Setup](https://support.apple.com/en-us/108380)
- [What is FERPA - Student Privacy](https://studentprivacy.ed.gov/faq/what-ferpa)
- [FERPA Eligible Student Definition](https://studentprivacy.ed.gov/content/eligible-student)
- [Anonymous User Conversion Best Practices - Descope](https://www.descope.com/blog/post/descope-flows-anonymous-users)
- [Converting Anonymous Visitors - WebEngage](https://webengage.com/blog/convert-anonymous-visitors-into-customers/)
- [Profile Merging & Identity Resolution - Woopra](https://docs.woopra.com/docs/unique-identifiers-and-profile-merging)
- [User Identification Best Practices - Segment](https://segment.com/docs/connections/spec/best-practices-identify/)
- [Anonymous vs Known Profiles - Salesforce](https://help.salesforce.com/s/articleView?id=sf.c360_a_identity_resolution_summary_anonymous_vs_known_profiles.htm&language=en_US&type=5)

---

## ✅ Final Recommendation

### **Build Option A: Claim Code System**

**Implementation Timeline:**
- **Research:** ✅ Complete (this document)
- **Design:** 1 day (UI mockups + database schema)
- **Development:** 2-3 days (student side + parent side)
- **Testing:** 1 day (security, UX, edge cases)
- **Launch:** 4-5 days total

**Why This Wins:**
1. Preserves PathWiz's successful guest-first model
2. Student-controlled (FERPA friendly)
3. Simple UX (6-digit code)
4. Fast to build and ship
5. Room to add other methods later

**Next Steps (When Approved):**
1. Create detailed UI mockups
2. Finalize database schema
3. Build student-side code generation
4. Build parent-side code claiming
5. Implement shadow profile system
6. Test with beta users
7. Launch parent portal

---

**Document Created:** November 30, 2025
**Status:** ✅ Research Complete - Awaiting Execution Decision
**Recommendation:** Proceed with Option A (Claim Code System)

