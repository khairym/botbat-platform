# Feature Specification: Enterprise Campaign UX

**Feature Branch**: `009-enterprise-campaign-ux`
**Created**: 2026-02-06
**Status**: Draft
**Input**: Enterprise-level campaign creation flow with three launch modes (Draft, Fire Now, Scheduled), circular countdown timer for scheduled campaigns, enhanced campaign details Overview tab with circular progress indicators and proper engagement timeline chart, and a well-structured Delivery Details tab.

## Assumptions

- The campaign system is in production with `botbat-console` (React 18.2) as the primary frontend.
- Backend APIs for campaign CRUD, lifecycle management, stats, progress, and distribution already exist and are stable.
- ApexCharts (react-apexcharts) is the installed chart library and will be used for all new visualizations.
- Radix UI Tabs are available for tab navigation in campaign details.
- The campaign creation wizard currently has 4 steps: Basic Info & Template, Audience, Channel Mappings, Schedule.
- Campaign statuses are: DRAFT, ACTIVE, PAUSED, COMPLETED, FAILED, STOPPED, ARCHIVED (backend uppercase).
- The `publishImmediately` flag exists in the creation form but has no proper UI toggle — the schedule step only shows date/time/timezone fields.
- The campaign details page currently has Overview and Recipients tabs but no dedicated Delivery Details tab.
- The engagement timeline chart exists (`EngagementTimelineChart.tsx`) using ApexCharts area chart but is reported as not reflecting data properly.
- No circular progress bars or countdown timer components currently exist in the codebase.
- The backend already returns `schedule.startDate` (UTC), `schedule.timezone`, and `schedule.type` (IMMEDIATE/SCHEDULED) in campaign details responses.
- SSE real-time updates are active for campaign stats during ACTIVE/PAUSED states.
- RTL (Arabic) language support is required for all new UI components.

## User Scenarios & Testing

### User Story 1 — Campaign Launch Mode Selection (Priority: P1)

An operator creates a new campaign and reaches the final step. They are presented with three clear options: **Save as Draft** (save for later review/editing), **Fire Now** (launch immediately), or **Schedule** (set a specific future date/time). The chosen mode determines the campaign's initial status and behavior.

**Why this priority**: This is the core interaction that determines campaign lifecycle. Without clear launch mode selection, operators may accidentally fire campaigns or be unable to schedule them.

**Independent Test**: Create three campaigns — one as Draft, one as Fire Now, one as Scheduled — and verify each produces the correct status and behavior.

**Acceptance Scenarios**:

1. **Given** an operator on the Schedule step of campaign creation, **When** they select "Save as Draft" and click submit, **Then** the campaign is created with DRAFT status, no scheduler jobs are created, and the operator is navigated to the campaign details page.
2. **Given** an operator on the Schedule step, **When** they select "Fire Now" and click submit, **Then** the campaign is created with ACTIVE status, execution begins immediately, and the operator sees the campaign details page with live progress.
3. **Given** an operator on the Schedule step, **When** they select "Schedule" and set a future date/time/timezone and click submit, **Then** the campaign is created with DRAFT status and a scheduled job, and the campaign details page shows a countdown timer.
4. **Given** an operator selects "Schedule", **When** they do not enter a date or time, **Then** the submit button is disabled and a validation message prompts them to fill in the schedule fields.
5. **Given** an operator selects "Fire Now", **When** they click submit, **Then** a confirmation dialog appears warning that the campaign will start sending immediately and asking them to confirm.

---

### User Story 2 — Draft Campaign Editing & Launching (Priority: P1)

An operator views a campaign in DRAFT status on the campaign details page. They can edit any campaign field, and when ready, they can either Fire Now or Schedule the campaign directly from the details page — without going through the full creation wizard again.

**Why this priority**: Draft campaigns are the most common starting point. Operators need to iterate on campaign settings before launching.

**Independent Test**: Create a draft campaign, navigate to its details page, edit fields, then launch it via Fire Now or Schedule.

**Acceptance Scenarios**:

