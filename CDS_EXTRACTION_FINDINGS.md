# CDS Extraction Analysis - Findings and Recommendations

## Executive Summary

After comprehensive analysis and testing of the CDS (Common Data Set) extraction system, here are the key findings:

### Current Situation
- **Database**: 1,000 schools currently loaded
- **Coverage**: 41.2% have SAT scores, 38.8% have ACT scores
- **Missing Data**: 566 schools (56.6%) missing all test scores

### Improved Extractor Performance
- ✅ **Yale Format**: Perfect extraction (1480-1560 SAT, 33-35 ACT)
- ✅ **Harvard Format**: Successfully handles concatenated sections (1510-1580 SAT composite)
- ✅ **UNC Format**: Good SAT extraction (1400-1530)

### Real-World Testing Results
- **Sample 1 (20 specialized schools)**: 0% success - mostly graduate/medical schools without CDS
- **Sample 2 (19 major universities)**: 17/19 already had scores from College Scorecard import
- **UCLA & Berkeley**: CDS pages found but require HTML parsing (not PDF direct download)

## Key Findings

### 1. College Scorecard Already Covers Top Universities

The recent College Scorecard import already captured data for most major universities:
- Stanford, MIT, Harvard, Yale, Princeton - ✅ Have scores
- All Ivy League schools - ✅ Have scores
- Top public schools (Michigan, Virginia) - ✅ Have scores

**Only 2 major schools missing**: UCLA and Berkeley (CDS pages found)

### 2. Schools Missing Data Are Typically:
- Graduate-only institutions
- Medical/law/dental schools
- Specialized vocational schools
- Seminary and religious institutions
- Small private colleges

Many of these schools:
- Don't publish CDS files
- Don't require SAT/ACT (graduate admissions use different criteria)
- Have very small undergraduate programs or none at all

### 3. CDS Extraction Challenges

**URL Finding Issues**:
- No manual mapping file exists yet (`cds_url_mapping.json` missing)
- Automatic search relies on Google Custom Search API (requires API key)
- Many schools host CDS on IR pages requiring HTML parsing, not direct PDF links

**PDF Format Variations**:
- ✅ Our extractor handles Yale, Harvard, UNC formats well
- ❓ Unknown formats exist for smaller schools
- Some schools publish as Excel/Word instead of PDF

### 4. Coverage Improvement Potential

**Realistic Estimate**:
- Of 566 schools missing scores, estimate only **~200 (35%)** are undergraduate institutions that:
  - Require SAT/ACT for admission
  - Actually publish CDS files
  - Have data we can extract

**Expected Improvement**:
- Current: 412 schools with SAT scores (41.2%)
- After CDS extraction: ~480-500 schools (48-50%)
- **Absolute improvement: +8-9 percentage points**

## Recommendations

### Option 1: Focus on Manual Mapping for Top Schools ⭐ RECOMMENDED

**Approach**: Create manual CDS URL mappings for ~50-100 most popular schools

**Pros**:
- High success rate (80-90% of mapped schools)
- Targets schools students actually care about
- Low maintenance burden
- Predictable outcomes

**Cons**:
- Manual effort to find URLs
- Doesn't scale to all 566 schools

**Estimated Impact**: +40-70 schools with complete data

**Implementation**:
1. Create `scripts/data-import/data/cds_url_mapping.json`
2. Add top 50 schools with direct PDF URLs
3. Run targeted extraction
4. Validate and update database
5. Commit changes

**Time Required**: 4-6 hours total

---

### Option 2: Full Automated Extraction with Google API

**Approach**: Set up Google Custom Search API and attempt all 566 schools

**Pros**:
- Comprehensive coverage attempt
- Automated after setup
- May find unexpected CDS files

**Cons**:
- Requires Google API key ($5/1000 queries)
- Cost: ~$3-4 for full extraction
- Lower success rate (20-30% estimated)
- Many false positives (grad schools, etc.)
- Maintenance burden for URL changes

**Estimated Impact**: +110-170 schools with data

**Implementation**:
1. Set up Google Custom Search API
2. Configure search engine for CDS PDFs
3. Run batch extraction on all 566 schools
4. Manual validation of results
5. Update database

**Time Required**: 8-12 hours total
**Cost**: $3-4 in API fees

---

