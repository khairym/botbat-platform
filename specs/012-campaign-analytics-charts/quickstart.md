# Quickstart: Campaign Analytics Charts Enhancement

**Feature Branch**: `012-campaign-analytics-charts`  
**Date**: 2026-02-07

## Overview

This feature enhances the Campaign Details Overview tab with three chart improvements:

1. **Stacked Area Timeline** — Convert the existing line chart to a stacked area chart with error-status series (bounced, complained, rejected)
2. **Enhanced Delivery Funnel** — Add Targeted/Suppressed stages and drop-off percentages to the existing funnel
3. **Engagement Heatmap** — New chart showing opens/clicks by hour-of-day and day

## Prerequisites

- Access to `botbat-console` and `botbat-apis` repositories
- Node.js and npm/yarn installed
- Running local or dev instance of the campaign backend

## File Map

### Files to Modify

| File | Change Type | Description |
|------|-------------|-------------|
| `botbat-apis/src/modules/campaign/dto/campaign-stats.dto.ts` | Extend | Add bounced/complained/rejected to TimelinePointDto |
| `botbat-apis/src/modules/campaign/service/campaign-stats.service.ts` | Extend | Add error fields to timeline aggregation, add heatmap method |
| `botbat-apis/src/modules/campaign/controller/campaign.controller.ts` | Extend | Add heatmap endpoint |
| `botbat-console/src/components/campaigns/EngagementTimelineChart.tsx` | Modify | Line → stacked area, add error series |
| `botbat-console/src/components/campaigns/DeliveryFunnelChart.tsx` | Modify | Add Targeted, Suppressed, drop-off percentages |
| `botbat-console/src/components/campaigns/index.ts` | Extend | Export new heatmap component |
| `botbat-console/src/pages/campaigns/[id].tsx` | Modify | Render heatmap, update funnel data passing |
| `botbat-console/src/services/campaigns.service.ts` | Extend | Add heatmap service method, extend stats types |
| `botbat-console/public/locales/en/campaigns.json` | Extend | Add new i18n keys |
| `botbat-console/public/locales/ar/campaigns.json` | Extend | Add new i18n keys (Arabic) |

### Files to Create

| File | Description |
|------|-------------|
| `botbat-console/src/components/campaigns/EngagementHeatmapChart.tsx` | New heatmap chart component |

## Implementation Order

### Phase 1: Backend (no frontend dependency)

1. **Extend `TimelinePointDto`** — Add optional `bounced`, `complained`, `rejected` fields
2. **Extend `getTimelineData()`** — Add error counts to bucket aggregation loop
3. **Add heatmap method** — New `getEngagementHeatmap()` in campaign-stats.service
4. **Add heatmap endpoint** — New `GET /campaigns/:id/stats/engagement-heatmap`

### Phase 2: Frontend Data Layer

5. **Update `CampaignStatsResponse`** type with new timeline fields
6. **Add `getCampaignEngagementHeatmap()`** service method
7. **Add i18n keys** to en/ar locale files

### Phase 3: Frontend Charts

8. **Modify `EngagementTimelineChart.tsx`** — Convert to stacked area, add error series
9. **Modify `DeliveryFunnelChart.tsx`** — Add Targeted, Suppressed, negative metrics
10. **Create `EngagementHeatmapChart.tsx`** — New component
11. **Update `[id].tsx`** — Wire heatmap, update funnel data, add empty states

### Phase 4: Testing & Polish

12. **Unit tests** for data mapping functions (timeline zero-fill, funnel derivation, heatmap matrix)
13. **Regression check** — Verify KPI values match funnel values match timeline totals
14. **i18n verification** — Check both EN and AR render correctly with RTL

## Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Suppressed count | Derived (`total - sent - pending`) | No DB field needed; suppression is a pre-send event |
| Heatmap data | New endpoint | Can't aggregate from timeline (bucketed), can't fetch all contacts client-side |
| Funnel chart type | Keep horizontal bar | ApexCharts v3.36 has no native funnel; bar emulation already works well |
| Stacked area migration | Modify existing component | Preserves timezone, responsive, SSE integration |
| Error series in timeline | Backend-provided per-bucket | Timestamps exist in DB; minimal aggregation change |

## Relevant Docs

- [Spec](./spec.md) — Feature specification with user stories and requirements
- [Research](./research.md) — Technical decisions and alternatives considered
- [Data Model](./data-model.md) — Entity definitions and derivation rules
- [Timeline DTO Contract](./contracts/timeline-dto-extension.md) — Backend DTO changes
- [Heatmap Endpoint Contract](./contracts/heatmap-endpoint.md) — New API endpoint spec
