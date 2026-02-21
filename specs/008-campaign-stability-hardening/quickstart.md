# Quickstart: Campaign Stability Hardening

**Feature Branch**: `008-campaign-stability-hardening`
**Date**: 2026-02-06

## What This Is

A stability hardening effort for the existing campaign system. No new features, no UX changes, no new APIs. Only: correctness fixes, defensive guards, data consistency enforcement, and regression prevention.

## Key Constraint

**Do not change user-visible behavior.** Every fix must be invisible to the operator unless it prevents an error they would have encountered.

## Where to Start

### 1. Backend (botbat-apis)

**Files to modify** (in priority order):

| File | What to Do |
|------|------------|
| `src/modules/campaign/service/campaign.service.ts` | Re-enable commented-out `validateStatusTransition()` calls in `startCampaign()` and `pauseCampaign()`. Add status preservation in `update()`: `status: dto.status ?? current.status` |
| `src/modules/campaign/service/campaign-scheduler.service.ts` | Add DRAFT status check before job creation. Wrap DB insert + BullMQ.add in try/catch with rollback |
| `src/modules/campaign/service/campaign-progress.service.ts` | Add arithmetic invariant logging (warn if `sent + failed > total`). Use atomic PostgreSQL increments instead of read-modify-write |
| `src/modules/campaign/service/campaign-stats.service.ts` | Add division-by-zero guards in rate calculations |

**Schema change**: Add `version INTEGER NOT NULL DEFAULT 1` to campaign table for optimistic locking. Add unique constraint on `campaign_distribution_schedule.campaign_id`.

### 2. Frontend — botbat-console

**Files to modify**:

| File | What to Do |
|------|------------|
| `src/pages/campaigns/[id].tsx` | Add `STOPPED` to terminal state checks for distribution polling. Add max attempts (30) to export polling. Add null guards on stats rates |
| `src/pages/campaigns/create.tsx` | Add max attempts (30) to file processing polling. Add cleanup on unmount |

### 3. Frontend — console-v2

**Files to modify**:

| File | What to Do |
|------|------------|
| `src/hooks/api/use-campaigns.ts` | Make `refetchInterval` conditional: `refetchInterval: isTerminal(status) ? false : 5000` |
| `src/hooks/use-campaign-mutations.ts` | Fix optimistic update status values to match backend case (uppercase). Add 409 conflict handler with cache invalidation |
| `src/types/domain/campaign.ts` | Add `TERMINAL_STATUSES` constant. Consider normalizing status comparisons |
| `src/stores/slices/campaigns.slice.ts` | Add status validation before `updateCampaignStatus()` |

## What NOT to Touch

- Campaign creation wizard step sequence
- BullMQ delay calculation math
- RabbitMQ execution consumer
- Status transition matrix (the valid transitions list)
- Chart library or chart types
- File processing and column mapping pipeline
- Visual layout or tab ordering

## Before You Merge

Run the regression checklist in `spec.md` — all 19 items must pass. Key verifications:

1. Create a draft campaign → edit it → verify it stays DRAFT
2. Schedule a campaign → verify countdown is accurate (within 2s)
3. Complete a campaign → verify no polling continues
4. Double-click any action button → verify only one request fires
5. Compare Overview tab numbers against direct API response

## Architecture Notes

- **Status is king**: Never infer campaign state from timestamps. Always use the `status` field.
- **Terminal states**: `COMPLETED`, `ARCHIVED`, `FAILED`, `STOPPED` — no polling, no SSE, no progress updates.
- **Optimistic locking**: Use `version` field. Include in update requests, reject on mismatch (409).
- **Countdown**: `max(0, scheduledAt_utc - Date.now())`. Never negative. Null = "Schedule not set".