1. **Given** a campaign in DRAFT status, **When** the operator views its details page, **Then** they see an "Edit Campaign" button and action buttons for "Fire Now" and "Schedule".
2. **Given** a DRAFT campaign details page, **When** the operator clicks "Edit Campaign", **Then** they are taken to the edit wizard with all current values pre-populated.
3. **Given** a DRAFT campaign details page, **When** the operator clicks "Fire Now" and confirms, **Then** the campaign transitions to ACTIVE status and live progress begins.
4. **Given** a DRAFT campaign details page, **When** the operator clicks "Schedule", **Then** a dialog appears allowing them to set date/time/timezone, and upon confirmation the campaign receives a scheduled job and shows a countdown timer.

---

### User Story 3 — Scheduled Campaign Countdown Timer (Priority: P1)

An operator views the details page of a scheduled campaign (DRAFT with a future scheduled time). They see a prominent circular countdown timer showing the remaining time until the campaign fires, along with a message indicating the scheduled launch time.

**Why this priority**: Operators need visual confirmation that a campaign is scheduled and when it will fire. Without this, they may re-schedule or accidentally trigger campaigns.

**Independent Test**: Schedule a campaign for a known future time, open details, verify the countdown matches expected remaining time within 2-second tolerance. Verify it handles timezone display correctly.

**Acceptance Scenarios**:

1. **Given** a campaign scheduled for 2 hours from now, **When** the operator opens the campaign details page, **Then** they see a circular countdown timer displaying approximately "2h 00m" with a message "Campaign scheduled to fire in 2 hours".
2. **Given** the countdown timer is running, **When** time passes, **Then** the timer updates every second showing hours, minutes, and seconds remaining.
3. **Given** a campaign whose scheduled time has passed but has not yet transitioned to ACTIVE, **When** the operator views the details, **Then** the timer shows "Starting soon..." instead of negative values.
4. **Given** a campaign scheduled in the America/New_York timezone, **When** an operator in Europe/London views it, **Then** the countdown reflects the correct absolute remaining time and the scheduled time is displayed in the campaign's configured timezone.
5. **Given** a campaign with no scheduled date (pure draft, not scheduled), **When** the operator views details, **Then** no countdown timer is shown.

---

### User Story 4 — Enhanced Overview Tab with Circular Progress (Priority: P2)

An operator views the Overview tab of an active or completed campaign. They see enterprise-grade visualizations: circular progress indicators for key metrics (delivery rate, open rate, click rate), a clear delivery funnel, and properly formatted KPI cards.

**Why this priority**: The Overview tab is the primary dashboard for campaign performance. Visual quality and data accuracy directly impact operator confidence and decision-making.

**Independent Test**: Run a campaign to completion, open the Overview tab, and verify all circular progress indicators, KPIs, and funnel data match the raw API response.

**Acceptance Scenarios**:

1. **Given** an active campaign with 1000 contacts, 800 sent, 600 delivered, **When** the operator views the Overview tab, **Then** they see a circular progress ring showing 80% sent and 60% delivery rate.
2. **Given** a campaign with engagement data, **When** the operator views the Overview tab, **Then** they see circular progress indicators for delivery rate, open rate, and click rate — each with the percentage displayed in the center and a color-coded ring.
3. **Given** a campaign with zero contacts sent, **When** the operator views the Overview tab, **Then** all circular progress indicators show 0% without errors or NaN values.
4. **Given** a completed campaign, **When** the operator views the Overview tab, **Then** the delivery funnel chart shows the full pipeline: Total Contacts → Sent → Delivered → Opened → Clicked → Conversions with drop-off percentages between each stage.

---

### User Story 5 — Engagement Timeline Chart Fix (Priority: P2)

An operator views the engagement timeline on the Overview tab. The chart properly reflects time-series data from the backend, showing sent, delivered, opened, and clicked metrics over time with correct timestamps and values.

**Why this priority**: The existing engagement timeline chart is reported as not reflecting data properly. Accurate time-series visualization is essential for understanding campaign performance over time.

**Independent Test**: Compare the chart data points against the raw `stats.timeline` API response and verify each data point maps correctly.

**Acceptance Scenarios**:

1. **Given** a campaign with timeline data spanning 24 hours, **When** the operator views the engagement timeline, **Then** the chart shows a multi-series area chart with one series per metric (sent, delivered, opened, clicked) plotted against time.
2. **Given** timeline data with hourly granularity, **When** the chart renders, **Then** the X-axis shows properly formatted timestamps (e.g., "2:00 PM", "3:00 PM") and the Y-axis shows message counts.
3. **Given** a campaign with no timeline data yet (just started), **When** the operator views the chart, **Then** an empty state message is shown rather than a broken or blank chart.
4. **Given** timeline data with varying granularity (hourly for recent, daily for older), **When** the chart renders, **Then** all data points are plotted correctly on the time axis without overlap or gaps.

