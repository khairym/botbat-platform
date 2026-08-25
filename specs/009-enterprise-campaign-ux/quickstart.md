# Quickstart: Enterprise Campaign UX

**Feature Branch**: `009-enterprise-campaign-ux`
**Date**: 2026-02-06

## What This Is

Enterprise-level campaign creation and details UX enhancements for `botbat-console`. Covers three launch modes (Draft/Fire Now/Schedule), circular countdown timer for scheduled campaigns, enhanced Overview tab with circular progress indicators, fixed engagement timeline chart, and a new Delivery Details tab.

## Key Constraint

**Frontend-only changes.** No new API endpoints, no database changes, no backend modifications. All data is already available from existing APIs.

## Where to Start

### Files to Modify (in priority order)

| File | What to Do |
|------|------------|
| `src/pages/campaigns/create.tsx` (Step 4) | Replace schedule step with three-option LaunchModeSelector (Draft/Fire Now/Schedule). Conditionally show date/time fields. Add confirmation dialog for Fire Now. |
| `src/pages/campaigns/[id].tsx` | Add CountdownTimer for scheduled campaigns. Add Delivery Details tab. Replace rate KPIs with CircularProgress. Add Fire Now/Schedule action buttons for DRAFT. |
| `src/components/campaigns/CircularProgress.tsx` | **NEW** — ApexCharts radialBar wrapper. Props: value, label, size, color, locale. |
| `src/components/campaigns/CountdownTimer.tsx` | **NEW** — Circular countdown with 1s interval. Props: scheduledAt (UTC), timezone, size, locale. |
| `src/components/campaigns/DeliveryDetailsTab.tsx` | **NEW** — Tab content showing channel, template, schedule, audience, mappings, distribution. |
| `src/components/campaigns/ScheduleDialog.tsx` | **NEW** — Modal for scheduling a draft campaign from the details page. |
| `src/components/campaigns/EngagementTimelineChart.tsx` | Fix data mapping from `stats.timeline` to ApexCharts series. Fix timestamp formatting. Add empty state. |

### New Components (4 files)

1. **CircularProgress** — Reusable radialBar chart for percentage display
2. **CountdownTimer** — Circular countdown with live ticking
3. **DeliveryDetailsTab** — Campaign configuration viewer
4. **ScheduleDialog** — Modal for scheduling from details page

### Modified Components (3 files)

1. **create.tsx** — Schedule step → LaunchModeSelector
2. **[id].tsx** — Add countdown, circular progress, Delivery Details tab, DRAFT actions
3. **EngagementTimelineChart.tsx** — Fix data mapping and empty state

## What NOT to Touch

- Backend APIs (no new endpoints, no DTO changes)
- Database schema (no migrations)
- Campaign creation steps 1-3 (Basic Info, Audience, Mappings)
- ContactsTable component (Recipients tab)
- SSE/real-time update infrastructure
- Campaign list page (index.tsx)
- BullMQ scheduling logic
- File processing pipeline

## Before You Merge

Run these verifications:

1. **Create a Draft campaign** → verify schedule step shows three options, "Save as Draft" selected by default, date/time fields are optional → campaign created with DRAFT status
2. **Create a Fire Now campaign** → verify confirmation dialog appears → campaign created with ACTIVE status and live progress starts
3. **Create a Scheduled campaign** → verify date/time/timezone required → campaign details page shows circular countdown timer with correct time remaining
4. **View active campaign Overview** → verify circular progress rings for delivery rate, open rate, click rate → verify engagement timeline chart shows correct data points
5. **View Delivery Details tab** → verify channel, template, schedule, audience, mappings all display correctly
6. **Switch between all three tabs** → verify no data loss, no refetching, smooth transitions
7. **View in Arabic (RTL)** → verify all new components render correctly in RTL layout

## Architecture Notes

- **ApexCharts `radialBar`** for all circular displays (progress + countdown)
- **`setInterval(1000)`** for countdown, with `useEffect` cleanup
- **Countdown formula**: `max(0, scheduledAt_utc - Date.now())`
- **Color thresholds**: Green >=70%, Amber 30-69%, Red <30%
- **Tab state preserved**: Use controlled tab state, don't unmount tab content
- **Launch mode**: Replaces `publishImmediately: boolean` with `launchMode: 'draft' | 'fire_now' | 'scheduled'`
