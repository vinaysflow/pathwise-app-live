# Week 2: Notification System Frontend UI
**Date:** November 28, 2025
**Duration:** Days 8-14 (7 days)
**Approach:** TDD + Incremental Development

---

## Executive Summary

**Goal:** Build user-facing notification UI components integrated with Week 1 backend infrastructure.

**Deliverables:**
1. ✅ Notification bell with dropdown in header
2. ✅ Notification preferences settings page
3. ✅ Calendar export functionality
4. ✅ Email template design (SendGrid)
5. ✅ End-to-end testing

**Success Criteria:**
- Users can view notifications in real-time
- Users can mark notifications as read/unread
- Users can configure notification preferences
- Users can export deadlines to calendar (.ics file)
- 90%+ test coverage for new components

---

## Current State Analysis

### ✅ What Exists:
- **Backend:** NotificationScheduler, NotificationsService, Edge Function deployed
- **Database:** notifications, notification_preferences, notification_schedule tables
- **UI Foundation:** Header with placeholder bell, NotificationCenter page, Toast component
- **Styling:** Tailwind CSS with glass morphism design system
- **Context:** NotificationProvider, AuthContext

### 🔧 What Needs Building:
- **Interactive notification bell** with unread count
- **Dropdown panel** for quick notification view
- **Settings integration** for preferences
- **Calendar export** (.ics generation)
- **Email templates** for SendGrid

---

## Day 8-10: Core UI Components

### Component 1: NotificationBell.tsx
**Purpose:** Interactive bell icon in header with unread count badge

**Features:**
- Real-time unread count from database
- Click to toggle dropdown
- Red dot badge when unread > 0
- Auto-refresh every 30 seconds
- Smooth animations (fade-in, scale)

**Props:**
```typescript
interface NotificationBellProps {
  userId: string;
  onToggleDropdown: () => void;
  isOpen: boolean;
}
```

**TDD Approach:**
1. Write test: "renders bell icon with unread count"
2. Write test: "shows red badge when unread > 0"
3. Write test: "calls onToggleDropdown when clicked"
4. Write test: "updates count when new notification arrives"
5. Implement component to pass tests

**File Location:** `src/components/notifications/NotificationBell.tsx`

---

### Component 2: NotificationDropdown.tsx
**Purpose:** Dropdown panel showing recent notifications

**Features:**
- Shows last 10 notifications
- Mark as read/unread (single or batch)
- Delete notification
- "View All" link to NotificationCenter
- Empty state with helpful message
- Loading state with skeleton
- Auto-close when clicking outside

**Props:**
```typescript
interface NotificationDropdownProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  position?: 'top-right' | 'top-left';
}
```

**Layout:**
```
┌─────────────────────────────────┐
│ Notifications            ✕      │ ← Header with close button
├─────────────────────────────────┤
│ 🔔 Application Deadline         │ ← Notification item
│    UCLA - 3 days remaining      │
│    2 hours ago              ✓   │ ← Mark read, Time ago
├─────────────────────────────────┤
│ 💰 Scholarship Deadline         │
│    Gates Scholarship - 7 days   │
│    Yesterday                🗑   │ ← Delete
├─────────────────────────────────┤
│         View All (23)           │ ← Footer link
└─────────────────────────────────┘
```

**TDD Approach:**
1. Test: "renders empty state when no notifications"
2. Test: "renders list of notifications"
3. Test: "marks notification as read when clicked"
4. Test: "deletes notification"
5. Test: "closes when clicking outside"
6. Test: "navigates to NotificationCenter on 'View All'"
7. Implement component

**File Location:** `src/components/notifications/NotificationDropdown.tsx`

---

### Component 3: NotificationItem.tsx
**Purpose:** Individual notification row in dropdown/center

**Features:**
- Icon based on type (🔔 deadline, 💰 scholarship, ℹ️ update)
- Priority color coding (urgent=red, high=orange, normal=blue, low=gray)
- Time ago display (2 mins ago, 1 hour ago, yesterday)
- Read/unread visual indicator (bold title when unread)
- Click to navigate to related page
- Actions: Mark read, Delete

**Props:**
```typescript
interface NotificationItemProps {
  notification: Notification;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  compact?: boolean; // For dropdown vs full page
}
```

**TDD Approach:**
1. Test: "renders notification with correct icon"
2. Test: "shows priority color"
3. Test: "displays time ago correctly"
4. Test: "marks as read when clicked"
5. Test: "deletes when delete button clicked"
6. Implement component

**File Location:** `src/components/notifications/NotificationItem.tsx`

---

### Component 4: NotificationPreferences.tsx
**Purpose:** Settings page section for notification configuration

