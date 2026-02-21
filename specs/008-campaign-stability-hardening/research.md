# Research: Campaign Stability Hardening

**Feature Branch**: `008-campaign-stability-hardening`
**Date**: 2026-02-06

## Research Topics

### R1: Status Transition Validation Gaps

**Decision**: Enable all commented-out status transition validation; add frontend-side pre-validation mirror.

**Findings**:
- Backend `campaign.service.ts` has a valid transition matrix (`validateStatusTransition()` at lines 842-862)
- **Critical gap**: Validation calls are commented out in `startCampaign()` and `pauseCampaign()` methods
- `resumeCampaign()` and `stopCampaign()` do enforce validation
- No optimistic locking — concurrent requests can race past the check
- `InvalidStatusTransitionException` (409) is defined but not thrown in 2 of 4 lifecycle methods

**Rationale**: Re-enabling existing, already-written validation is the lowest-risk fix. The code exists and was presumably disabled during debugging. Adding a frontend mirror prevents unnecessary round-trips.

**Alternatives Considered**:
- Database-level constraints on status column: Rejected — PostgreSQL enum type already constrains valid values, but transition order requires application logic
- Pessimistic locking with `SELECT FOR UPDATE`: Rejected — high contention risk on hot campaign rows during execution

---

### R2: Race Condition Protection Strategy

**Decision**: Implement optimistic locking using a `version` field on the campaign table.

**Findings**:
- No locking mechanism exists on campaign updates
- The `update()` method reads current state, then writes — classic TOCTOU race
- Prisma supports optimistic concurrency via `@@version` or manual version field
- BullMQ job creation is not atomic with database updates — job can be queued but database update fail

**Rationale**: Optimistic locking is lightweight, doesn't require connection pool changes, and Prisma has built-in support via `update where version`.

**Alternatives Considered**:
- Pessimistic locking (`SELECT FOR UPDATE`): Rejected — adds latency to all reads and risks deadlocks in high-throughput scenarios
- Advisory locks: Rejected — overkill for this use case, adds PostgreSQL-specific dependency
- Idempotency keys on mutation endpoints: Considered for Phase 2 but not required for MVP stability

---

### R3: Draft Save Safety

**Decision**: Add explicit `status: 'DRAFT'` preservation guard in update path; block BullMQ job creation for draft campaigns.

**Findings**:
- `UpdateCampaignDto` has all fields as `@IsOptional()` — including `status`
- If `updateCampaignDto.status` is `undefined`, Prisma spread may set status to `undefined` (null)
- No guard prevents schedule fields from triggering job creation when status is DRAFT
- Scheduler service `create()` method auto-creates jobs regardless of campaign status

**Rationale**: Defensive check is non-breaking — adding `status: updateCampaignDto.status ?? currentCampaign.status` preserves existing behavior while closing the null gap.

**Alternatives Considered**:
- Remove `status` from `UpdateCampaignDto` entirely: Rejected — other flows legitimately update status via the update endpoint
- Add DTO-level conditional validation: Rejected — more complex, same outcome

---

### R4: Frontend Status Enum Inconsistency

**Decision**: Create a unified `TERMINAL_STATUSES` constant and use it across both `botbat-console` and `console-v2`; normalize status comparison to uppercase.

**Findings**:
- `console-v2` domain types use lowercase: `'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled' | 'failed'`
- `botbat-console` service types use uppercase: `'DRAFT' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'FAILED' | 'STOPPED'`
- Optimistic update mutations use lowercase strings ('running', 'paused') that may not match backend response
- Campaign details page `getStatusColor()` mixes UPPERCASE and regular case
- Status enum has different values: `ACTIVE` vs `running`, `STOPPED` vs `cancelled`

**Rationale**: A shared constant avoids breaking either codebase. Normalizing to uppercase for comparisons (using `.toUpperCase()`) is safe since the backend is the source of truth and uses uppercase.

**Alternatives Considered**:
- Full enum unification across both codebases: Rejected — too large a refactor for a stability effort; would touch every component that renders status
- Backend normalization layer: Rejected — backend already uses consistent uppercase; the problem is frontend-only

---

### R5: Countdown Timer Accuracy

**Decision**: Use `scheduledAt` (UTC) from backend directly; compute remaining time as `scheduledAt - Date.now()`; clamp to `Math.max(0, remaining)`.