---

### User Story 6 — Delivery Details Tab (Priority: P2)

An operator clicks on the "Delivery Details" tab in campaign details. They see a comprehensive view of the campaign's configuration: the channel used, template selected, schedule settings, audience source, variable mappings, and distribution schedule (if multi-day).

**Why this priority**: Operators need to verify what was actually sent — the channel, template, mappings, and schedule — especially for audit and troubleshooting purposes.

**Independent Test**: Create a campaign with all configuration options filled, run it, and verify the Delivery Details tab displays every field accurately matching the backend configuration.

**Acceptance Scenarios**:

1. **Given** a campaign with WhatsApp channel, a specific template, and variable mappings, **When** the operator clicks "Delivery Details", **Then** they see the channel name, template name, template preview, and all variable mappings displayed clearly.
2. **Given** a campaign with a distribution schedule (multi-day delivery), **When** the operator views Delivery Details, **Then** they see the daily allocation table with day, date, contact count, sent count, remaining, and completion percentage per day.
3. **Given** a scheduled campaign, **When** the operator views Delivery Details, **Then** the schedule section shows the configured start date/time, timezone, and schedule type (Immediate/Scheduled).
4. **Given** a campaign using a CDP segment audience, **When** the operator views Delivery Details, **Then** they see the audience source (CDP), segment name, and total contact count.
5. **Given** a campaign using file upload audience, **When** the operator views Delivery Details, **Then** they see the file name, contact count, and column mapping details.

---

### User Story 7 — Campaign Details Tab Structure (Priority: P2)

The campaign details page has three well-defined tabs: **Overview**, **Delivery Details**, and **Recipients List**. Each tab is clearly labeled, accessible, and maintains its state when switching between tabs.

**Why this priority**: Clear tab organization improves navigation and ensures operators can quickly find the information they need.

**Independent Test**: Navigate between all three tabs on a campaign details page and verify each loads correctly without data loss or re-fetching.

**Acceptance Scenarios**:

1. **Given** a campaign details page, **When** the page loads, **Then** the operator sees three tabs: "Overview", "Delivery Details", "Recipients List" — with Overview selected by default.
2. **Given** the operator is on the Overview tab, **When** they click "Delivery Details", **Then** the Delivery Details content loads and the Overview data is preserved (no refetch when switching back).
3. **Given** the operator is on the Recipients List tab with a filter applied, **When** they switch to Overview and back to Recipients List, **Then** the filter state is preserved.

### Edge Cases

- What happens when a scheduled campaign's time passes while the operator is viewing the countdown? The timer should transition to "Starting soon..." and the page should auto-update when the status changes to ACTIVE via SSE.
- What happens when the backend returns timeline data with all zero values? The chart should show a flat line at zero, not an empty state.
- What happens when a campaign has no channel mappings or template? Delivery Details should show "Not configured" for those sections rather than crashing.
- What happens when the operator views a FAILED campaign's Overview? All progress indicators should show the last known values and the funnel should reflect the partial delivery.
- What happens when circular progress values exceed 100% (e.g., delivered > sent due to retry counting)? The ring should cap at 100% visually but show the actual percentage as text.

## Requirements

### Functional Requirements

**Campaign Creation — Launch Mode**

- **FR-001**: The Schedule step of campaign creation MUST present three mutually exclusive options: "Save as Draft", "Fire Now", and "Schedule Campaign".
- **FR-002**: When "Schedule Campaign" is selected, date, time, and timezone fields MUST be shown and required before submission.
- **FR-003**: When "Fire Now" is selected, date/time fields MUST be hidden and a confirmation dialog MUST appear before submission.
- **FR-004**: When "Save as Draft" is selected, date/time fields MUST be optional (saved if provided, ignored for scheduling).
- **FR-005**: The submit button label MUST reflect the selected mode: "Save Draft", "Launch Campaign", or "Schedule Campaign".

**Draft Campaign Actions**