**Features:**
- Toggle email notifications (ON/OFF)
- Toggle in-app notifications (ON/OFF)
- Select notification tiers (14d, 7d, 3d, 1d)
- Select scholarship value thresholds ($5K+, $1K-$5K, <$1K)
- Preferred notification time (dropdown: 8 AM, 9 AM, 10 AM, etc.)
- Timezone selection
- Save button with loading state
- Success/error feedback

**Layout:**
```
┌─────────────────────────────────────────┐
│ Notification Preferences                │
├─────────────────────────────────────────┤
│ Channels                                │
│ □ Email notifications                   │
│ ☑ In-app notifications                  │
│                                         │
│ Deadline Reminders                      │
│ ☑ 14 days before                        │
│ ☑ 7 days before                         │
│ ☑ 3 days before                         │
│ ☑ 1 day before                          │
│                                         │
│ Scholarship Value Alerts                │
│ ☑ High value ($5,000+)                  │
│ ☑ Medium value ($1,000-$5,000)          │
│ □ Low value (under $1,000)              │
│                                         │
│ Timing                                  │
│ Preferred time: [9:00 AM ▼]             │
│ Timezone: [America/Los_Angeles ▼]       │
│                                         │
│          [Save Preferences]             │
└─────────────────────────────────────────┘
```

**TDD Approach:**
1. Test: "loads user preferences on mount"
2. Test: "toggles email notifications"
3. Test: "toggles notification tiers"
4. Test: "updates scholarship thresholds"
5. Test: "saves preferences to database"
6. Test: "shows success message after save"
7. Test: "shows error message on save failure"
8. Implement component

**File Location:** `src/components/notifications/NotificationPreferences.tsx`

---

### Component 5: CalendarExport.tsx
**Purpose:** Generate .ics file for deadline import to calendar apps

**Features:**
- "Add to Calendar" button for individual deadlines
- "Export All Deadlines" button
- Generates .ics file with:
  - Event title: "Application Deadline - [School Name]"
  - Date: Deadline date
  - Reminder: 14, 7, 3, 1 days before
  - Description: Application type, notes
- Works with: Google Calendar, Apple Calendar, Outlook
- Download prompt with filename

**Props:**
```typescript
interface CalendarExportProps {
  deadlines: Array<{
    id: string;
    schoolName: string;
    deadline: string;
    type: 'application' | 'scholarship';
    notes?: string;
  }>;
  variant?: 'button' | 'link';
}
```

**ICS Format Example:**
```
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//PathWiz//Deadline Calendar//EN
BEGIN:VEVENT
UID:app-123@pathwiz.com
DTSTAMP:20251128T120000Z
DTSTART:20251215T000000Z
SUMMARY:Application Deadline - UCLA
DESCRIPTION:Regular Decision Application
BEGIN:VALARM
TRIGGER:-P14D
END:VALARM
BEGIN:VALARM
TRIGGER:-P7D
END:VALARM
END:VEVENT
END:VCALENDAR
```

**TDD Approach:**
1. Test: "generates valid .ics file"
2. Test: "includes all deadlines"
3. Test: "adds correct reminders"
4. Test: "triggers download"
5. Test: "handles empty deadline list"
6. Implement component

**File Location:** `src/components/notifications/CalendarExport.tsx`

---

## Day 11-12: Email Templates & SendGrid Integration

### Email Template Design

**Template 1: Application Deadline Reminder**

**Subject Line (14 days):** "UCLA Application Deadline - 2 Weeks Away"
**Subject Line (7 days):** "⏰ UCLA Application - 1 Week Remaining"
**Subject Line (3 days):** "⚠️ UCLA Application - 3 Days Left!"
**Subject Line (1 day):** "🚨 URGENT: UCLA Application Due Tomorrow"

