# Data Model: Enterprise Campaign UX

**Feature**: 009-enterprise-campaign-ux
**Date**: 2026-02-06

## Overview

This feature is **frontend-only** — no database schema changes are required. All data entities already exist in the backend. This document describes the frontend data shapes consumed and any new derived/computed values.

## Existing Entities (No Changes)

### Campaign

The core entity. Already has all fields needed for this feature.

| Field | Type | Relevant For |
|-------|------|-------------|
| `id` | string (UUID) | All |
| `name` | string | Display |
| `description` | string | Delivery Details |
| `status` | enum (DRAFT, ACTIVE, PAUSED, COMPLETED, FAILED, STOPPED, ARCHIVED) | Launch mode, countdown, tab behavior |
| `channel` | enum (EMAIL, SMS, WHATSAPP) | Delivery Details, chart series |
| `channels` | string[] | Delivery Details |
| `workflowId` | string (UUID) | Delivery Details |
| `workflowName` | string | Delivery Details |
| `templateId` | string | Delivery Details |
| `template` | { id, name, channelType } | null | Delivery Details |
| `schedule` | { startDate: string, endDate?: string, timezone: string } | Countdown timer, schedule display |
| `targetAudience` | { source, totalContacts, cdpSegment?, uploadedFile?, uploadKey? } | Delivery Details |
| `channelMappings` | Array<{ channel, variableMappings, additionalColumns, isActive }> | Delivery Details |
| `progress` | CampaignProgressDto | Overview fallback |
| `createdAt` | string (ISO) | Display |
| `createdBy` | string | Display |
| `publishImmediately` | boolean | Launch mode (existing form state) |

### Campaign Stats Response

Real-time stats from SSE or polling. Drives the Overview tab.

| Field | Type | Relevant For |
|-------|------|-------------|
| `delivery.total` | number | Circular progress (total) |
| `delivery.sent` | number | Circular progress (sent rate) |
| `delivery.delivered` | number | Circular progress (delivery rate) |
| `delivery.pending` | number | KPI display |
| `delivery.failed` | number | KPI display |
| `delivery.deliveryRate` | number | Circular progress ring |
| `engagement.opened` | number | Circular progress (open rate) |
| `engagement.openRate` | number | Circular progress ring |
| `engagement.clicked` | number | Circular progress (click rate) |
| `engagement.clickRate` | number | Circular progress ring |
| `engagement.read` | number | WhatsApp-specific |
| `engagement.replied` | number | WhatsApp-specific |
| `errors.bounced` | number | Error display |
| `errors.rejected` | number | Error display |
| `errors.complained` | number | Error display |
| `errors.breakdown` | Array<{ reason, count }> | Error breakdown |
| `timeline` | Array<TimelinePoint> | Engagement timeline chart |

### Timeline Point

Individual data point for the engagement timeline chart.

| Field | Type | Description |
|-------|------|-------------|
| `timestamp` | string (ISO) | X-axis value |
| `sent` | number | Messages sent at this time |
| `delivered` | number | Messages delivered at this time |
| `opened` | number | Messages opened at this time |
| `clicked` | number | Links clicked at this time |

### Distribution Schedule

Multi-day delivery schedule. Drives the distribution table in Delivery Details.

| Field | Type | Description |
|-------|------|-------------|
| `hasDistribution` | boolean | Whether multi-day distribution exists |
| `totalContacts` | number | Total contacts in campaign |
| `dailyLimit` | number | Max contacts per day |
| `strategy` | enum (EVEN, FRONT_LOADED, CUSTOM) | Distribution strategy |
| `totalDays` | number | Total days for distribution |
| `currentDayIndex` | number | Current day (0-based) |
| `estimatedCompletion` | string (ISO) | Estimated completion date |
| `nextResumeAt` | string (ISO) | Next batch resume time |
| `dailyAllocations` | Array<DayAllocation> | Per-day breakdown |

### Day Allocation

| Field | Type | Description |
|-------|------|-------------|
| `day` | number | Day index |
| `date` | string | Date string |
| `amount` | number | Contacts allocated for this day |
| `sentCount` | number | Actually sent so far |
| `remaining` | number | Remaining for this day |
| `percentComplete` | number | Completion % for this day |
| `status` | enum (PENDING, IN_PROGRESS, COMPLETED) | Day status |

## New Derived/Computed Values (Frontend Only)

### Countdown Timer State

Computed in the countdown timer component from `campaign.schedule.startDate`:

| Value | Computation | Type |
|-------|-------------|------|
| `remainingMs` | `Math.max(0, new Date(scheduledAt).getTime() - Date.now())` | number |
| `hours` | `Math.floor(remainingMs / 3_600_000)` | number |
| `minutes` | `Math.floor((remainingMs % 3_600_000) / 60_000)` | number |
| `seconds` | `Math.floor((remainingMs % 60_000) / 1000)` | number |
| `isExpired` | `remainingMs <= 0` | boolean |
| `percentElapsed` | `((totalDuration - remainingMs) / totalDuration) * 100` | number |

### Circular Progress Values

Derived from stats, capped for visual display:

| Metric | Computation | Color Rule |
|--------|-------------|------------|
| Overall Progress | `(sent + failed) / totalContacts * 100` | Blue |
| Delivery Rate | `stats.delivery.deliveryRate ?? (delivered / sent * 100)` | Green >=70, Amber 30-69, Red <30 |
| Open Rate | `stats.engagement.openRate ?? (opened / delivered * 100)` | Green >=70, Amber 30-69, Red <30 |
| Click Rate | `stats.engagement.clickRate ?? (clicked / opened * 100)` | Green >=70, Amber 30-69, Red <30 |

All values capped at `Math.min(value, 100)` for visual ring, actual percentage shown as text.

## State Transitions Affecting UI

| Campaign Status | Countdown | Overview Progress | Delivery Details | Actions Available |
|----------------|-----------|-------------------|------------------|-------------------|
| DRAFT (no schedule) | Hidden | Empty/zero | Full config shown | Edit, Fire Now, Schedule |
| DRAFT (scheduled) | Visible, ticking | Empty/zero | Full config + schedule | Edit, Cancel Schedule |
| ACTIVE | Hidden | Live updating via SSE | Read-only | Pause, Stop |
| PAUSED | Hidden | Frozen at last values | Read-only | Resume, Stop |
| COMPLETED | Hidden | Final values | Read-only | Export |
| FAILED | Hidden | Partial values | Read-only | Retry (→DRAFT) |
| STOPPED | Hidden | Partial values | Read-only | Clone (→DRAFT) |
