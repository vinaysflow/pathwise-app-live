# Timeline Service

College application timeline and milestone tracking.

## Features

- Milestone management (tests, applications, decisions, etc.)
- Deadline tracking with urgency levels
- Overdue detection and alerts
- Calendar helpers for academic year
- Timeline statistics and analytics

## Usage

```typescript
import { TimelineManager } from '@/services/timeline';

const timeline = new TimelineManager();

// Add milestone
const milestone = timeline.addMilestone({
  type: 'application',
  title: 'Stanford Early Decision',
  date: new Date('2025-11-01'),
  completed: false,
  schoolId: 'stanford-001'
});

// Get upcoming milestones (next 30 days)
const upcoming = timeline.getUpcomingMilestones(30);

// Get overdue milestones
const overdue = timeline.getOverdueMilestones();

// Get statistics
const stats = timeline.getStatistics();
console.log(`${stats.completedMilestones} / ${stats.totalMilestones} completed`);
console.log(`Next deadline: ${stats.nextDeadline?.milestone.title}`);
```

## React Hook

```typescript
import { useTimeline } from '@/services/timeline';

function MyComponent() {
  const {
    milestones,
    addMilestone,
    completeMilestone,
    getUpcoming,
    getStatistics
  } = useTimeline();

  // Add a milestone
  const handleAddMilestone = () => {
    addMilestone({
      type: 'test',
      title: 'SAT Test Date',
      date: new Date('2025-12-01'),
      completed: false
    });
  };

  // Get upcoming deadlines
  const upcoming = getUpcoming(30);

  // Get statistics
  const stats = getStatistics();

  return (
    <div>
      <h2>Upcoming Deadlines ({upcoming.length})</h2>
      {upcoming.map(event => (
        <div key={event.id}>
          <h3>{event.milestone.title}</h3>
          <p className={event.urgencyLevel}>{event.urgencyMessage}</p>
          <button onClick={() => completeMilestone(event.id)}>
            Mark Complete
          </button>
        </div>
      ))}
    </div>
  );
}
```

## Calendar Helpers

```typescript
import { CalendarHelpers } from '@/services/timeline';

// Get current academic year
const { start, end } = CalendarHelpers.getAcademicYear();
// Returns: Sep 1, 2025 - Aug 31, 2026

// Get application season
const season = CalendarHelpers.getApplicationSeason();
// Returns: 'early' | 'regular' | 'rolling' | 'summer'

// Generate calendar month
const calendar = CalendarHelpers.generateCalendarMonth(2025, 10, milestones);
// Returns calendar with all days and associated milestones

// Format dates
CalendarHelpers.formatDate(new Date(), 'relative'); // "Today"
CalendarHelpers.formatDate(new Date(), 'short');    // "Nov 1, 2025"
CalendarHelpers.formatDate(new Date(), 'long');     // "Friday, November 1, 2025"
```

## Types

### MilestoneType
- `test` - SAT, ACT, AP exams
- `application` - Application deadlines
- `decision` - Decision release dates
- `financial` - FAFSA, CSS Profile
- `visit` - Campus visits
- `custom` - User-defined

### UrgencyLevel
- `critical` - Overdue, due today, or within 3 days
- `high` - Within 7 days
- `medium` - Within 14 days
- `low` - Beyond 14 days

### Standard Milestones

The service includes predefined milestone templates:

```typescript
import { STANDARD_MILESTONES } from '@/services/timeline';

// Common application deadlines
STANDARD_MILESTONES.EARLY_DECISION;     // "Early Decision Deadline (Nov 1)"
STANDARD_MILESTONES.EARLY_ACTION;       // "Early Action Deadline (Nov 1)"
STANDARD_MILESTONES.REGULAR_DECISION;   // "Regular Decision Deadline (Jan 1)"
STANDARD_MILESTONES.FAFSA_PRIORITY;     // "FAFSA Priority Deadline"
STANDARD_MILESTONES.DEPOSIT_DEADLINE;   // "Enrollment Deposit Deadline (May 1)"
```

## Integration Points

### Component #38 (Applications)
Link milestones to specific applications:
```typescript
addMilestone({
  type: 'application',
  title: 'Submit Stanford Application',
  applicationId: 'app-stanford-001',
  schoolId: 'stanford-001',
  date: new Date('2025-11-01'),
  completed: false
});
```

### Component #49 (Notifications)
Timeline events trigger notifications for upcoming deadlines based on urgency level.

### Scholarship Database
Import scholarship deadlines:
```typescript
const scholarshipDeadline = addMilestone({
  type: 'financial',
  title: scholarship.name,
  date: new Date(scholarship.deadline),
  description: `Award: $${scholarship.amount}`,
  completed: false
});
```

## Data Persistence

All milestones are automatically persisted to `localStorage` with the key `pathwise-timeline`. Date objects are serialized and deserialized automatically.

## Testing

Run tests with:
```bash
npm test src/services/timeline/__tests__/TimelineManager.test.ts
```

Test coverage includes:
- Milestone CRUD operations
- Upcoming/overdue detection
- Urgency level calculation
- Statistics and filtering
- Edge cases and error handling
