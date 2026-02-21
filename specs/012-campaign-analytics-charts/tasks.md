# Tasks: Campaign Analytics Charts Enhancement

**Input**: Design documents from `/specs/012-campaign-analytics-charts/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Include exact file paths in descriptions

## User Story Mapping

- **US1**: Stacked Area Delivery Timeline (P1)
- **US2**: Delivery Funnel Chart Improvement (P1)
- **US3**: Hourly Engagement Heatmap (P2)
- **US4**: Empty and Error States Across All Charts (P1)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: i18n keys and frontend type updates shared across all stories

- [x] T001 [P] Add new i18n keys for all chart enhancements to `botbat-console/public/locales/en/campaigns.json` — keys: `delivery-timeline`, `delivery-funnel`, `engagement-heatmap`, `heatmap-opens`, `heatmap-clicks`, `heatmap-not-available`, `total-at-point`, `targeted`, `not-sent-suppressed`, `bounced`, `complained`, `rejected`, `drop-off`, `conversion-rate`, `no-metrics-yet`, `no-metrics-yet-description`
- [x] T002 [P] Add corresponding Arabic i18n keys to `botbat-console/public/locales/ar/campaigns.json` — same keys as T001 with Arabic translations

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Backend DTO and type extensions that all frontend stories depend on

**CRITICAL**: No frontend chart work can begin until this phase is complete

- [x] T003 Extend `TimelinePointDto` with optional `bounced`, `complained`, `rejected` fields (default 0) in `botbat-apis/src/modules/campaign/dto/campaign-stats.dto.ts` — add `@ApiProperty({ required: false, default: 0 })` for each new field
- [x] T004 Extend the `getTimelineData()` aggregation loop in `botbat-apis/src/modules/campaign/service/campaign-stats.service.ts` to count `bouncedAt`, `complaintAt`, `rejectedAt` into time buckets — add these three fields to the Prisma `select` clause and increment per-bucket counters in the existing loop
- [x] T005 Update `CampaignStatsResponse.timeline` type in `botbat-console/src/services/campaigns.service.ts` — add optional `bounced?: number`, `complained?: number`, `rejected?: number` fields to the timeline array item type

**Checkpoint**: Backend returns extended timeline data; frontend types accept it. Existing behavior unchanged.

---

## Phase 3: User Story 1 — Stacked Area Delivery Timeline (Priority: P1) MVP

**Goal**: Convert the existing engagement timeline line chart to a stacked area chart with error-status series (bounced, complained, rejected) and enhanced tooltips with totals.

**Independent Test**: Navigate to any completed campaign's Overview tab. Verify stacked area chart renders with color-coded series for sent, delivered, opened, clicked, bounced, complained, rejected. Hover to see tooltip with per-series values and total. Toggle legend items. Check timezone-correct x-axis labels.

### Implementation for User Story 1

- [x] T006 [US1] Modify chart type and stacking config in `botbat-console/src/components/campaigns/EngagementTimelineChart.tsx` — change `chart.type` from `'line'` to `'area'`, add `chart.stacked: true`, add `fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.45, opacityTo: 0.05 } }`, reduce `stroke.width` from 3 to 2
- [x] T007 [US1] Add error-status series to `EngagementTimelineChart.tsx` — extend the series-building `useMemo` to include bounced (#EF4444), complained (#F59E0B), rejected (#F97316) series mapped from `d.bounced || 0`, `d.complained || 0`, `d.rejected || 0`. These series should appear for all channels (errors are universal).
- [x] T008 [US1] Enhance tooltip formatter in `EngagementTimelineChart.tsx` — update `tooltip.custom` or `tooltip.y.formatter` to show a shared tooltip with: timestamp, value per visible series, and a "Total" row summing all visible series at that point
- [x] T009 [US1] Update the `TimelineDataPoint` interface in `EngagementTimelineChart.tsx` props to include `bounced?: number`, `complained?: number`, `rejected?: number` fields

**Checkpoint**: Stacked area timeline renders with all series. Tooltip shows totals. Legend toggles work. Existing KPI values unchanged.

---

## Phase 4: User Story 2 — Delivery Funnel Chart Improvement (Priority: P1)

**Goal**: Enhance the existing horizontal bar funnel with Targeted as first stage, Suppressed as an annotation, and Bounced/Complained as negative-path metrics with drop-off percentages.

**Independent Test**: Open a completed email campaign detail page. Verify funnel shows: Targeted → Sent → Delivered → Opened → Clicked with exact counts and conversion percentages. Verify "Not Sent (Suppressed)" appears with correct count. Verify Bounced/Complained shown as sidebar metrics. Verify values match KPI cards. Test SMS campaign omits Opened/Clicked.

### Implementation for User Story 2

- [x] T010 [US2] Extend the `FunnelData` props interface in `botbat-console/src/components/campaigns/DeliveryFunnelChart.tsx` — rename `total` to `targeted` (or add `targeted` alongside), add `bounced: number`, `complained: number`, `suppressed: number`, `pending: number` fields
- [x] T011 [US2] Update funnel stage building logic in `DeliveryFunnelChart.tsx` — replace the first stage "Total Contacts" with "Targeted" using `data.targeted`, compute suppressed as `data.targeted - data.sent - data.pending`, insert suppressed stage between Targeted and Sent if suppressed > 0, labeled "Not Sent (Suppressed)" in gray (#9CA3AF)
- [x] T012 [US2] Add negative-path metrics section below the funnel chart in `DeliveryFunnelChart.tsx` — display Bounced (red badge with count) and Complained (yellow badge with count) as clearly-labeled items below the bar chart, only when values > 0
- [x] T013 [US2] Enhance conversion rate labels in `DeliveryFunnelChart.tsx` — update data labels and tooltip to show `value (X.X% of prev)` format with drop-off calculation `((prev - current) / prev * 100).toFixed(1)`
- [x] T014 [US2] Update funnel data preparation in `botbat-console/src/pages/campaigns/[id].tsx` — update the `funnelData` object to pass `targeted: totalContacts`, `bounced: stats.errors.bounced`, `complained: stats.errors.complained`, `suppressed: totalContacts - kpiData.sent - (stats?.delivery?.pending || 0)`, `pending: stats?.delivery?.pending || 0`

**Checkpoint**: Funnel shows all stages with counts and percentages. Suppressed visible. Negative metrics shown. Values match KPIs. SMS omits engagement stages.

---

## Phase 5: User Story 3 — Hourly Engagement Heatmap (Priority: P2)

**Goal**: Add a new heatmap chart showing opens/clicks by hour-of-day and day, with a metric toggle, fetched from a new backend endpoint.

**Independent Test**: Open a completed email campaign with open/click events. Verify heatmap displays with 24 hour columns and day rows. Toggle between Opens and Clicks. Hover for tooltips. Verify SMS campaigns show "Not available" placeholder. Verify campaigns < 7 days show date rows; >= 7 days show weekday rows.

### Backend for User Story 3

- [x] T015 [P] [US3] Create `EngagementHeatmapResponseDto` and `HeatmapCellDto` classes in `botbat-apis/src/modules/campaign/dto/campaign-stats.dto.ts` — `HeatmapCellDto: { hour: number, day: string, opens: number, clicks: number }`, `EngagementHeatmapResponseDto: { cells: HeatmapCellDto[], mode: 'dates' | 'weekdays', timezone: string }`
- [x] T016 [US3] Implement `getEngagementHeatmap(campaignId: string, timezone: string)` method in `botbat-apis/src/modules/campaign/service/campaign-stats.service.ts` — query CampaignContact records with non-null openedAt/clickedAt, determine mode (dates if < 7 days, weekdays if >= 7), aggregate by hour-of-day and day in the target timezone, return HeatmapResponse
- [x] T017 [US3] Add `GET /campaigns/:campaignId/stats/engagement-heatmap` endpoint in `botbat-apis/src/modules/campaign/controller/campaign.controller.ts` — accept optional `tz` query parameter (default "Asia/Dubai"), call `getEngagementHeatmap()`, return `EngagementHeatmapResponseDto`

### Frontend for User Story 3

- [x] T018 [US3] Add `EngagementHeatmapResponseDto` type and `getCampaignEngagementHeatmap(id: string, tz?: string)` method in `botbat-console/src/services/campaigns.service.ts` — `GET /campaigns/${id}/stats/engagement-heatmap` with optional tz param
- [x] T019 [US3] Create `EngagementHeatmapChart.tsx` in `botbat-console/src/components/campaigns/` — ApexCharts heatmap (`chart.type: 'heatmap'`), props: `{ data: HeatmapCellDto[], mode: 'dates' | 'weekdays', channel: string }`. X-axis: hours 0-23 as categories. Y-axis: series per day/weekday. Color scale: 5 ranges (gray-100 for 0, blue-100 to blue-700 for increasing values). Custom tooltip showing day, hour range, exact count. Opens/Clicks toggle using two-button group above chart. Empty state with Clock icon and "heatmap-not-available" i18n key when data is empty or channel is SMS.
- [x] T020 [US3] Export `EngagementHeatmapChart` from `botbat-console/src/components/campaigns/index.ts` — add named and default export following existing pattern
- [x] T021 [US3] Integrate heatmap into Overview tab in `botbat-console/src/pages/campaigns/[id].tsx` — add state for heatmap data, fetch via `getCampaignEngagementHeatmap` on mount (only for ACTIVE/COMPLETED campaigns with EMAIL/WHATSAPP channel), render `EngagementHeatmapChart` in a Card below the existing charts section with localized header "engagement-heatmap"

**Checkpoint**: Heatmap renders for email campaigns with engagement data. Toggle switches between opens/clicks. SMS shows placeholder. Tooltips work.

---

## Phase 6: User Story 4 — Empty and Error States (Priority: P1)

**Goal**: Ensure all charts display appropriate placeholders for DRAFT, SCHEDULED, and error states, and that one chart's error doesn't crash the others.

**Independent Test**: View campaigns in DRAFT, SCHEDULED, ACTIVE (just started), COMPLETED, and FAILED states. Verify each chart section shows the correct state (placeholder, partial data, or full chart). Simulate a stats API error and verify other charts still render.

### Implementation for User Story 4

- [x] T022 [US4] Add status-aware chart guards in `botbat-console/src/pages/campaigns/[id].tsx` — wrap each chart section (timeline, funnel, heatmap) with a condition: if DRAFT/SCHEDULED show placeholder with BarChart3 icon + "no-metrics-yet" message; if ACTIVE with empty data show placeholder; otherwise render chart. Use a small inline `ChartPlaceholder` helper (icon + title + description).
- [x] T023 [US4] Add error boundaries around each chart section in `botbat-console/src/pages/campaigns/[id].tsx` — wrap each chart Card in a try/catch error boundary (React class component or ErrorBoundary wrapper) so that a rendering error in one chart shows a localized error message in that section without affecting other charts
- [x] T024 [US4] Handle heatmap fetch error gracefully in `botbat-console/src/pages/campaigns/[id].tsx` — wrap the heatmap fetch in try/catch, set an error state, and display a non-blocking error message in the heatmap Card if the fetch fails while leaving timeline and funnel intact

**Checkpoint**: All campaign statuses display correct chart states. Error in one chart doesn't cascade. No blank/broken sections.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: RTL support verification, regression checks, and final cleanup

- [x] T025 [P] Verify RTL rendering of all three charts with Arabic locale — test `EngagementTimelineChart`, `DeliveryFunnelChart`, `EngagementHeatmapChart` with `dir="rtl"` and Arabic i18n keys; fix any layout/alignment issues
- [x] T026 [P] Verify KPI-to-funnel value consistency — manually compare KPI card values (sent, delivered, opened, clicked) against funnel stage values for at least 3 test campaigns; confirm zero discrepancy per FR-012
- [x] T027 Verify existing behavior preservation — check that campaign list page, campaign creation, campaign controls (pause/resume/stop), export, and navigation all function identically after the changes per FR-026

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — can start immediately
- **Phase 2 (Foundational)**: No dependencies on Phase 1 — can run in parallel with Phase 1
- **Phase 3 (US1 - Timeline)**: Depends on Phase 2 (needs extended DTO + types)
- **Phase 4 (US2 - Funnel)**: Depends on Phase 1 (needs i18n keys). Independent of Phase 3.
- **Phase 5 (US3 - Heatmap)**: Backend tasks (T015-T017) have no frontend dependencies and can start in parallel with Phase 2. Frontend tasks (T018-T021) depend on Phase 1 (i18n) and T015-T017 (backend).
- **Phase 6 (US4 - Empty States)**: Depends on Phases 3, 4, 5 (all charts must exist before wrapping with guards)
- **Phase 7 (Polish)**: Depends on all previous phases

### User Story Independence

- **US1 (Timeline)**: Fully independent. Only needs Foundational phase.
- **US2 (Funnel)**: Fully independent. Only needs i18n keys.
- **US3 (Heatmap)**: Fully independent. Backend can start immediately; frontend needs i18n + backend.
- **US4 (Empty States)**: Depends on US1, US2, US3 being implemented (wraps their charts).

### Within Each User Story

- Backend before frontend (where applicable)
- Props/interface changes before implementation
- Core chart changes before tooltip/label enhancements
- Component implementation before page integration

### Parallel Opportunities

- T001 + T002 (i18n EN + AR) can run in parallel
- T003 + T004 (backend DTO + aggregation) are sequential but T005 (frontend types) can parallel with T003
- US3 backend (T015-T017) can run in parallel with US1 and US2 frontend work
- T025 + T026 (RTL + regression) can run in parallel

---

## Parallel Example: Maximum Parallelism

```
Parallel batch 1 (immediate start):
  T001 — EN i18n keys
  T002 — AR i18n keys
  T003 — Backend DTO extension
  T015 — Backend heatmap DTOs

