# Research: Campaign Analytics Charts Enhancement

**Feature Branch**: `012-campaign-analytics-charts`  
**Date**: 2026-02-07

## Research Task 1: Timeline Data Availability for Stacked Area Chart

### Decision: Extend existing `TimelinePointDto` with `bounced`, `complained`, `rejected` fields

### Rationale
- The backend `getTimelineData()` in `campaign-stats.service.ts` already queries all `CampaignContact` records with timestamp fields including `bouncedAt`, `complaintAt`, `rejectedAt`
- The current aggregation loop only counts `sentAt`, `deliveredAt`, `openedAt`, `clickedAt` into time buckets
- Adding error counts to the same loop is a minimal, backward-compatible change (~30 min effort)
- No new database queries or schema changes needed — the timestamps already exist on the model
- The DTO extension is additive (new optional fields), so existing consumers are unaffected

### Alternatives Considered
1. **Client-side derivation from aggregate totals** — Rejected because aggregate error counts cannot be distributed across time buckets without timestamps
2. **New timeline endpoint** — Rejected because extending the existing endpoint is simpler and avoids additional network calls (FR-025 prohibits new fetches)
3. **Separate error-timeline endpoint** — Rejected for same reasons; adds complexity and a new fetch

### Key Data
- **Current `TimelinePointDto`**: `{ timestamp, sent, delivered, opened, clicked }`
- **Proposed extension**: `{ timestamp, sent, delivered, opened, clicked, bounced?, complained?, rejected? }`
- **Backend DB columns available**: `sentAt`, `deliveredAt`, `openedAt`, `clickedAt`, `bouncedAt`, `rejectedAt`, `complaintAt`, `unsubscribedAt`
- **Bucketing logic**: Dynamic (1h/4h/24h/7d based on campaign duration), max 12-42 buckets

---

## Research Task 2: Suppressed Contact Tracking

### Decision: Derive suppressed count from existing data; do NOT add `suppressedAt` column

### Rationale
- "Suppressed" means contacts that were validated and excluded before sending (e.g., invalid email, blacklisted)
- The suppressed count can be derived as: `delivery.total - delivery.sent - delivery.pending - delivery.failed`
- Or more simply for the funnel: `total - sent` when the campaign has finished processing
- Adding a `suppressedAt` column would require a Prisma migration, webhook integration, and retroactive data population — high effort for marginal value
- The per-bucket suppressed count is less meaningful since suppression happens during validation (pre-send), not spread over time. It should appear only in the funnel, not the timeline.

### Alternatives Considered
1. **Add `suppressedAt` DB field** — Rejected: requires migration, webhook changes, and is architecturally wrong (suppression is a pre-send event, not a delivery event)
2. **Add suppressed to timeline buckets** — Rejected: suppression happens at campaign start/validation, not during execution. Timeline should show delivery events only.

### Key Data
- Suppressed count for funnel = `delivery.total - delivery.sent - delivery.pending`
- For completed campaigns: `delivery.total - delivery.sent` (pending = 0)
- This calculation already matches the implicit gap in the current funnel (total → sent)

---

## Research Task 3: Heatmap Data Source

### Decision: Add new backend endpoint `GET /campaigns/:id/stats/engagement-heatmap`

### Rationale
- No hourly engagement aggregation currently exists in the backend
- The `openedAt` and `clickedAt` timestamps exist on `CampaignContact` and are sufficient for hour-of-day + day aggregation
- Client-side aggregation from the paginated contacts list would require fetching ALL contacts, which violates FR-025 (no extra fetch loops) and is impractical for large campaigns
- A dedicated backend endpoint performs a single efficient query and returns a small (<200 cells) result
- The endpoint follows the existing pattern in `campaign-stats.service.ts` of in-memory aggregation from contact records

### Alternatives Considered
1. **Client-side aggregation from timeline data** — Rejected: timeline data is pre-bucketed (1h/4h/24h) and doesn't preserve hour-of-day information across days
2. **Embed heatmap in the stats response** — Rejected: would bloat the SSE payload for a feature only relevant to completed/near-complete campaigns
3. **Skip heatmap entirely** — Considered but the spec marks it P2, not optional-skip. The placeholder approach for unavailable data handles the graceful degradation

