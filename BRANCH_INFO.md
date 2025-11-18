# 🌳 GIT BRANCH STRUCTURE

**Date:** November 18, 2025
**Last Deployed:** master@ce2ce3a

---

## 📊 BRANCH OVERVIEW

### **master** (Production Branch)
- **Status:** ✅ DEPLOYED TO PRODUCTION
- **Latest Commit:** `ce2ce3a` - "docs: add deployment guide for production release"
- **Deployed To:** Netlify (pathwise-app-v3)
- **Database:** Production Supabase (federal aid + state filtering deployed)

**What's in Production:**
- ✅ Email gates removed (ResultsPage + ScholarshipsPage)
- ✅ 8 federal scholarship programs (Pell Grant, SEOG, etc.)
- ✅ 47 state scholarships with proper state filtering
- ✅ School matching algorithm
- ✅ Portfolio balancer
- ✅ Financial aid calculations

**Recent Commits:**
```
ce2ce3a docs: add deployment guide for production release
5741a62 fix: remove email gates causing regression on matching page
45e980b email gate fix
b17aa41 fix: prevent email gate modal from showing multiple times
41ec016 commit
```

---

### **feature/scholarship-matching-v2** (Development Branch)
- **Status:** 🚧 IN DEVELOPMENT
- **Based On:** master@ce2ce3a
- **Purpose:** Phase 2 scholarship matching improvements

**Planned Features:**
1. Hard requirement filtering (GPA/SAT minimums)
2. Scholarship metadata expansion (min_gpa, max_income, etc.)
3. Improved eligibility checking
4. Progressive profiling (add GPA/SAT collection)
5. Legitimacy scoring (verified scholarships only)

---

## 🔄 WORKFLOW

### **Making Changes:**
```bash
# You're already on feature/scholarship-matching-v2
git status

# Make changes, then commit
git add .
git commit -m "feat: add GPA filtering to scholarships"

# Push to remote
git push origin feature/scholarship-matching-v2
```

### **Merging to Production:**
```bash
# When feature is ready:
git checkout master
git merge feature/scholarship-matching-v2
git push origin master

# Deploy to production (Netlify + Supabase)
```

---

## 📝 CURRENT STATE SNAPSHOT

### **Production (master):**

**Frontend:**
- Build: `dist/` folder (654 modules)
- No email gates
- Clean imports
- 3,085 tests passing (94.1%)

**Backend:**
- 8 federal scholarships
- 47 state scholarships (all with state restrictions)
- 379 schools with financial data
- Matching algorithms functional

**Known Issues:**
- 192 test failures (pre-existing, not production-critical)
- Missing scholarship metadata (min_gpa, max_income)
- No demographic filtering yet

### **Development (feature/scholarship-matching-v2):**

**Starting Point:**
- Identical to master@ce2ce3a
- Clean slate for Phase 2 features

**Next Steps:**
1. Add scholarship schema fields (min_gpa, max_income, verified)
2. Implement hard requirement filtering
3. Test with real user data
4. Deploy when validated

---

## 🎯 DEPLOYMENT HISTORY

### Nov 18, 2025 - Production Release
- **Commit:** ce2ce3a
- **Changes:**
  - Removed email gates (UX regression fix)
  - Added federal scholarships (8 programs)
  - Fixed state filtering (47 scholarships)
- **Risk:** LOW
- **Result:** ✅ SUCCESS

---

## 🚨 IMPORTANT NOTES

### **DO NOT:**
- ❌ Commit directly to master (use feature branches)
- ❌ Force push to master (git push -f)
- ❌ Merge without testing
- ❌ Deploy without updating DEPLOY_NOW.md

### **DO:**
- ✅ Always create feature branches for new work
- ✅ Test locally before committing
- ✅ Write descriptive commit messages
- ✅ Update documentation when deploying

---

## 📞 NEED HELP?

**Check Current Branch:**
```bash
git branch
```

**See All Branches:**
```bash
git branch -a
```

**Switch Branches:**
```bash
git checkout master  # Production
git checkout feature/scholarship-matching-v2  # Development
```

**View Commit History:**
```bash
git log --oneline -10
```
