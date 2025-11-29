# Landing Page Testing Checklist
**Date:** November 28, 2025
**Test URL:** `http://localhost:3001/marketing-preview`

---

## 🎯 How to Access

1. **Open your browser**
2. **Navigate to:** `http://localhost:3001/marketing-preview`
3. **Should see:** Complete marketing landing page

---

## ✅ Testing Checklist

### 1. Page Load & Initial View
- [ ] Page loads without errors (check browser console)
- [ ] Navbar appears at top (logo + dark mode toggle + login)
- [ ] Hero section visible with headline "Find Your Perfect College Match"
- [ ] Primary CTA button: "Try it for FREE 🚀" is visible
- [ ] No layout issues or broken elements

### 2. Dark Mode Toggle
- [ ] Click moon icon in navbar
- [ ] All sections transition to dark mode smoothly
- [ ] Text remains readable (white text on dark background)
- [ ] Gradient backgrounds adapt correctly
- [ ] Toggle back to light mode - everything reverts

### 3. Scroll Through All Sections
**Scroll down and verify each section appears:**

#### Section 1: Hero (Top)
- [ ] Large headline with gradient text
- [ ] Subheadline readable
- [ ] CTA button has hover effect (scales up)

#### Section 2: ValueCards
- [ ] 4 cards visible (Goals, Fit, Career, Cost)
- [ ] Each card has icon, title, description, and bullet points
- [ ] Cards stack on mobile, grid on desktop
- [ ] Hover effects work (scale up slightly)

#### Section 3: AppPreview (NEW!)
- [ ] "See PathWiz in Action" header
- [ ] 4 gradient mockup cards visible
- [ ] Colors: Purple, Blue, Green, Orange
- [ ] Each card has icon (🎯 🏫 💰 📋)
- [ ] "Screenshot Preview" labels visible
- [ ] Hover effects work (shadow + scale)

#### Section 4: SocialProof (NEW!)
- [ ] "Trusted by Students Nationwide" header
- [ ] 4 stats visible: 10K+ students, 2.2K+ colleges, 100%, $15K
- [ ] Stats have gradient text
- [ ] "What Students Say" section below
- [ ] 3 testimonial cards with 5-star ratings
- [ ] Trust badges at bottom (Privacy, FERPA, No CC)

#### Section 5: FinalCTA (NEW!)
- [ ] Animated background gradients visible
- [ ] Urgency badge: "⏰ Application season is here"
- [ ] Large headline: "Ready to Find Your Perfect Colleges?"
- [ ] CTA button with arrow icon
- [ ] Hover effect: arrow slides right, button changes gradient
- [ ] 3 green checkmarks with trust elements

#### Section 6: Footer
- [ ] Copyright text visible
- [ ] Links: Privacy, Terms, Contact
- [ ] Footer is subtle but readable

### 4. CTA Button Testing

**Test Primary CTA (Hero Section):**
- [ ] Click "Try it for FREE 🚀" button
- [ ] Should see splash screen animation (PathWiz logo)
- [ ] After splash (~3 seconds), onboarding modal appears
- [ ] Modal shows consent + age verification

**Test Secondary CTA (Final Section):**
- [ ] Scroll to bottom FinalCTA section
- [ ] Click "Get Started - It's Free" button
- [ ] Should trigger same flow (splash → onboarding)

### 5. Responsive Design Testing

**Desktop (> 1024px):**
- [ ] All sections use full width appropriately
- [ ] ValueCards show 4 columns
- [ ] AppPreview shows 2 columns
- [ ] SocialProof shows 4-column stats, 3-column testimonials

**Tablet (768px - 1024px):**
- [ ] Navbar adjusts properly
- [ ] ValueCards show 2 columns
- [ ] Stats show 2x2 grid
- [ ] Testimonials show 2-3 columns

**Mobile (< 768px):**
- [ ] All content stacks vertically
- [ ] Text sizes adjust (smaller headings)
- [ ] Buttons remain tappable (good touch targets)
- [ ] No horizontal scroll
- [ ] Dark mode toggle accessible
- [ ] CTA buttons full-width or centered

### 6. Performance Testing
- [ ] Page loads in < 3 seconds
- [ ] Scroll is smooth (60fps)
- [ ] No janky animations
- [ ] Images/placeholders load instantly (all gradients, no external images)