### Key Data
- Input: `openedAt` and `clickedAt` timestamps from `CampaignContact`
- Output: Array of `{ hour: 0-23, day: 0-6 | date_string, opens: number, clicks: number }`
- For campaigns <7 days: `day` = specific date string
- For campaigns >=7 days: `day` = day-of-week index (aggregated)
- One fetch on initial load; no polling (heatmap is not real-time critical)

---

## Research Task 4: Chart Type for Funnel

### Decision: Keep existing horizontal bar chart, enhance with Targeted/Suppressed stages and negative-path sidebar

### Rationale
- ApexCharts v3.36.3 does not have a native funnel chart type
- The existing `DeliveryFunnelChart.tsx` uses `type: 'bar'` (horizontal) with distributed colors, which is an effective funnel emulation
- Replacing the chart type would break the existing UI and violate FR-026
- Enhancement = add "Targeted" as first stage, add "Not Sent (Suppressed)" between Targeted and Sent, and show Bounced/Complained as annotated sidebar metrics

### Alternatives Considered
1. **Switch to treemap or custom SVG funnel** — Rejected: adds a non-ApexCharts dependency and breaks existing pattern
2. **Use plotly.js funnel** — Rejected: introduces a new charting library dependency
3. **Custom CSS funnel** — Rejected: not interactive, no tooltips, inconsistent with other charts

---

## Research Task 5: Stacked Area vs Line Chart Migration

### Decision: Convert existing `EngagementTimelineChart` from `type: 'line'` to `type: 'area'` with `chart.stacked: true`

### Rationale
- The existing component already has the correct data mapping, series configuration, and ApexCharts integration
- Changing from `line` to `area` with `stacked: true` is a minimal config change in ApexCharts
- The stacked area provides better visual representation of cumulative delivery progression
- All existing features (timezone handling, responsive breakpoints, adaptive labels) are preserved
- The component simply needs: new series for error statuses, chart type change, and enhanced tooltip

### Implementation Notes
- Change `chart.type` from `'line'` to `'area'`
- Add `chart.stacked: true`
- Add `fill.type: 'gradient'` for visual appeal
- Extend series array with bounced/complained/rejected (from extended timeline DTO)
- Update tooltip formatter to show per-series values + total

---

## Research Task 6: ApexCharts Heatmap Capabilities

### Decision: Use ApexCharts `type: 'heatmap'` — confirmed available in v3.36.3

### Rationale
- ApexCharts heatmap chart type has been available since v3.x
- Configuration follows the standard ApexOptions pattern already used across all project charts
- Color range configuration supports the multi-shade intensity visualization needed
- Tooltip customization matches existing project patterns

### Key Configuration
```
chart.type = 'heatmap'
plotOptions.heatmap.colorScale.ranges = [
  { from: 0, to: 0, color: '#F3F4F6' },    // Empty (gray-100)
  { from: 1, to: 10, color: '#DBEAFE' },    // Low (blue-100)
  { from: 11, to: 50, color: '#93C5FD' },   // Medium (blue-300)
  { from: 51, to: 100, color: '#3B82F6' },  // High (blue-500)
  { from: 101, to: Infinity, color: '#1D4ED8' }  // Very high (blue-700)
]
```
- Series format: `{ name: 'Monday', data: [{ x: '00:00', y: 5 }, ...] }`

---

## Research Task 7: i18n Keys Needed

### Decision: Add new locale keys for chart labels, heatmap toggle, suppressed label, and empty states

### New Keys Required

**English (`public/locales/en/campaigns.json`)**:
- `delivery-timeline` — "Delivery Timeline"
- `delivery-funnel` — "Delivery Funnel"
- `engagement-heatmap` — "Engagement Heatmap"
- `heatmap-opens` — "Opens"
- `heatmap-clicks` — "Clicks"
- `heatmap-not-available` — "Not available until engagement events are collected"
- `total-at-point` — "Total"
- `targeted` — "Targeted"
- `not-sent-suppressed` — "Not Sent (Suppressed)"
- `bounced` — "Bounced"
- `complained` — "Complained"
- `rejected` — "Rejected"
- `drop-off` — "Drop-off"
- `conversion-rate` — "Conversion Rate"
- `no-metrics-yet` — "No metrics yet"
- `no-metrics-yet-description` — "Metrics will appear once the campaign starts processing"

**Arabic (`public/locales/ar/campaigns.json`)**: Corresponding Arabic translations.
