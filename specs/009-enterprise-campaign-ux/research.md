# Research: Enterprise Campaign UX

**Feature**: 009-enterprise-campaign-ux
**Date**: 2026-02-06

## R1: Campaign Launch Mode UI Pattern

**Decision**: Three-option radio card group on the Schedule step (step 4) replacing the current date/time-only layout.

**Rationale**: The current schedule step only shows date/time fields with a hidden `publishImmediately` flag that has no UI toggle. Operators need explicit, visually distinct options to choose between Draft, Fire Now, and Scheduled modes. Radio cards (not radio buttons) provide clearer visual weight and allow sub-content (description, conditional fields) per option.

**Alternatives considered**:
- Simple radio buttons: Too subtle for such a critical decision
- Separate buttons at the bottom: Splits the decision from the context
- Toggle switches: Not appropriate for 3 mutually exclusive options

## R2: Circular Progress Component

**Decision**: Use ApexCharts `radialBar` chart type for circular progress indicators.

**Rationale**: ApexCharts is already installed (`^3.36.3` / `react-apexcharts ^1.4.0`) and used for all existing charts. The `radialBar` type supports single or multi-ring displays with center labels — exactly what's needed for delivery rate, open rate, and click rate indicators.

**Key Pattern**:
```typescript
import ReactApexChart from 'react-apexcharts';
import { ApexOptions } from 'apexcharts';
// type="radialBar", series=[percentage], plotOptions.radialBar.hollow.size='65%'
```

**Alternatives considered**:
- SVG-based custom circular progress: More flexible but inconsistent with existing chart pattern
- CSS-only circular progress: Limited animation and customization
- New library (e.g., react-circular-progressbar): Adds unnecessary dependency

## R3: Countdown Timer Implementation

**Decision**: Custom React component using `setInterval(1000)` with `useEffect` cleanup. Circular visual using ApexCharts `radialBar` where the ring represents percentage of time elapsed.

**Rationale**: No countdown library is needed — the calculation is `max(0, scheduledAt_utc - Date.now())`. The visual should match the circular progress pattern for consistency. The ring fills as time passes (0% at schedule creation, 100% at launch time).

**Key calculation**: `const remaining = Math.max(0, new Date(scheduledAt).getTime() - Date.now())`

**Alternatives considered**:
- react-countdown: Adds dependency for trivial calculation
- Linear progress bar: Inconsistent with the circular theme
- Text-only countdown: Lacks visual impact for enterprise UX

## R4: Engagement Timeline Chart Fix

**Decision**: Debug and fix the existing `EngagementTimelineChart.tsx` component. The chart uses ApexCharts `area` type and receives `stats.timeline` data. The fix will ensure proper data mapping from `TimelinePointDto[]` to ApexCharts series format.

**Rationale**: The component exists and follows project patterns. The issue is likely in data transformation (mapping `timeline[].timestamp` to categories and `timeline[].sent/delivered/opened/clicked` to series), not in the chart configuration itself.

**Key data shape**:
```typescript
timeline: Array<{ timestamp: string; sent: number; delivered: number; opened: number; clicked: number }>
```

**Alternatives considered**:
- Rewrite with different chart type: Unnecessary — area chart is correct for time-series
- Switch to a different chart library: Inconsistent with codebase

## R5: Delivery Details Tab Content

**Decision**: Extract existing "Campaign Information" section from the Overview tab into a dedicated "Delivery Details" tab, and enhance it with additional fields (template preview, variable mappings table, distribution schedule).

**Rationale**: The Overview tab currently contains campaign configuration info (workflow, channel, template references) mixed with performance data. Separating into a dedicated tab follows the three-tab structure: Overview (performance), Delivery Details (configuration), Recipients List (contacts).

**Content sections for Delivery Details**:
1. Channel Configuration — channel name, type, icon
2. Template Details — template name, type, preview content
3. Schedule — type (Immediate/Scheduled), start date/time, timezone
4. Audience — source (CDP/File), segment/file name, contact count
5. Variable Mappings — table of workflow variable → contact field mappings
6. Distribution Schedule — daily allocation table (if multi-day)

**Data sources** (all already loaded on the details page):
- `campaign.channel`, `campaign.channels`, `campaign.channelMappings`
- `campaign.template`
- `campaign.schedule`
- `campaign.targetAudience`
- `distribution` (DistributionScheduleDto)

## R6: Existing Color Palette

**Decision**: Use the established project color palette for all new components.

**Palette**:
- Blue: `#3B82F6` — Primary actions, info
- Green: `#10B981` — Success, good rates (>70%)
- Red: `#EF4444` — Failure, bad rates (<30%)
- Purple: `#8B5CF6` — Engagement metrics
- Pink: `#EC4899` — Click metrics
- Amber: `#F59E0B` — Warnings, moderate rates (30-70%)
- Indigo: `#6366F1` — Secondary metrics
- Teal: `#14B8A6` — Tertiary metrics

**Rate color thresholds**:
- Green (good): >= 70%
- Amber (moderate): 30-69%
- Red (low): < 30%

## R7: RTL Support Pattern

**Decision**: Follow existing RTL pattern — `locale === 'ar'` check, `dir` attribute on wrapper, `isRTL` prop for chart axis/legend positioning.

**Pattern**:
```typescript
const isRTL = locale === 'ar';
// chart.defaultLocale: 'ar', yaxis.opposite: true, legend.horizontalAlign: 'right'
// <div dir={isRTL ? 'rtl' : 'ltr'}>
```