**HTML Template:**
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Application Deadline Reminder</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">

  <!-- Header -->
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
    <h1 style="margin: 0; font-size: 24px;">PathWiz</h1>
    <p style="margin: 10px 0 0 0; font-size: 14px; opacity: 0.9;">Your College Application Assistant</p>
  </div>

  <!-- Main Content -->
  <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">

    <!-- Urgency Badge -->
    <div style="background: {{urgencyColor}}; color: white; padding: 8px 16px; border-radius: 20px; display: inline-block; font-weight: bold; font-size: 12px; text-transform: uppercase; margin-bottom: 20px;">
      {{daysRemaining}} Days Remaining
    </div>

    <h2 style="color: #111827; margin-top: 0;">{{schoolName}} Application Deadline</h2>

    <p>Hi {{studentName}},</p>

    <p>Your application deadline for <strong>{{schoolName}}</strong> is coming up:</p>

    <!-- Deadline Box -->
    <div style="background: #f3f4f6; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0; border-radius: 4px;">
      <p style="margin: 0; font-size: 14px; color: #6b7280;">Deadline Date</p>
      <p style="margin: 5px 0 0 0; font-size: 20px; font-weight: bold; color: #111827;">{{deadlineDate}}</p>
      <p style="margin: 5px 0 0 0; font-size: 14px; color: #6b7280;">{{applicationType}}</p>
    </div>

    <!-- Action Items -->
    <div style="margin: 20px 0;">
      <h3 style="color: #111827; font-size: 16px;">What's left to do?</h3>
      <ul style="padding-left: 20px;">
        <li>Review your essays</li>
        <li>Confirm recommendation letters are submitted</li>
        <li>Double-check test scores are sent</li>
        <li>Pay application fee or submit fee waiver</li>
      </ul>
    </div>

    <!-- CTA Button -->
    <div style="text-align: center; margin: 30px 0;">
      <a href="{{dashboardLink}}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
        View Application Status
      </a>
    </div>

    <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
      Need help? Reply to this email or visit our <a href="{{supportLink}}" style="color: #667eea;">support center</a>.
    </p>

  </div>

  <!-- Footer -->
  <div style="text-align: center; padding: 20px; color: #6b7280; font-size: 12px;">
    <p>PathWiz - Simplifying Your College Journey</p>
    <p>
      <a href="{{unsubscribeLink}}" style="color: #667eea; text-decoration: none;">Unsubscribe</a> |
      <a href="{{preferencesLink}}" style="color: #667eea; text-decoration: none;">Notification Preferences</a>
    </p>
  </div>

</body>
</html>
```

**Template Variables:**
- `{{studentName}}` - User's first name
- `{{schoolName}}` - School name
- `{{deadlineDate}}` - Formatted deadline (e.g., "December 15, 2025")
- `{{daysRemaining}}` - Days until deadline (14, 7, 3, 1)
- `{{urgencyColor}}` - Color based on days: green (14d), yellow (7d), orange (3d), red (1d)
- `{{applicationType}}` - Regular Decision, Early Action, etc.
- `{{dashboardLink}}` - Link to PathWiz dashboard
- `{{supportLink}}` - Link to support page
- `{{unsubscribeLink}}` - Unsubscribe URL
- `{{preferencesLink}}` - Notification settings URL

---

### SendGrid Integration Updates

**File:** `supabase/functions/process-deadline-notifications/index.ts`

**Current State:** Basic SendGrid integration exists
**Enhancements Needed:**
1. Load HTML template from file or environment
2. Inject template variables dynamically
3. Track email delivery status
4. Handle bounce/spam reports
5. Add unsubscribe link handler

**Implementation:**
```typescript
async function sendEmailNotification(notification: ScheduledNotification) {
  const emailTemplate = await loadEmailTemplate(notification.notification_type);

  const html = renderTemplate(emailTemplate, {
    studentName: notification.user.first_name,
    schoolName: notification.school_name,
    deadlineDate: formatDate(notification.deadline_date),
    daysRemaining: notification.days_before,
    urgencyColor: getUrgencyColor(notification.days_before),
    applicationType: notification.application_type || 'Application',
    dashboardLink: `${BASE_URL}/applications`,
    supportLink: `${BASE_URL}/support`,
    unsubscribeLink: `${BASE_URL}/unsubscribe?token=${notification.unsubscribe_token}`,
    preferencesLink: `${BASE_URL}/settings#notifications`
  });

  const msg = {
    to: notification.user.email,
    from: 'notifications@pathwiz.com',
    subject: getSubjectLine(notification),
    html: html,
    tracking_settings: {
      click_tracking: { enable: true },
      open_tracking: { enable: true }
    }
  };

  await sgMail.send(msg);
}
```

---

## Day 13-14: Testing & Polish

### Unit Tests

**NotificationBell.test.tsx:**
- Renders with correct unread count
- Shows/hides badge based on count
- Toggles dropdown on click
- Updates count in real-time

**NotificationDropdown.test.tsx:**
- Renders list of notifications
- Empty state when no notifications
- Mark as read functionality
- Delete functionality
- Click outside to close
- Navigate to NotificationCenter

**NotificationPreferences.test.tsx:**
- Loads existing preferences
- Updates preferences
- Saves to database
- Shows success/error messages
- Validates required fields

**CalendarExport.test.tsx:**
- Generates valid .ics file
- Includes all deadlines
- Adds correct reminders
- Triggers download

---

### Integration Tests

**End-to-End Flow:**
1. User adds application with deadline
2. Notification schedule created in database
3. User sees notification bell count increase
4. User clicks bell → dropdown appears
5. User marks notification as read → count decreases
6. User exports deadline to calendar → .ics downloads
7. User updates preferences → saves successfully

**Test Script:** `scripts/test_notification_ui_e2e.cjs`

---

### Manual Testing Checklist

**Desktop (Chrome, Firefox, Safari):**
- [ ] Notification bell displays correctly
- [ ] Dropdown opens/closes properly
- [ ] Notifications load in dropdown
- [ ] Mark as read works
- [ ] Delete works
- [ ] Navigation to NotificationCenter works
- [ ] Settings page loads preferences
- [ ] Settings saves preferences
- [ ] Calendar export downloads .ics file
- [ ] Email template renders correctly

**Mobile (iOS Safari, Android Chrome):**
- [ ] Notification bell is responsive
- [ ] Dropdown fits on screen
- [ ] Touch interactions work
- [ ] Settings page is mobile-friendly
- [ ] Calendar export works on mobile

**Cross-Browser Email Testing:**
- [ ] Gmail (web, mobile)
- [ ] Outlook (web, desktop)
- [ ] Apple Mail (desktop, iOS)
- [ ] Yahoo Mail
- [ ] Unsubscribe link works
- [ ] Preferences link works

---

## File Structure

```
src/
├── components/
│   ├── layout/
│   │   └── Header.jsx (MODIFY - integrate NotificationBell)
│   └── notifications/
│       ├── NotificationBell.tsx (NEW)
│       ├── NotificationDropdown.tsx (NEW)
│       ├── NotificationItem.tsx (NEW)
│       ├── NotificationPreferences.tsx (NEW)
│       ├── CalendarExport.tsx (NEW)
│       ├── NotificationCenter.tsx (EXISTING)
│       ├── NotificationProvider.tsx (EXISTING)
│       ├── Toast.tsx (EXISTING)
│       └── __tests__/
│           ├── NotificationBell.test.tsx (NEW)
│           ├── NotificationDropdown.test.tsx (NEW)
│           ├── NotificationItem.test.tsx (NEW)
│           ├── NotificationPreferences.test.tsx (NEW)
│           └── CalendarExport.test.tsx (NEW)
├── services/
│   └── notifications/
│       ├── NotificationsService.ts (EXTEND - add batch operations)
│       └── CalendarService.ts (NEW - .ics generation)
├── pages/
│   └── SettingsPage.jsx (MODIFY - integrate NotificationPreferences)
└── utils/
    ├── dateUtils.ts (NEW - time ago, formatting)
    └── icsGenerator.ts (NEW - calendar file generation)