Sequential after T003:
  T004 — Backend timeline aggregation extension

Parallel batch 2 (after T003 + T004):
  T005 — Frontend type update
  T016 — Backend heatmap service method

Parallel batch 3 (after T005):
  T006-T009 — US1 Timeline chart (sequential within)
  T010-T013 — US2 Funnel chart (sequential within)
  T017 — Backend heatmap endpoint

Parallel batch 4 (after T017):
  T018-T021 — US3 Heatmap frontend (sequential within)

Sequential after all charts:
  T022-T024 — US4 Empty states

Parallel batch 5:
  T025 — RTL verification
  T026 — KPI consistency check
  T027 — Regression verification
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: i18n keys (T001-T002)
2. Complete Phase 2: Backend DTO + frontend types (T003-T005)
3. Complete Phase 3: Stacked area timeline (T006-T009)
4. **STOP and VALIDATE**: Open a completed campaign → verify stacked area chart renders correctly
5. Deploy if ready — immediate value delivered

### Incremental Delivery

1. Setup + Foundational → Backend and types ready
2. Add US1 (Timeline) → Test → Deploy (MVP!)
3. Add US2 (Funnel) → Test → Deploy (enhanced funnel)
4. Add US3 (Heatmap) → Test → Deploy (engagement insights)
5. Add US4 (Empty States) → Test → Deploy (polish)
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With 2 developers:
1. Both complete Setup + Foundational together
2. Developer A: US1 (Timeline) then US4 (Empty States)
3. Developer B: US2 (Funnel) then US3 (Heatmap backend+frontend)
4. Polish phase together

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Backend timeline extension (T003-T004) is backward-compatible — no breaking changes
- Heatmap is a NEW endpoint + component — lowest risk to existing functionality
- Funnel enhancement is in-place modification — test regression carefully
- All chart changes must preserve existing SSE real-time update behavior
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
