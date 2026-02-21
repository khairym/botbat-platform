# Implementation Plan: Enterprise Campaign UX

**Branch**: `009-enterprise-campaign-ux` | **Date**: 2026-02-06 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/009-enterprise-campaign-ux/spec.md`

## Summary

Enterprise-level campaign UX enhancements for `botbat-console`. Three launch modes (Draft/Fire Now/Schedule) on the campaign creation schedule step, circular countdown timer for scheduled campaigns, circular progress indicators on the Overview tab, fixed engagement timeline chart, and a new Delivery Details tab. **Frontend-only** — no backend changes.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode) with React 18.2.0
**Primary Dependencies**: react-apexcharts ^1.4.0, @radix-ui/react-tabs ^1.1.13, lucide-react ^0.446.0, i18next ^23.12.3
**Storage**: N/A (API-driven, no local storage changes)
**Testing**: Manual verification against 7-item checklist (see quickstart.md)
**Target Platform**: Web browser (Chrome, Firefox, Safari, Edge)
**Project Type**: Web application (monorepo submodule: botbat-console)
**Performance Goals**: Charts render in <500ms, countdown timer updates at 1fps without jank
**Constraints**: RTL (Arabic) support required, ApexCharts must be used for all charts (existing pattern), no new dependencies
**Scale/Scope**: 7 files modified/created in botbat-console

## Constitution Check

*GATE: Constitution is a blank template (not configured for this project). No gates to enforce.*

No violations — proceeding with design.

## Project Structure

### Documentation (this feature)

```text
specs/009-enterprise-campaign-ux/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0: Research decisions
├── data-model.md        # Phase 1: Data shapes (frontend-only)
├── quickstart.md        # Phase 1: Implementation quickstart
├── contracts/
│   └── component-contracts.yaml  # Phase 1: Component interface contracts
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2: Task breakdown (via /speckit.tasks)
```

### Source Code (botbat-console)

```text
botbat-console/src/
├── components/campaigns/
│   ├── CircularProgress.tsx        # NEW: ApexCharts radialBar wrapper
│   ├── CountdownTimer.tsx          # NEW: Circular countdown with 1s interval
│   ├── DeliveryDetailsTab.tsx      # NEW: Campaign config viewer tab
│   ├── ScheduleDialog.tsx          # NEW: Schedule modal for draft campaigns
│   ├── EngagementTimelineChart.tsx  # MODIFIED: Fix data mapping
│   ├── DeliveryFunnelChart.tsx     # EXISTING: No changes
│   ├── DailyPerformanceChart.tsx   # EXISTING: No changes
│   ├── ProgressBar.tsx             # EXISTING: No changes
│   └── KPICards.tsx                # EXISTING: No changes
├── pages/campaigns/
│   ├── create.tsx                  # MODIFIED: LaunchModeSelector on step 4
│   └── [id].tsx                    # MODIFIED: Countdown, circular progress, tabs, DRAFT actions
└── services/
    └── campaigns.service.ts        # EXISTING: No changes (all APIs exist)