### Option 3: Hybrid Approach (Manual + Selective Automation)

**Approach**: Manual mapping for top schools + Google API for state flagship universities

**Pros**:
- Best ROI on time investment
- Targets high-value schools
- Manageable scope

**Cons**:
- Still leaves many schools without data
- Partial API costs

**Estimated Impact**: +80-120 schools with data

---

### Option 4: Accept Current Coverage and Focus on UX ⭐ PRAGMATIC CHOICE

**Approach**: Use College Scorecard data (41.2% SAT coverage) and focus development on user experience

**Rationale**:
- Most popular schools already have data
- Diminishing returns on CDS extraction
- Time better spent on product features
- Users can self-report scores if needed

**Pros**:
- Zero additional effort
- Can always add CDS later
- Focus on MVP launch
- 41% coverage is reasonable for v1

**Cons**:
- Some schools missing data
- Competitive products may have more coverage

**Estimated Impact**: 0 new schools, but faster time to market

---

## Decision Matrix

| Option | Time | Cost | Schools Added | Coverage | Complexity | Maintenance |
|--------|------|------|---------------|----------|------------|-------------|
| **Manual Mapping** | 4-6h | $0 | +40-70 | ~46-48% | Low | Low |
| **Full API** | 8-12h | $4 | +110-170 | ~52-58% | High | High |
| **Hybrid** | 6-8h | $2 | +80-120 | ~49-53% | Medium | Medium |
| **Accept Current** | 0h | $0 | 0 | 41.2% | None | None |

## Technical Notes

### Improved Extractor (cdsScraper.cjs:390-407)

Added Strategy 2b to handle Harvard-style format:
```javascript
// Strategy 2b: Harvard-style separate sections (concatenated without SAT Composite line)
// Pattern: "SAT Evidence-Based Reading 740760780" and "SAT Math770790800"
if (!data.sat_25th || !data.sat_75th) {
  const satReadingMatch = cdsText.match(/SAT Evidence-Based Reading\s*([0-9]{9})/i);
  const satMathMatch = cdsText.match(/SAT Math\s*([0-9]{9})/i);

  if (satReadingMatch && satMathMatch) {
    // Extract 25th and 75th percentiles from each section
    const reading25 = parseInt(satReadingMatch[1].substring(0, 3));
    const reading75 = parseInt(satReadingMatch[1].substring(6, 9));
    const math25 = parseInt(satMathMatch[1].substring(0, 3));
    const math75 = parseInt(satMathMatch[1].substring(6, 9));

    // Composite = Reading + Math
    data.sat_25th = reading25 + math25;
    data.sat_75th = reading75 + math75;
  }
}
```

### Test Results Summary

**Validated Formats**:
- ✅ Yale: Space-separated table format
- ✅ Harvard: Concatenated sections without composite
- ✅ UNC: Standard composite format

**Missing Infrastructure**:
- ❌ No `cds_url_mapping.json` file
- ❌ No Google Custom Search API configured
- ❌ HTML page crawler for IR websites

## Conclusion

**Recommendation**: Proceed with **Option 1 (Manual Mapping)** or **Option 4 (Accept Current Coverage)**

### If Time Allows (Option 1):
1. Create manual mapping for top 50-100 schools
2. Run targeted extraction
3. Update database with new scores
4. Document coverage improvement

### If Prioritizing Launch (Option 4):
1. Document current 41.2% SAT coverage as known limitation
2. Add "Report Scores" feature for missing schools
3. Plan CDS extraction for post-launch improvement
4. Focus development time on core features and UX

**Final Data Coverage Status**:
- Acceptance Rate: 698/1000 (69.8%) ✅ Good
- SAT Scores: 412/1000 (41.2%) ⚠️ Moderate
- ACT Scores: 388/1000 (38.8%) ⚠️ Moderate
- Enrollment: 866/1000 (86.6%) ✅ Good

The question is: **Is 41% test score coverage sufficient for MVP launch?**

Most likely **yes**, because:
- Top universities all have scores
- Popular state flagships have scores
- Schools missing data are often specialized/graduate-focused
- Users can provide their own scores for matching

---

*Analysis Date: 2025-11-19*
*Analyst: Claude (Anthropic)*
*Data Source: Supabase schools table (1,000 records)*
