# Implementation Plan: Campaign Analytics Charts Enhancement

**Branch**: `012-campaign-analytics-charts` | **Date**: 2026-02-07 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/012-campaign-analytics-charts/spec.md`

## Summary

Enhance the campaign analytics Overview tab with three chart improvements: (1) convert the existing engagement timeline from a line chart to a stacked area chart with additional error-status series (bounced, complained, rejected), (2) enhance the delivery funnel chart with Targeted/Suppressed stages and drop-off percentages, and (3) add a new hourly engagement heatmap chart. Backend changes are limited to extending the existing timeline DTO with error fields and adding one new lightweight heatmap endpoint. All changes reuse existing data fetches and preserve current behavior.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode) with React 18.2.0  
**Primary Dependencies**: react-apexcharts ^1.4.0 (apexcharts ^3.36.3), react-i18next, Axios (via apiClient), Lucide React icons  
**Storage**: N/A (API-driven, reads from existing campaign stats endpoints)  
**Testing**: Vitest (unit), React Testing Library (component), manual regression  
**Target Platform**: Web (modern browsers, desktop + mobile responsive)  
**Project Type**: Web (monorepo — botbat-console frontend + botbat-apis backend)  
**Performance Goals**: All chart interactions < 500ms, handle 10,000+ data points without jank  
**Constraints**: No new polling/fetch loops (FR-025), no breaking changes to existing UI (FR-026), RTL support required  
**Scale/Scope**: 3 chart components modified/added, 1 backend DTO extension, 1 new backend endpoint, 2 locale files updated

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution is using default template (not customized for this project). No specific gates to enforce. General principles applied:
- Simplicity: Enhancing existing components in-place rather than replacing. Deriving suppressed count from existing data rather than adding DB fields.
- Test-first: Unit tests for data mapping functions, config tests for chart options, regression test for metrics mismatch.
- Integration: Contract between frontend/backend validated via shared DTO structure.

**Pre-Phase 0 Gate**: PASS  
**Post-Phase 1 Gate**: PASS — No violations. Design stays within existing patterns.

## Project Structure

### Documentation (this feature)

```text
specs/012-campaign-analytics-charts/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── timeline-dto-extension.md
│   └── heatmap-endpoint.md
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
botbat-console/
├── src/
│   ├── components/campaigns/
│   │   ├── EngagementTimelineChart.tsx   # MODIFY: line → stacked area, add error series
│   │   ├── DeliveryFunnelChart.tsx       # MODIFY: add Targeted, Suppressed, drop-off %
│   │   ├── EngagementHeatmapChart.tsx    # NEW: hourly heatmap component
│   │   └── index.ts                     # MODIFY: add EngagementHeatmapChart export
│   ├── pages/campaigns/
│   │   └── [id].tsx                     # MODIFY: render heatmap, update funnel data
│   └── services/
│       └── campaigns.service.ts         # MODIFY: add heatmap API call, extend stats type
├── public/locales/
│   ├── en/campaigns.json                # MODIFY: add new i18n keys
│   └── ar/campaigns.json                # MODIFY: add new i18n keys
└── src/__tests__/                       # NEW: chart mapping unit tests