```

**Structure Decision**: All changes are within the existing `botbat-console` submodule. 4 new component files, 3 modified files. No new directories needed.

## Design Decisions

### D1: Launch Mode Selection (US1)

**Current state**: Step 4 of campaign creation shows date/time/timezone fields and a hidden `publishImmediately` boolean with radio buttons labeled "Save Draft" and "Publish Now".

**New design**: Replace with three radio cards:
1. **Save as Draft** (FileEdit icon) — date/time fields hidden/optional, submit creates DRAFT
2. **Fire Now** (Zap icon) — date/time fields hidden, confirmation dialog on submit, creates ACTIVE
3. **Schedule Campaign** (Calendar icon) — date/time/timezone fields required, creates DRAFT + scheduled job

The `publishImmediately` boolean is replaced by a `launchMode: 'draft' | 'fire_now' | 'scheduled'` state variable. The submit handler maps: draft → status DRAFT (no schedule), fire_now → status ACTIVE (immediate start), scheduled → status DRAFT + schedule payload.

### D2: Countdown Timer (US3)

**Component**: `CountdownTimer.tsx`
- Uses `setInterval(1000)` in a `useEffect` with cleanup
- Renders an ApexCharts `radialBar` where the ring represents % of time elapsed
- Center text shows `HH:MM:SS` countdown
- Below the ring: "Scheduled to fire at {time} ({timezone})"
- When remaining ≤ 0: shows "Starting soon..." with a pulsing animation
- **Visibility**: Only shown when `campaign.status === 'DRAFT' && campaign.schedule?.startDate` exists and is in the future

### D3: Circular Progress Indicators (US4)

**Component**: `CircularProgress.tsx`
- ApexCharts `radialBar` type, single ring per component
- Props: `value` (0-100), `label`, `size` (sm/md/lg), `color` (auto or explicit), `locale`
- Auto color: green (#10B981) ≥70%, amber (#F59E0B) 30-69%, red (#EF4444) <30%
- `plotOptions.radialBar.hollow.size = '65%'` for clean center text
- Center shows percentage, label below the ring

**Placement on Overview tab**: Row of 4 circular progress rings:
1. Overall Progress (sent+failed / total) — Blue
2. Delivery Rate — Auto color
3. Open Rate — Auto color
4. Click Rate — Auto color

Below the rings: existing KPI cards (conversions, unsubscribes, bounce rate, etc.) remain as text cards.

### D4: Engagement Timeline Fix (US5)

**Root issue investigation needed**: The `EngagementTimelineChart.tsx` receives `stats.timeline` but may have data mapping issues. The fix will:
1. Verify `timeline` array is not undefined/empty before rendering
2. Map `timeline[].timestamp` → ApexCharts categories with proper date formatting
3. Map `timeline[].sent/delivered/opened/clicked` → series arrays
4. Add empty state when no timeline data exists
5. Verify channel-specific series filtering works

### D5: Delivery Details Tab (US6, US7)

**Component**: `DeliveryDetailsTab.tsx`
- Receives `campaign` and `distribution` props (already loaded on details page)
- Sections:
  1. **Channel Configuration**: Icon + channel name + type badge
  2. **Template**: Name + type + "View Template" link
  3. **Schedule**: Type badge (Immediate/Scheduled) + date/time + timezone
  4. **Audience**: Source badge (CDP/File Upload) + segment/file name + contact count
  5. **Variable Mappings**: Table per channel showing workflow variable → contact field
  6. **Distribution Schedule**: Daily allocation table (if `distribution.hasDistribution`)

**Tab integration**: Added as second tab in `[id].tsx` between Overview and Recipients List.

### D6: DRAFT Campaign Actions (US2)

On `[id].tsx` for DRAFT campaigns, add action buttons:
- **Fire Now** button: Opens confirmation dialog → calls `POST /campaigns/:id/start`
- **Schedule** button: Opens `ScheduleDialog` → calls `PUT /campaigns/:id` with schedule then `POST /campaigns/:id/start`

These replace the current limited action set for DRAFT campaigns.

## Implementation Order

### Phase A: New Components (Independent, can be developed in any order)
1. `CircularProgress.tsx` — Foundation component, used by Overview and CountdownTimer
2. `CountdownTimer.tsx` — Depends on ApexCharts radialBar pattern
3. `DeliveryDetailsTab.tsx` — Standalone presentational component
4. `ScheduleDialog.tsx` — Standalone modal component

### Phase B: Page Modifications (Depends on Phase A)
5. `create.tsx` — LaunchModeSelector replaces step 4
6. `[id].tsx` — Integrate CircularProgress, CountdownTimer, DeliveryDetailsTab, DRAFT actions
7. `EngagementTimelineChart.tsx` — Fix data mapping (independent of other changes)

## Complexity Tracking

No constitution violations to justify — this is a straightforward frontend feature enhancement using existing patterns and libraries.
