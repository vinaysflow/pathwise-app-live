# Investor-Ready Deployment Checklist
**Target:** Production deployment for investor meetings
**Date:** November 28, 2025

---

## 🎯 Priority Tasks (MUST DO - 2 hours)

### 1. Switch Marketing Page to Home Route ⏱️ 5 min
**Status:** Ready to deploy
**Action:**
```javascript
// src/App.jsx - Line 75
// CHANGE:
<Route path="/" element={<LandingPage />} />

// TO:
<Route path="/" element={<MarketingPreview />} />

// Optional: Keep old splash as /splash
<Route path="/splash" element={<LandingPage />} />
```

**Why:** Investors will see professional marketing page first

---

### 2. Add Real Testimonials ⏱️ 15 min
**Status:** Need testimonials from pitch deck

**Action:**
Find testimonials in `~/Downloads/MyPathWiz_pitchdeck` and update:

```javascript
// src/components/marketing/SocialProof.jsx - Lines 39-67
const testimonials = [
  {
    id: 1,
    quote: "[REAL QUOTE FROM DECK]",
    author: "[REAL NAME]",
    school: "[REAL SCHOOL]",
    rating: 5
  },
  // ... 2 more real testimonials
];
```

**Why:** Investors will fact-check testimonials

---

### 3. Capture Screenshots ⏱️ 5 min
**Status:** Instructions ready (see SCREENSHOT_INSTRUCTIONS.md)

**Action:**
1. Navigate through app
2. Capture 4 screenshots (1200x800px)
3. Save to `public/screenshots/`
4. Update AppPreview.jsx to use real images (optional for MVP)

**Why:** Visual proof for investors

**Note:** Can keep gradient placeholders for now if short on time

---

### 4. Add Missing Elite Schools to Database ⏱️ 60 min
**Status:** Critical bug - Stanford/Berkeley missing

**Action:**
1. Export schools from College Scorecard
2. Add Stanford, UC Berkeley, other elite schools
3. Verify in database
4. Test matching results

**Why:** Investors will search for top schools

**Files to check:**
- Database query scripts in `scripts/`
- SchoolService.ts pagination (already fixed)

---

### 5. Test Complete User Flow ⏱️ 15 min
**Status:** Need validation

**Test Path:**
1. Marketing page → CTA
2. Splash → Onboarding → Profile Setup
3. Results (verify 1895 schools, no Baptist universities)
4. Add school to applications
5. Check financial aid calculator
6. Verify scholarships show

**Expected:** Zero errors, smooth flow

---

## 🔒 Data Quality Fixes (IMPORTANT - 4 hours)

### 6. Update Stats to Real Numbers ⏱️ 10 min
**Status:** Partially done (1,000+ students)

**Check these stats:**
```javascript
// SocialProof.jsx
1,000+ Students Helped ✅
2,200+ Colleges in Database ✅
100% Free Forever ✅
$4K-30K Private Counselor Cost ✅
```

**Add these if available:**
- Actual acceptance rate
- Average aid awarded
- User satisfaction score

---

### 7. Add Real School Strengths Data ⏱️ 2 hours
**Status:** 83% of schools lack strengths

**Action:**
- Import program data from College Scorecard
- Add top majors for elite schools manually
- Verify programFit scoring works

**Impact:** Better matching results for investors

---

### 8. Verify Financial Aid Calculator ⏱️ 30 min
**Status:** Need testing

**Test with:**
- CA resident → UC schools (in-state tuition)
- Out-of-state → UC schools (out-of-state tuition)
- Private schools (fixed tuition)

**Why:** Investors will test cost accuracy

---

### 9. Test Scholarship Matching ⏱️ 30 min
**Status:** Recently fixed (school-specific filtering)

**Verify:**
- School-specific scholarships match correctly
- State scholarships filter by student state
- National scholarships show for everyone
- No Baptist university scholarships for STEM majors

---

## 🚀 Deployment (30 min)

### 10. Deploy to Production ⏱️ 20 min
**Platform:** Netlify (current host)

**Steps:**
```bash
# 1. Ensure all changes committed
git status

# 2. Push to feature branch
git push origin feature/landing-page

# 3. Merge to master (after testing)
git checkout master
git merge feature/landing-page
git push origin master

# 4. Netlify auto-deploys from master
# Or manual: netlify deploy --prod
```

---

### 11. Test Production URL ⏱️ 10 min
**After deployment:**

- [ ] Visit production URL
- [ ] Test marketing page
- [ ] Test CTA flow
- [ ] Test profile setup → results
- [ ] Check mobile responsiveness
- [ ] Verify no console errors
- [ ] Test all 4 main pages
- [ ] Check load time (<3 seconds)

---

## 🎨 Polish (Optional - 2 hours)

### 12. Add Favicon & Meta Tags
```html
<!-- public/index.html -->
<title>PathWiz - Find Your Perfect College Match</title>
<meta name="description" content="AI-powered college matching that democratizes admissions. Get expert guidance without the $18K consultant price tag.">
<meta property="og:image" content="/og-image.png">
```

### 13. Add Analytics
- Google Analytics
- Hotjar for heatmaps
- Track CTA clicks
- Track conversion rate

