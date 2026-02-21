# Feature Specification: Campaign Analytics Charts Enhancement

**Feature Branch**: `012-campaign-analytics-charts`  
**Created**: 2026-02-07  
**Status**: Draft  
**Input**: User description: "Enhance campaign analytics UI: stacked area timeline for delivery statuses, delivery funnel chart improvement, and optional hourly engagement heatmap using ApexCharts"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Stacked Area Delivery Timeline (Priority: P1)

A campaign manager opens the Campaign Details Overview tab to understand how delivery statuses (sent, delivered, bounced, complained, suppressed) changed over time during a campaign execution. They see a stacked area chart with datetime on the x-axis and cumulative counts per status on the y-axis. Each status is a distinct color-coded series. Hovering over any point shows a tooltip with the timestamp, per-status values, and a total. The chart renders in the user's local timezone (Asia/Dubai) while underlying data is stored in UTC. The manager can toggle individual series on/off via the legend without causing totals to mismatch elsewhere on the page. The timeline correctly fills empty intervals with zero values so there are no visual gaps.

**Why this priority**: The engagement timeline chart already exists but uses a line chart. Upgrading to a stacked area chart with proper datetime bucketing and timezone handling is the core deliverable and directly addresses the known issue of "engagement timeline not reflecting data properly (mismatch/timeline gaps/timezone)."

**Independent Test**: Can be fully tested by navigating to any active or completed campaign's Overview tab and verifying the stacked area chart renders with correct datetime axis, proper series, tooltips with totals, and timezone-correct labels. Delivers immediate visual insight into delivery progression over time.

**Acceptance Scenarios**:

1. **Given** a completed email campaign with timeline data, **When** the user opens the Overview tab, **Then** a stacked area chart displays with series for sent, delivered, bounced, complained, and suppressed — each with distinct colors.
2. **Given** timeline data with gaps (e.g., no events for a 10-minute window), **When** the chart renders, **Then** those intervals appear as zero-value points on all series (no visual discontinuity).
3. **Given** the user is in the Asia/Dubai timezone, **When** viewing the chart, **Then** all x-axis labels and tooltip timestamps display in Asia/Dubai local time.
4. **Given** the chart is rendered, **When** the user clicks a legend item to hide the "bounced" series, **Then** the remaining series re-stack correctly and the KPI totals elsewhere on the page remain unchanged.
5. **Given** a campaign with up to 10,000 timeline data points, **When** the chart renders, **Then** the page remains responsive (no visible freeze or jank).
6. **Given** a campaign with multi-day distribution schedule, **When** viewing the timeline, **Then** the x-axis adapts labels to show "MMM dd HH:mm" format for multi-day spans and "HH:mm" for single-day campaigns.

---

### User Story 2 - Delivery Funnel Chart Improvement (Priority: P1)

A campaign manager wants to see the full conversion funnel from targeted contacts down through delivery stages and into engagement. The existing horizontal bar funnel chart is enhanced to include: Targeted (total audience), Sent/Accepted, Delivered, Opened (if tracked), Clicked (if tracked), and negative-path stages (Bounced, Complained, Suppressed) shown clearly. Each stage displays exact counts and the percentage drop-off from the previous stage. Stages not relevant to the channel (e.g., Opened/Clicked for SMS) are omitted gracefully. The funnel numbers always match the KPI totals displayed above.

**Why this priority**: The funnel chart already exists with basic stages. Enhancing it to include Targeted, Suppressed, and proper drop-off percentages adds critical visibility into where contacts are lost, which is essential for campaign optimization.

**Independent Test**: Can be tested by opening a completed email campaign detail page and verifying all relevant funnel stages appear with correct counts, percentages match expectations, and values reconcile with KPI cards at the top of the page.

**Acceptance Scenarios**:

1. **Given** a completed email campaign, **When** viewing the funnel chart, **Then** it displays stages in order: Targeted, Sent, Delivered, Opened, Clicked — each with exact count and conversion rate from the previous stage.
2. **Given** the campaign has suppressed contacts (validation failures), **When** viewing the funnel, **Then** a "Not Sent (Suppressed)" stage appears showing the count removed before sending.
3. **Given** the campaign has bounced and complained contacts, **When** viewing the funnel, **Then** Bounced and Complained appear as clearly-labeled negative-path items with their counts.
4. **Given** an SMS campaign (no open/click tracking), **When** viewing the funnel, **Then** the Opened and Clicked stages are omitted and the funnel flows directly from Delivered without empty gaps.
5. **Given** funnel data is displayed, **When** comparing values to the KPI cards, **Then** the Sent, Delivered, Opened, and Clicked counts match exactly between the funnel and the KPI cards.
6. **Given** a campaign where no contacts have been sent yet (DRAFT or just-started), **When** viewing the funnel area, **Then** an appropriate empty state message is shown.

---

### User Story 3 - Hourly Engagement Heatmap (Priority: P2)