- **FR-006**: The campaign details page for DRAFT campaigns MUST show action buttons for "Fire Now" and "Schedule" in addition to "Edit".
- **FR-007**: The "Schedule" action on a DRAFT campaign MUST open a dialog to configure date/time/timezone, then create the scheduled job.
- **FR-008**: The "Fire Now" action on a DRAFT campaign MUST show a confirmation dialog, then transition the campaign to ACTIVE.

**Countdown Timer**

- **FR-009**: Campaign details for scheduled campaigns MUST display a circular countdown timer showing remaining time until the scheduled launch.
- **FR-010**: The countdown timer MUST update every second and display hours, minutes, and seconds.
- **FR-011**: The countdown timer MUST derive its value exclusively from the backend `scheduledAt` field (UTC) minus the current time.
- **FR-012**: The countdown MUST never display negative values — when time has passed, it MUST show "Starting soon...".
- **FR-013**: The scheduled launch time MUST be displayed below the timer in the campaign's configured timezone.

**Overview Tab — Circular Progress**

- **FR-014**: The Overview tab MUST display circular progress rings for at minimum: overall progress (sent/total), delivery rate, open rate, and click rate.
- **FR-015**: Each circular progress ring MUST show the percentage in the center and use a color-coded ring (green for good, yellow for moderate, red for low).
- **FR-016**: Circular progress rings MUST handle zero denominators gracefully, showing 0% without errors.
- **FR-017**: The delivery funnel chart MUST display stages: Total → Sent → Delivered → Opened → Clicked → Conversions with drop-off percentages.

**Overview Tab — Engagement Timeline**

- **FR-018**: The engagement timeline chart MUST correctly plot `stats.timeline` data as a multi-series time chart with proper timestamp formatting on the X-axis.
- **FR-019**: The engagement timeline MUST support channel-specific series (e.g., WhatsApp: Read/Replied; Email: Opened/Clicked).
- **FR-020**: The timeline chart MUST show an appropriate empty state when no timeline data is available.

**Delivery Details Tab**

- **FR-021**: A "Delivery Details" tab MUST exist between Overview and Recipients List.
- **FR-022**: Delivery Details MUST display: channel configuration, template details, schedule settings, audience source and count, and variable mappings.
- **FR-023**: If the campaign has a multi-day distribution schedule, Delivery Details MUST show the daily allocation table with progress per day.

**Tab Structure**

- **FR-024**: Campaign details page MUST have exactly three tabs: "Overview", "Delivery Details", "Recipients List" in that order.
- **FR-025**: Tab state (scroll position, filters, selections) MUST be preserved when switching between tabs.

**General**

- **FR-026**: All new UI components MUST support RTL layout for Arabic language.
- **FR-027**: All new chart components MUST use ApexCharts (react-apexcharts) consistent with existing chart patterns.

### Key Entities

- **Campaign**: Core entity with status, schedule, audience, channel configuration, progress tracking, and distribution schedule. Status determines what UI elements are shown (countdown for scheduled, progress for active, final stats for completed).
- **Campaign Schedule**: Contains type (IMMEDIATE/SCHEDULED), startDate (UTC), timezone. Drives the countdown timer calculation and display.
- **Campaign Stats**: Real-time delivery, engagement, error, and timeline data. Drives the Overview tab visualizations.
- **Campaign Distribution**: Multi-day delivery schedule with daily allocations. Displayed in Delivery Details when applicable.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Operators can create campaigns in all three modes (Draft, Fire Now, Scheduled) with the correct mode clearly selected and visually distinct within the creation flow.
- **SC-002**: Scheduled campaign countdown timer is accurate within 2-second tolerance when compared to the actual scheduled time.
- **SC-003**: Campaign Overview tab circular progress indicators match raw API values with 100% accuracy (no NaN, no division errors, no stale data).
- **SC-004**: Engagement timeline chart data points match the backend `stats.timeline` array exactly — every timestamp and value is represented.
- **SC-005**: Delivery Details tab displays all campaign configuration fields present in the API response with no missing or stale information.
- **SC-006**: Tab switching between Overview, Delivery Details, and Recipients List completes without data re-fetching or state loss.
- **SC-007**: All new components render correctly in both LTR (English) and RTL (Arabic) layouts.
- **SC-008**: Campaign creation flow completion rate remains at or above the current baseline (no regression from UX changes).