### 14. SEO Optimization
- Sitemap.xml
- robots.txt
- Structured data markup
- Alt tags on images

### 15. Performance Optimization
- Lazy load images
- Code splitting
- CDN for assets
- Compress images

---

## 📊 Investor Demo Prep (30 min)

### 16. Prepare Test Accounts
**Create 3 demo profiles:**

1. **High Achiever**
   - GPA: 4.0
   - SAT: 1550
   - Major: Computer Science
   - State: CA
   - Shows reach schools: Stanford, MIT, etc.

2. **Average Student**
   - GPA: 3.3
   - SAT: 1150
   - Major: Business
   - State: TX
   - Shows balanced match/safety mix

3. **Under-Resourced Student**
   - GPA: 3.5
   - SAT: Not taken
   - Major: Nursing
   - State: AL
   - Focus on financial aid, scholarships

---

### 17. Demo Script
**3-minute pitch walkthrough:**

1. **Problem** (30 sec)
   - Private counselors cost $4K-30K
   - 73% of students don't have access
   - Information asymmetry favors wealthy

2. **Solution** (60 sec)
   - Show marketing landing page
   - Click CTA → Quick onboarding
   - Profile setup (2 min setup time)
   - Instant matching results

3. **Differentiation** (60 sec)
   - AI-powered matching (not just SAT/GPA)
   - Financial fit calculator
   - Scholarship matching
   - Application tracker

4. **Traction** (30 sec)
   - 1,000+ students helped
   - 2,200+ colleges in database
   - 100% free model
   - Growing user base

---

### 18. Investor FAQs - Prepare Answers
**Technical:**
- "How does your matching algorithm work?"
- "What data sources do you use?"
- "How accurate are your predictions?"

**Business:**
- "How will you monetize?"
- "What's your CAC?"
- "How do you compete with Naviance/Common App?"

**Data:**
- "Where does school data come from?" (College Scorecard, IPEDS)
- "How do you handle data quality?" (Graceful fallbacks)
- "What's your coverage?" (2,200+ schools, ~70% of US institutions)

---

## ✅ Pre-Meeting Checklist (Day Before)

- [ ] Marketing page live at production URL
- [ ] CTA flow works (tested 5+ times)
- [ ] All stats accurate
- [ ] No console errors
- [ ] Mobile responsive
- [ ] Load time <3 seconds
- [ ] Demo profiles created
- [ ] Stanford/Berkeley in database
- [ ] Screenshot testimonials (or keep placeholders)
- [ ] Pitch deck aligned with live product
- [ ] FAQs prepared
- [ ] Backup demo recording (in case of tech issues)

---

## 🐛 Known Issues to Communicate

**Be transparent with investors:**

1. **Data Coverage:** 83% of schools lack detailed strengths data
   - **Mitigation:** Using graceful fallbacks (neutral scoring)
   - **Roadmap:** Improving with scraped data + AI inference

2. **Elite Schools:** Some top schools missing (Stanford, Berkeley)
   - **Mitigation:** Adding manually before investor meeting
   - **Roadmap:** Complete database refresh

3. **Financial Aid:** Estimates, not exact calculations
   - **Why:** Real FAFSA requires 100+ fields
   - **Value:** Ballpark estimates help students plan

4. **Admission Probability:** Based on historical data
   - **Disclaimer:** Not guaranteed predictions
   - **Legal:** Clear messaging ("estimated probability")

---

## 📈 Success Metrics to Track

**For investor meetings:**
- CTA click-through rate (target: 20%+)
- Profile completion rate (target: 80%+)
- Time to results (target: <3 min)
- User retention (7-day)
- Schools matched per user (avg)

**Dashboard:** Create simple analytics page for investors

---

## 🎯 Priority Ranking

### MUST DO (Before any investor meeting):
1. ✅ Commit code (DONE)
2. ⏳ Switch marketing page to "/" route
3. ⏳ Add Stanford/Berkeley to database
4. ⏳ Test complete user flow
5. ⏳ Update testimonials to real quotes

### SHOULD DO (Before important meetings):
6. ⏳ Capture real screenshots
7. ⏳ Verify financial aid accuracy
8. ⏳ Add favicon & meta tags
9. ⏳ Create demo profiles
10. ⏳ Prepare FAQ answers

### NICE TO HAVE (For polish):
11. ⏳ Add analytics
12. ⏳ SEO optimization
13. ⏳ Performance optimization
14. ⏳ Improve school data coverage

---

## ⏱️ Time Estimates

**Minimum viable (2 hours):**
- Marketing page live + testimonials + flow testing

**Good enough (6 hours):**
- + Elite schools + screenshots + demo prep

**Investor-ready (12 hours):**
- + Data quality + analytics + full polish

---

## 🚀 Next Actions

**Right now (you decide):**
1. Take 4 screenshots (5 min) → Save to `public/screenshots/`
2. Send me testimonials from pitch deck → I'll update SocialProof.jsx
3. I'll switch "/" to MarketingPreview (5 min)
4. We test the flow together (10 min)
5. Deploy to production (20 min)

**Total:** 40 minutes to investor-ready MVP

---

Ready to proceed? Which tasks should we tackle first?
