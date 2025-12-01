# Quick Start: Merge scholarship-matching-v2 → master

**Read this FIRST, then open MERGE_PLAN.md for full details**

---

## ⚡ 5-Minute Overview

**What we're doing:**
Merging 38 commits from `scholarship-matching-v2` (advanced matching algorithm) into `master` (investor-ready marketing).

**Risk level:** 🔴 HIGH
**Time needed:** 2-3 hours (uninterrupted)
**Success rate:** 95% (if you follow the plan)

---

## 📋 Before You Start

### Do you have:
- [ ] 3 hours of uninterrupted time?
- [ ] Current master working on https://pathwise-app-v3.netlify.app?
- [ ] Ability to rollback if needed?
- [ ] This plan printed or on second monitor?

**If NO to any:** Wait until you do.

---

## 🎯 The Plan (High Level)

### Phase 1: Backup (5 min)
```bash
git checkout master
git branch backup-master-nov30
cp -r dist dist-backup-nov30
```

### Phase 2: Create Merge Branch (2 min)
```bash
git checkout -b merge/scholarship-to-master
git merge feature/scholarship-matching-v2
```

**Expected:** Merge conflicts (normal!)

### Phase 3: Resolve Conflicts (30-60 min)
**Main conflicts:**
1. **ResultsPage.jsx** - Keep state filter + algorithm improvements
2. **Marketing components** - Keep ALL from master (new files)
3. **SchoolService.ts** - Keep scholarship version
4. **OnboardingModal.jsx** - Keep master version

**For each conflict:**
```bash
# 1. Open file in VS Code
# 2. Look for <<<<<<< HEAD markers
# 3. Keep BOTH changes (merge intelligently)
# 4. Test the fix
# 5. git add <file>
```

### Phase 4: Build & Test (60-90 min)
```bash
npm run build  # Must succeed
npm run dev    # Start server
```

**Then run tests from MERGE_TEST_RESULTS.md:**
- Level 1: Build ✅ (5 min)
- Level 2: Core features ✅ (20 min)
- Level 3: Bug regression ✅ (15 min)
- Level 4: New features (10 min)
- Level 5: Performance (10 min)
- Level 6: Mobile (10 min)

### Phase 5: Deploy (20 min)
```bash
git checkout master
git merge merge/scholarship-to-master
npm run build
netlify deploy --prod
# OR drag dist to Netlify
```

### Phase 6: Verify (10 min)
Visit https://pathwise-app-v3.netlify.app
- [ ] Marketing page loads
- [ ] Complete user flow works
- [ ] Stanford appears for CA student

---

## 🚨 Critical Tests (MUST PASS)

### Test 1: Does it build?
```bash
npm run build
```
**Must show:** `✓ built in X.XXs`
**Red flag:** Any error

### Test 2: Marketing page perfect?
Visit `http://localhost:3000/`
- [ ] Dark mode by default
- [ ] "It's Not Information — It's Execution" visible
- [ ] 4 screenshots render (not gradients)
- [ ] Privacy/Terms/Contact links work

**Must:** All pass (investor priority)

### Test 3: User flow works?
Complete journey:
1. Marketing → Click "Try it for FREE"
2. Age verification → "Yes, I'm 13+"
3. Consent → "I Accept"
4. Profile → Fill all 6 fields → Submit
5. Email modal → "Skip for now"
6. Results → See reach/match/safety schools
7. State filter → Works
8. Add to Applications → Stanford → Works

**Must:** All steps complete

### Test 4: Stanford bug fixed?
Profile: GPA 3.9, SAT 1410, CA
- [ ] Stanford appears in Reach
- [ ] State filter: Shows in "Home State (CA)"

**Must:** Both pass

### Test 5: No console errors?
Open DevTools → Console
- [ ] No red errors
- [ ] No "acceptance rate > 1" warnings

**Must:** Clean console

---

## ✅ If All Critical Tests Pass

You're good to deploy! 🚀

```bash
git checkout master
git merge merge/scholarship-to-master
npm run build
netlify deploy --prod
```

---

## ❌ If Any Critical Test Fails

**STOP. DO NOT DEPLOY.**

### Rollback:
```bash
git checkout master
git reset --hard backup-master-nov30
```

### Fix the issue:
1. Document what failed in MERGE_TEST_RESULTS.md
2. Fix on merge branch
3. Re-test
4. Try again

---

## 🚫 Emergency Rollback

If you already deployed and it's broken:

```bash
# Restore old code
git checkout master
git reset --hard backup-master-nov30

# Rebuild
npm run build

# Redeploy old version
netlify deploy --prod
# OR drag dist-backup-nov30 to Netlify
```

**Time:** 5 minutes to restore

---

## 📞 When to Stop

### Stop if:
- Build fails
- Marketing page broken
- User flow broken
- Stanford missing
- Console full of errors
- Time limit exceeded (3+ hours)

**Better to rollback and retry later than ship broken code.**

---

## 🎯 Success = All 5 Critical Tests Pass

1. ✅ Build completes
2. ✅ Marketing page perfect
3. ✅ User flow works end-to-end
4. ✅ Stanford bug stays fixed
5. ✅ No console errors

**If all 5 pass:** Deploy with confidence
**If 1+ fails:** Rollback and fix

---

## 📚 Full Documentation

- **MERGE_PLAN.md** - Complete 558-line detailed plan
- **MERGE_TEST_RESULTS.md** - 375-line test checklist (fill this out)
- **This file** - Quick start guide

---

## ⏱️ Time Checkpoints

- **30 min:** Should have conflicts resolved and building
- **90 min:** Should have all tests run and documented
- **2 hours:** Should be deploying or fixing final issues
- **3 hours:** Should be deployed and verified

**If behind schedule:** Re-evaluate if today is right day

---

## 🎓 Key Insights

**Why this merge is complex:**
- 38 commits diverged from master
- Core algorithm changes
- Marketing page must stay perfect (investor priority)
- Data integrity must be maintained (Stanford bug)

**Why testing is thorough:**
- Marketing page = revenue
- Broken algorithm = angry users
- Stanford bug = credibility loss
- Bad merge = days of fixes

**Why we have rollback:**
- Safety net
- Confidence to try
- Fast recovery
- Learn from attempts

---

## ✍️ Your Checklist

Before starting:
- [ ] Read this file completely
- [ ] Open MERGE_TEST_RESULTS.md in editor
- [ ] Have 3 hours free
- [ ] Laptop charged
- [ ] Coffee ready ☕
- [ ] Second monitor helpful (view plan while working)

During merge:
- [ ] Document EVERYTHING in MERGE_TEST_RESULTS.md
- [ ] Test after EVERY conflict resolution
- [ ] Take breaks if frustrated
- [ ] Don't rush

After merge:
- [ ] Verify live site works
- [ ] Monitor for 24 hours
- [ ] Celebrate if successful 🎉
- [ ] Document lessons learned

---

**You've got this! The plan is solid. Follow it step by step.** 💪

**Questions?** Review MERGE_PLAN.md section by section.

**Nervous?** That's good - it means you care about quality.

**Ready?** Start with Phase 1 (Backup).