supabase/functions/
└── process-deadline-notifications/
    ├── index.ts (MODIFY - email template integration)
    └── templates/
        ├── application-deadline.html (NEW)
        └── scholarship-deadline.html (NEW)

scripts/
├── test_notification_ui_e2e.cjs (NEW)
└── send_test_email.cjs (NEW - test SendGrid template)
```

---

## Success Metrics

**User Experience:**
- [ ] 90%+ of users can find notification bell
- [ ] <2 clicks to view notifications
- [ ] <3 clicks to configure preferences
- [ ] 1-click calendar export

**Technical:**
- [ ] 90%+ test coverage for new components
- [ ] <500ms notification load time
- [ ] 95%+ email delivery rate
- [ ] <2% bounce/spam rate

**Engagement:**
- [ ] 30%+ of users open notification dropdown in first week
- [ ] 20%+ of users configure preferences
- [ ] 15%+ of users export to calendar

---

## Rollback Plan

If issues arise:

1. **Hide notification bell:** Add feature flag `ENABLE_NOTIFICATION_UI=false`
2. **Disable email sending:** Pause cron job (see NOTIFICATION_SYSTEM_DEPLOYMENT.md)
3. **Revert UI changes:** Git revert UI commits, keep backend intact

---

## Next Steps After Week 2

**Week 3-4: Push Notifications (Optional)**
- Web Push API integration
- Service worker for background notifications
- Push subscription management
- Browser permission flow

**Week 5: SMS Notifications (Optional)**
- Twilio integration
- TCPA-compliant opt-in
- SMS for 1-3 day urgent reminders

---

## References

- Week 1 Backend: NOTIFICATION_SYSTEM_DEPLOYMENT.md
- Notification Service: src/services/notifications/NotificationsService.ts
- Notification Scheduler: src/services/notifications/NotificationScheduler.ts
- Product Roadmap: UPDATED_PRODUCT_ROADMAP_WITH_NOTIFICATIONS.md
