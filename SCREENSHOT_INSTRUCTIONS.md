# Screenshot Capture Instructions

## 📸 Manual Screenshot Guide (5 minutes)

### Setup
1. Open app in browser: `http://localhost:3001`
2. Use browser window size: **1200x800px** (or use DevTools device toolbar)
3. Use screenshot tool:
   - **Mac:** Cmd+Shift+4 → drag to select area
   - **Windows:** Snipping Tool
   - **Browser:** DevTools → Cmd+Shift+P → "Capture screenshot"

---

### Screenshot 1: Results Page (`results-page.png`)
**What to capture:** College matching results with reach/match/safety schools

1. Complete profile setup (if haven't already):
   - GPA: 3.5
   - SAT: 1300
   - State: CA
   - Major: Computer Science
   - Budget: $30,000

2. Navigate to `/results`

3. Wait for schools to load

4. Capture screenshot showing:
   - ✅ Match schools section
   - ✅ Reach schools section
   - ✅ Safety schools section
   - ✅ School cards with details

5. Save as: `public/screenshots/results-page.png`

---

### Screenshot 2: School Search (`school-search.png`)
**What to capture:** School search/browse page

1. Navigate to `/school-search`

2. Let schools load

3. Capture screenshot showing:
   - ✅ Search/filter interface
   - ✅ School cards grid
   - ✅ School details visible

4. Save as: `public/screenshots/school-search.png`

---

### Screenshot 3: Financial Aid (`financial-aid.png`)
**What to capture:** Financial aid calculator page

1. Navigate to `/financial-aid`

2. Wait for page to render

3. Capture screenshot showing:
   - ✅ Financial aid calculator
   - ✅ Net price estimates
   - ✅ Scholarship information

4. Save as: `public/screenshots/financial-aid.png`

---

### Screenshot 4: Applications (`applications.png`)
**What to capture:** Application tracker dashboard

1. Navigate to `/applications`

2. Add 1-2 schools to applications (if empty):
   - Go to results → click "Add to Applications"

3. Return to `/applications`

4. Capture screenshot showing:
   - ✅ Application tracker
   - ✅ School cards
   - ✅ Deadlines/status

5. Save as: `public/screenshots/applications.png`

---

## 📁 File Specs

- **Format:** PNG
- **Dimensions:** 1200x800px (3:2 ratio)
- **Quality:** High (no compression)
- **Location:** `public/screenshots/`

**Files needed:**
```
public/screenshots/
├── results-page.png      (1200x800px)
├── school-search.png     (1200x800px)
├── financial-aid.png     (1200x800px)
└── applications.png      (1200x800px)
```

---

## 🔄 Update AppPreview Component

After saving screenshots, update AppPreview.jsx:

```javascript
// Change from gradient placeholders to real images:
<img
  src="/screenshots/results-page.png"
  alt="PathWiz Results Page"
  className="w-full h-64 object-cover"
/>
```

---

## ✅ Quick Checklist

- [ ] Browser set to 1200px width
- [ ] Captured results-page.png
- [ ] Captured school-search.png
- [ ] Captured financial-aid.png
- [ ] Captured applications.png
- [ ] All files in `public/screenshots/`
- [ ] Files are PNG format
- [ ] Screenshots show actual data (not empty)
- [ ] Updated AppPreview.jsx (optional)

---

## 🎯 Tips

- **Use dark mode?** Choose light mode for screenshots (more universal)
- **Show real data:** Make sure profile has been completed
- **Crop cleanly:** No browser chrome (address bar, bookmarks)
- **Consistent theme:** All screenshots should match visually

---

## 🚀 Faster Alternative

If you want me to help, you can:
1. Take the 4 screenshots manually
2. Save them to `public/screenshots/`
3. Tell me when done
4. I'll update AppPreview.jsx to use them

**Estimated time:** 5 minutes for all 4 screenshots

---

Ready to proceed?