A campaign manager wants to understand at what times of day and on which days their audience is most engaged (opens and clicks). On the Overview tab, below the timeline and funnel, a heatmap chart appears showing hours of the day (0-23) on one axis and days (day-of-week for short campaigns, dates for longer ones) on the other. Color intensity reflects engagement volume. The manager can toggle between "Opens" and "Clicks" views. If engagement tracking data is not available for the campaign, a clear placeholder message is shown instead of an empty chart.

**Why this priority**: This is a valuable optimization insight but depends on having open/click event timestamp data, which may not always be available. It enhances the analytics page but is not critical for the core delivery monitoring use case.

**Independent Test**: Can be tested by opening a completed email campaign with open/click events and verifying the heatmap displays with correct hour/day bucketing. Separately testable by checking that campaigns without engagement data show the placeholder.

**Acceptance Scenarios**:

1. **Given** a completed email campaign with open events distributed across multiple hours and days, **When** viewing the heatmap, **Then** it displays a grid with hours (0-23) on one axis and days on the other, with color intensity proportional to event count.
2. **Given** the heatmap is displayed, **When** the user toggles from "Opens" to "Clicks", **Then** the heatmap re-renders with click data and the color scale adjusts accordingly.
3. **Given** a campaign that ran for 3 days, **When** viewing the heatmap, **Then** the y-axis shows the 3 specific dates (not day-of-week names).
4. **Given** a campaign that ran for 7+ days, **When** viewing the heatmap, **Then** the y-axis shows day-of-week names (Mon-Sun) with aggregated values.
5. **Given** an SMS campaign (no open/click tracking), **When** viewing the heatmap area, **Then** a placeholder message reads "Not available until engagement events are collected" (or equivalent localized text).
6. **Given** certain hours or days have no events, **When** viewing the heatmap, **Then** those cells appear with zero value (lightest color), not as missing cells.
7. **Given** the heatmap is displayed, **When** hovering over a cell, **Then** a tooltip shows the day, hour range, and exact count.

---

### User Story 4 - Empty and Error States Across All Charts (Priority: P1)

Campaign managers viewing campaigns in various states (Draft, Scheduled, Active-just-started, Completed, Failed) see appropriate chart states rather than broken UIs or misleading data. Draft campaigns show "No metrics yet." Scheduled campaigns show the countdown timer with chart placeholders. Active campaigns with partial data show what's available. Failed or errored data fetches show a non-blocking message while the rest of the tab remains usable.

**Why this priority**: Robust empty and error state handling is essential to prevent user confusion and support trust in the analytics. Without it, charts may crash or show misleading zero states.

**Independent Test**: Can be tested by viewing campaigns in each status (DRAFT, SCHEDULED, ACTIVE with no data yet, COMPLETED, FAILED) and verifying appropriate states display for all chart sections without errors or blank areas.

**Acceptance Scenarios**:

1. **Given** a DRAFT campaign, **When** viewing the Overview tab charts area, **Then** all chart sections show a "No metrics yet" placeholder.
2. **Given** a SCHEDULED campaign, **When** viewing the Overview tab, **Then** the countdown timer is displayed and all chart sections show appropriate placeholders (not errors).
3. **Given** an ACTIVE campaign that just started (metrics exist but are minimal), **When** viewing charts, **Then** the timeline shows the few available data points, the funnel shows current counts, and the heatmap shows a placeholder if insufficient data.
4. **Given** the stats API returns an error for one chart, **When** the Overview tab renders, **Then** only the affected chart shows an error message; other charts continue to display normally.

---

### Edge Cases

- What happens when a campaign has exactly 1 timeline data point? The timeline chart should render that single point without error; the stacked area degrades to a single vertical line.
- What happens when all contacts are suppressed (none sent)? The funnel shows Targeted and Suppressed only. Timeline and heatmap show empty state.
- What happens when timeline data arrives via SSE mid-view? Charts should update with new data without full re-render or loss of zoom/pan state.
- How does the system handle a campaign with 50,000+ timeline data points? Data should be bucketed at a coarser granularity (e.g., hourly instead of per-minute) to keep the chart responsive.
- What happens when the user's browser timezone differs from Asia/Dubai? Charts display in the browser's local timezone by default, with Asia/Dubai as the documented primary use case.
- What happens when the campaign spans midnight in the user's timezone? The timeline x-axis labels correctly show the date boundary.
- How does the heatmap behave when a campaign ran for exactly 1 day? It shows a single row (that date) with 24 hour columns.

## Requirements *(mandatory)*

### Functional Requirements

#### Stacked Area Timeline

- **FR-001**: System MUST render a stacked area chart on the Campaign Detail Overview tab showing delivery status progression over time.
- **FR-002**: System MUST display at least the following series: Sent, Delivered, Bounced, Complained, Suppressed. Additional series (Opened, Clicked) MUST appear when the channel supports tracking.
- **FR-003**: System MUST fill empty time intervals with zero values so no visual gaps appear in the chart.
- **FR-004**: System MUST render all timestamps in the user's local browser timezone.
- **FR-005**: System MUST display a shared tooltip showing the timestamp, value for each visible series, and a total across all visible series.
- **FR-006**: System MUST allow toggling individual series via the legend without affecting KPI totals or other chart values on the page.
- **FR-007**: System MUST handle up to 10,000 data points without visible UI jank by automatically increasing bucket granularity when data volume is high.