botbat-apis/
├── src/modules/campaign/
│   ├── dto/campaign-stats.dto.ts        # MODIFY: extend TimelinePointDto
│   ├── service/campaign-stats.service.ts # MODIFY: add error fields to timeline, add heatmap method
│   └── controller/campaign.controller.ts # MODIFY: add heatmap endpoint
```

**Structure Decision**: Existing monorepo structure with botbat-console (frontend) and botbat-apis (backend). All changes fit within existing module boundaries. One new component file (EngagementHeatmapChart.tsx), rest are modifications to existing files.

## Design Decisions

### D1: Stacked Area Timeline — Modify Existing Component

**Approach**: Convert `EngagementTimelineChart.tsx` from `type: 'line'` to `type: 'area'` with `chart.stacked: true`. Add new series for bounced, complained, rejected from extended backend DTO.

**Why**: Minimal diff, preserves existing timezone handling, adaptive labels, responsive breakpoints, and SSE integration. Only the chart config and series array change.

**Changes**:
- `chart.type`: `'line'` → `'area'`
- `chart.stacked`: add `true`
- `fill`: add gradient config for visual depth
- `series`: add bounced (red), complained (yellow), rejected (orange)
- `tooltip.y.formatter`: add total calculation across visible series
- `stroke.width`: reduce from 3 to 2 (stacked areas need thinner borders)

**Data mapping**:
```
Backend TimelinePointDto → Frontend series:
  sent → Series "Sent" (#3B82F6)
  delivered → Series "Delivered" (#10B981)
  opened → Series "Opened" (#8B5CF6) [EMAIL/WHATSAPP only]
  clicked → Series "Clicked" (#EC4899) [EMAIL only]
  bounced → Series "Bounced" (#EF4444) [NEW]
  complained → Series "Complained" (#F59E0B) [NEW]
  rejected → Series "Rejected" (#F97316) [NEW]
```

### D2: Funnel Enhancement — Extend Existing Component

**Approach**: Modify `DeliveryFunnelChart.tsx` to insert "Targeted" as first stage, compute "Suppressed" as `targeted - sent - pending`, and add negative-path annotations for Bounced/Complained.

**Why**: The existing horizontal bar funnel is well-implemented. Enhancement is additive — new stages inserted into the existing stages array, new fields in the props interface.

**Changes to props**:
```
Current FunnelData: { total, sent, delivered, opened, clicked, conversions? }
Enhanced FunnelData: { targeted, sent, delivered, opened, clicked, conversions?,
                       bounced, complained, suppressed, pending }
```

**Funnel stages** (EMAIL):
1. Targeted (targeted) — #6366F1
2. Not Sent / Suppressed (suppressed) — shown as annotation, not bar
3. Sent (sent) — #3B82F6
4. Delivered (delivered) — #10B981
5. Opened (opened) — #8B5CF6
6. Clicked (clicked) — #EC4899
7. Negative sidebar: Bounced (#EF4444), Complained (#F59E0B)

**Drop-off calculation**: `((prev - current) / prev * 100).toFixed(1)%`

### D3: Heatmap — New Component

**Approach**: Create `EngagementHeatmapChart.tsx` following existing ApexCharts patterns. Fetched once on mount via new `getCampaignEngagementHeatmap()` service method. Not connected to SSE (heatmap is not real-time critical).

**ApexCharts config**:
- `chart.type`: `'heatmap'`
- X-axis: hours 0-23 (categories: "00:00", "01:00", ... "23:00")
- Y-axis (series names): day-of-week or specific dates based on campaign duration
- Color scale: 5 ranges from gray-100 (0) to blue-700 (100+)
- Tooltip: custom formatter showing day, hour, exact count

**Toggle**: Simple two-button toggle (Opens/Clicks) above chart, using existing button styles.

### D4: Backend — Timeline DTO Extension

**Approach**: Add optional `bounced`, `complained`, `rejected` fields to `TimelinePointDto`. Extend the aggregation loop in `getTimelineData()` to count these from existing `bouncedAt`, `complaintAt`, `rejectedAt` timestamps.

**Why**: The timestamps already exist on `CampaignContact`. The aggregation loop already iterates all contacts. Adding three more counters per bucket is trivial.

**Backward compatibility**: New fields are optional (default 0), so existing consumers that don't read them are unaffected.

### D5: Backend — Heatmap Endpoint

**Approach**: Add `GET /campaigns/:id/stats/engagement-heatmap` endpoint that queries `CampaignContact` records with non-null `openedAt`/`clickedAt`, aggregates by hour-of-day and day, returns compact array.

**Response**: `{ cells: Array<{ hour: number, day: string, opens: number, clicks: number }>, mode: 'dates' | 'weekdays' }`

### D6: Empty State Strategy

**Approach**: Wrap each chart section in the Overview tab with a status-aware guard:
- DRAFT/SCHEDULED: show placeholder component (icon + message)
- ACTIVE with no data: show placeholder
- ACTIVE with data / COMPLETED / others: show chart
- Error: show error message, don't crash other charts

Use a shared `ChartEmptyState` inline component (not a new file — just a small helper within the page) to avoid repetition.

## Complexity Tracking

No constitution violations to justify. All changes follow existing patterns.
