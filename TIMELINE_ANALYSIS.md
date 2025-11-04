# Timeline/Calendar Analysis - Component #41

## Key Findings from Legacy Code

### 1. Deadline Management (Lines 5360-5449)
- **iCal Export**: `exportDeadlinesToCalendar()` - Creates .ics files for Google/Outlook/Apple Calendar
- **Deadline Generation**: `generateCollegeDeadlines()` - Creates standard milestones from matched schools
- **Standard Deadlines**:
  - Early Decision: Nov 1
  - Early Action: Nov 15
  - Regular Decision: Jan 1
  - FAFSA: Mar 1

### 2. Urgency Calculation (Lines 8188-8309, 15548-15588)
- **Days Until Deadline**: Calculated as `Math.floor((deadline - now) / (1000 * 60 * 60 * 24))`
- **Urgency Levels**:
  - Overdue: `daysUntilDeadline < 0` → Red, "⚠️ Overdue"
  - Critical: `daysUntilDeadline === 0` → "🚨 Due Today"
  - High: `daysUntilDeadline < 7` → Yellow, "⏰ Xd"
  - Medium: `daysUntilDeadline < 30` → Urgent flag
  - Normal: `daysUntilDeadline >= 30`

### 3. Timeline Events (Lines 3517-3553)
- Student activity timeline with milestones
- Event types: 'milestone', 'activity', 'note'
- Sample events: "Completed essay review", "College list finalized", "Requested letter of recommendation"

### 4. Milestone Types Identified
- **Test Dates**: SAT, ACT, AP exams
- **Application Deadlines**: ED, EA, RD, Rolling
- **Financial Aid**: FAFSA, CSS Profile
- **Decisions**: ED results (mid-Dec), EA results (mid-Dec), RD results (late-Mar)
- **Post-Decision**: Enrollment deposit (May 1), Housing deposit
- **Other**: Campus visits, scholarship deadlines, recommendation requests

### 5. Priority Levels
- High: ED, EA, FAFSA
- Medium: RD
- Low: Not specified

## Implementation Notes

1. **Use Date objects** for all date handling
2. **Support reminders** for upcoming deadlines
3. **Link to schools/applications** via IDs
4. **Track completion** with completion date
5. **Calculate urgency** based on days until deadline
6. **Support custom milestones** beyond standard types
7. **Persist to localStorage** for offline access

## Integration Points

- **Component #38 (Applications)**: Link milestones to specific applications
- **Component #49 (Notifications)**: Trigger reminders for upcoming deadlines
- **Scholarship Database**: Import scholarship deadlines
- **College Matches**: Auto-generate deadlines from matched schools