**Findings**:
- Backend stores `scheduledAt` in UTC
- Frontend converts using IANA timezone from campaign schedule config
- Current implementation has no explicit negative-value guard
- Timer drift can occur if `setInterval` accumulates jitter over long periods
- If `scheduledAt` is null but status is 'scheduled', timer will crash with NaN

**Rationale**: UTC comparison is timezone-agnostic. Clamping to zero handles past-time campaigns. Null check handles data inconsistency.

**Alternatives Considered**:
- Server-side countdown (send remaining seconds): Rejected — introduces network latency into the timer, making it less accurate
- Web Worker for timer: Rejected — overkill; `requestAnimationFrame` or `setInterval` with drift correction is sufficient

---

### R6: Polling Strategy for Terminal States

**Decision**: Conditionally disable `refetchInterval` in TanStack Query hooks when campaign status is in `TERMINAL_STATUSES`.

**Findings**:
- `useCampaignProgress` has a hardcoded `refetchInterval: 5000` with no status check
- TanStack Query supports `refetchInterval: false` to disable
- SSE hook correctly stops on terminal states, but polling hooks do not
- Distribution polling also continues for STOPPED campaigns (missing from terminal check)
- Export polling has no max attempts — can run indefinitely

**Rationale**: TanStack Query's `refetchInterval` accepts `false | number`, making conditional polling trivial. No new abstraction needed.

**Alternatives Considered**:
- Custom polling hook with status awareness: Rejected — TanStack Query already supports this natively
- Remove polling entirely and rely on SSE: Rejected — SSE is a secondary system; polling is the primary data fetching strategy

---

### R7: Progress Data Arithmetic Integrity

**Decision**: Add client-side invariant checks on progress data before rendering; display raw values if invariants are violated (don't crash).

**Findings**:
- Backend progress service does blind additive updates with no arithmetic validation
- `sent + failed` can exceed `totalContacts` if updates are applied out of order
- Division by zero possible when `totalContacts = 0`
- No checks that delivery funnel is monotonically decreasing (delivered ≤ sent)
- Timeline bucket sums are not validated against aggregate counters

**Rationale**: Client-side validation is non-breaking — it displays whatever the backend sends but prevents crashes. Backend fixes (atomic increments, invariant constraints) are complementary but higher-risk.

**Alternatives Considered**:
- Backend-only fix with PostgreSQL CHECK constraints: Rejected — constraints on progress table would cause hard failures if race conditions produce invalid data; soft validation is safer
- Ignoring the issue: Rejected — division by zero causes NaN in UI, which is a visible bug

---

### R8: Optimistic Update Rollback Correctness

**Decision**: Ensure rollback uses the exact pre-mutation campaign state stored in `onMutate` context; verify status enum values match domain types.

**Findings**:
- `use-campaign-mutations.ts` stores `previous` state in `onMutate` for rollback
- Optimistic updates use hardcoded lowercase strings ('running', 'paused') that may not match the backend's uppercase format
- Rollback correctly restores `previous` state in `onError`
- No explicit loading-state reset in `onError` (relies on `onSettled`)
- If mutation network timeout occurs, `onError` may not fire for several seconds

**Rationale**: Fixing the status enum values in optimistic updates is a one-line change per mutation. The rollback mechanism itself is sound.

**Alternatives Considered**:
- Remove optimistic updates entirely: Rejected — significant UX regression (button click with 200ms delay feels slow)
- Add `onError` loading reset: Low priority — `onSettled` fires reliably; the gap is sub-second

---

### R9: Infinite Polling Loop Prevention

**Decision**: Add `maxAttempts` counter to file processing polling and export polling; timeout after 60 seconds (30 attempts at 2s intervals).

**Findings**:
- File processing monitoring uses `setInterval(checkStatus, 2000)` with no max attempts
- Export progress polling uses `setTimeout(pollExport, 2000)` recursively with no max attempts
- If backend returns QUEUED/PROCESSING indefinitely, these loops never stop
- No cleanup on component unmount for the file processing interval

**Rationale**: Adding a counter is trivial and prevents resource leaks. 60 seconds is generous enough for normal operations while preventing indefinite loops.

**Alternatives Considered**:
- AbortController-based timeout: More complex, same outcome
- Backend-side timeout (auto-fail stuck jobs): Good complementary fix but doesn't protect the frontend from the loop