### 7. Onboarding Flow Testing

**After clicking CTA:**
1. [ ] Splash screen shows (3 seconds)
2. [ ] Onboarding modal appears
3. [ ] Modal has:
   - [ ] "Welcome to PathWiz" text
   - [ ] Consent checkbox
   - [ ] Age verification (13+ or 18+)
   - [ ] Privacy policy link
   - [ ] "I Agree" button disabled until consent checked
4. [ ] Check consent → "I Agree" enables
5. [ ] Click "I Agree" → modal closes
6. [ ] Should navigate to `/profile-setup` automatically
7. [ ] Guest user created in background

### 8. Navigation Testing

**Navbar Links:**
- [ ] Click "PathWiz" logo → stays on same page (or refresh)
- [ ] Click "Login" button → navigates to `/auth` page
- [ ] Dark mode toggle works from anywhere on page

**Footer Links:**
- [ ] Privacy link clickable (may 404 if page doesn't exist - that's OK)
- [ ] Terms link clickable
- [ ] Contact link clickable

### 9. Browser Console Check
**Open DevTools (F12) → Console tab:**
- [ ] No red errors
- [ ] No 404s for missing images
- [ ] React warnings acceptable
- [ ] Network tab: All requests succeed

### 10. Edge Cases

**Rapid Clicking:**
- [ ] Click CTA button multiple times rapidly
- [ ] Should only trigger splash once (not multiple modals)

**Existing User:**
- [ ] If you're already logged in, page should still load
- [ ] May redirect to dashboard (check MarketingPreview logic)

**Browser Back Button:**
- [ ] After clicking CTA and seeing splash, click browser back
- [ ] Should return to marketing page (not break)

---

## 🐛 Issues to Report

If you find any issues, note:
1. **What section** - Which component has the issue?
2. **What happened** - Describe the bug
3. **Expected behavior** - What should happen?
4. **Browser** - Chrome, Firefox, Safari, etc.
5. **Screen size** - Desktop, tablet, mobile?
6. **Dark/Light mode** - Which mode was active?

---

## ✨ What's Working Correctly

After testing, you should see:
- ✅ Smooth scroll through 6 sections
- ✅ Multiple CTA conversion points
- ✅ Visual proof (AppPreview mockups)
- ✅ Social validation (stats + testimonials)
- ✅ Trust signals throughout
- ✅ Dark mode works everywhere
- ✅ CTA → Splash → Onboarding flow functional
- ✅ Responsive on all screen sizes
- ✅ No errors in console

---

## 📊 Optional Analytics Checks

**If you have analytics set up:**
- [ ] Check if pageview fires for `/marketing-preview`
- [ ] Check if CTA clicks are tracked
- [ ] Check scroll depth tracking

---

## 🎬 Next Steps After Testing

**If everything looks good:**
1. Take screenshots (optional, for documentation)
2. Test on mobile device (real phone, not just browser tools)
3. Ready to swap routes: `"/" → MarketingPreview`

**If issues found:**
1. Document them using the template above
2. I'll fix them before deploying
3. Re-test after fixes

---

## 🚀 Quick Test Command

**Open browser and paste this:**
```
http://localhost:3001/marketing-preview
```

**Then:**
1. Scroll through all sections (10 seconds)
2. Toggle dark mode (2 seconds)
3. Click CTA button (test flow)
4. Check mobile view (resize browser or use DevTools device mode)

**Total test time:** ~5 minutes

---

## 📝 Test Report Template

```
LANDING PAGE TEST REPORT
========================
Date: [Today's date]
Browser: [Chrome/Firefox/Safari]
Device: [Desktop/Tablet/Mobile]

✅ PASSED:
- [List what worked]

❌ FAILED:
- [List any issues]

🤔 SUGGESTIONS:
- [Any improvements or feedback]

READY TO DEPLOY? [YES/NO]
```

---

## 🎯 Success Criteria

**Page is ready to deploy if:**
- ✅ All 6 sections render correctly
- ✅ Dark mode works
- ✅ Both CTAs trigger splash screen
- ✅ Responsive on mobile
- ✅ No console errors
- ✅ Onboarding flow works

---

Happy testing! Let me know what you find. 🚀