#### Delivery Funnel

- **FR-008**: System MUST display a funnel visualization showing the following stages in order: Targeted, Sent, Delivered, Opened (if tracked), Clicked (if tracked).
- **FR-009**: System MUST show Bounced, Complained, and Suppressed as clearly-labeled negative-path metrics alongside the funnel.
- **FR-010**: System MUST display exact counts and the percentage conversion rate between consecutive stages.
- **FR-011**: System MUST omit engagement stages (Opened, Clicked) for channels that do not support tracking (SMS, WhatsApp messages without read receipts) without leaving empty gaps.
- **FR-012**: System MUST ensure funnel counts match the values displayed in the KPI cards for all shared metrics.
- **FR-013**: System MUST show Suppressed contacts as "Not Sent (Suppressed)" with the correct count.

#### Hourly Engagement Heatmap

- **FR-014**: System MUST render a heatmap chart with hours of the day (0-23) on one axis and time periods (dates or day-of-week) on the other, showing engagement event counts.
- **FR-015**: System MUST default to showing Open events and provide a toggle to switch to Click events.
- **FR-016**: System MUST use day-of-week aggregation for campaigns spanning 7 or more days, and specific dates for shorter campaigns.
- **FR-017**: System MUST display a clear placeholder message when engagement event data is not available for the campaign's channel.
- **FR-018**: System MUST fill missing hours/days with zero values (lightest color), not blank cells.
- **FR-019**: System MUST show a tooltip on hover with the day/date, hour range, and exact event count.

#### Empty and Error States

- **FR-020**: System MUST show "No metrics yet" placeholders for all charts when the campaign is in DRAFT status.
- **FR-021**: System MUST show chart placeholders (not errors) when the campaign is in SCHEDULED status.
- **FR-022**: System MUST gracefully display partial data for campaigns that are ACTIVE with limited metrics available.
- **FR-023**: System MUST isolate chart errors so that a failure in one chart does not prevent other charts from rendering.

#### Cross-Cutting

- **FR-024**: All chart changes MUST support both English and Arabic localization, including RTL layout.
- **FR-025**: System MUST reuse existing data fetches (stats endpoint and SSE stream) and MUST NOT introduce additional polling or fetch loops.
- **FR-026**: All existing metrics, KPI cards, and navigation MUST remain unchanged in behavior and appearance.

### Key Entities

- **Timeline Data Point**: A time-bucketed snapshot containing a timestamp and counts for each delivery status (sent, delivered, bounced, complained, suppressed, opened, clicked). Provided as an array within the campaign stats response.
- **Funnel Stage**: A named stage in the delivery pipeline with a count and a conversion rate relative to the previous stage. Derived from the campaign stats summary.
- **Heatmap Cell**: A data point representing the engagement count for a specific hour-of-day and day/date combination. May require a new data source if not currently available.

## Assumptions

- The existing `CampaignStatsResponse.timeline` array (with fields: timestamp, sent, delivered, opened, clicked) is the primary data source for the stacked area chart. Bounced, complained, and suppressed counts will need to be added to this timeline array from the backend or derived from existing data.
- The existing funnel chart (`DeliveryFunnelChart.tsx`) will be enhanced in-place rather than replaced.
- The "Targeted" count for the funnel is available from `delivery.total` in the stats response.
- Suppressed count can be derived as `delivery.total - delivery.sent - delivery.pending` or provided explicitly by the backend.
- Heatmap data (per-hour engagement breakdowns) is NOT currently available in the stats response and will require either a new backend endpoint or client-side aggregation from existing event data.
- The user's primary timezone is Asia/Dubai, but implementation will use the browser's local timezone for generality.
- The existing SSE real-time update mechanism will be leveraged for live chart updates; no new WebSocket or polling mechanisms are needed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can identify delivery status trends over time within 5 seconds of opening the Overview tab, with the stacked area timeline rendering correctly for campaigns of any duration.
- **SC-002**: Users can determine the exact number of contacts lost at each stage of the delivery pipeline by reading the funnel chart, with all values reconciling against the KPI cards (zero discrepancy).
- **SC-003**: Users can identify peak engagement hours by viewing the heatmap, enabling data-driven decisions about optimal send times for future campaigns.
- **SC-004**: The Overview tab renders all charts without error for campaigns in every status (Draft, Scheduled, Active, Paused, Completed, Failed, Stopped) with appropriate empty states where data is unavailable.
- **SC-005**: All chart interactions (hover, legend toggle, metric switch) respond within 500ms, even with campaigns containing 10,000+ data points.
- **SC-006**: Existing metrics, KPI values, and page layout remain identical after the enhancement — no regression in any displayed number or navigation behavior.
- **SC-007**: All chart labels, tooltips, and placeholders are fully localized in both English and Arabic, with proper RTL rendering in Arabic.
