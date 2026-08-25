# Implementation Plan: Campaign Stability Hardening

**Branch**: `008-campaign-stability-hardening` | **Date**: 2026-02-06 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/008-campaign-stability-hardening/spec.md`

## Summary

Harden the existing campaign system by re-enabling disabled validation guards, adding optimistic locking for concurrent access, fixing frontend status enum inconsistencies, enforcing arithmetic invariants on progress data, adding terminal-state polling guards, preventing infinite polling loops, and ensuring countdown timer accuracy. No new features, endpoints, or UX changes.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode) — botbat-console, botbat-apis; TypeScript 5.9.3 (strict mode) — console-v2
**Primary Dependencies**: NestJS 10.3, Prisma 5.22.0, BullMQ 5.63, React 18.2 (botbat-console), React 19.2 (console-v2), TanStack Query 5.90, TanStack Table 8.21, Zustand 5.0, Axios 1.13, Zod (3.22/4.2)
**Storage**: PostgreSQL via Prisma ORM (botbat-apis) and pg 8.12 (direct pool)
**Testing**: Existing test infrastructure (jest for backend, vitest/jest for frontend)
**Target Platform**: Web — Linux servers (backend), browser (frontend)
**Project Type**: Monorepo (Turborepo) — multi-app with shared database
**Performance Goals**: No new polling intervals; conditional polling disables ~720 unnecessary API calls/hour per completed campaign
**Constraints**: Zero user-visible behavior changes; no new API endpoints; no new dependencies
**Scale/Scope**: 3 apps modified (botbat-apis, botbat-console, console-v2); ~15 files touched; 2 schema-level changes

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution is a template (not yet filled in). No specific gates or principles are defined. Proceeding on the basis of the spec's own constraints:

- **No new features**: PASS — all changes are defensive guards on existing behavior
- **No UX changes**: PASS — no visual or layout modifications
- **No new API endpoints**: PASS — only validation layers on existing endpoints
- **No new states**: PASS — status enum unchanged
- **Preserve existing behavior**: PASS — all fixes are additive guards, not logic changes

**Post-Phase 1 Re-check**: PASS — data model adds only a `version` column and a unique constraint. No new entities, endpoints, or dependencies.

## Project Structure

### Documentation (this feature)

```text
specs/008-campaign-stability-hardening/
├── spec.md                          # Feature specification
├── plan.md                          # This file
├── research.md                      # Phase 0 output — research findings
├── data-model.md                    # Phase 1 output — entity changes
├── quickstart.md                    # Phase 1 output — developer onboarding
├── contracts/
│   └── stability-guards.yaml       # Phase 1 output — behavioral contracts
├── checklists/
│   └── requirements.md             # Spec quality checklist
└── tasks.md                         # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
botbat-apis/
├── prisma/
│   └── schema.prisma                    # Add version field, unique constraint
├── src/modules/campaign/
│   ├── service/
│   │   ├── campaign.service.ts          # Re-enable validation, add status preservation, optimistic locking
│   │   ├── campaign-scheduler.service.ts # Add DRAFT guard on job creation
│   │   ├── campaign-progress.service.ts  # Add arithmetic invariant logging, atomic increments
│   │   └── campaign-stats.service.ts     # Add division-by-zero guards
│   ├── dto/
│   │   └── update-campaign.dto.ts        # Add version field to DTO
│   └── exceptions/
│       └── campaign.exceptions.ts        # Add ConcurrentUpdateException

botbat-console/
├── src/pages/campaigns/
│   ├── [id].tsx                          # Terminal state guards, export polling limit, null guards
│   └── create.tsx                        # File processing polling limit, cleanup on unmount

console-v2/
├── src/
│   ├── hooks/
│   │   ├── api/use-campaigns.ts          # Conditional refetchInterval based on status
│   │   └── use-campaign-mutations.ts     # Fix optimistic update status case, add 409 handler
│   ├── types/
│   │   └── domain/campaign.ts            # Add TERMINAL_STATUSES constant
│   └── stores/
│       └── slices/campaigns.slice.ts     # Add status validation
```

**Structure Decision**: Existing monorepo structure is preserved. Changes are scoped to existing files in 3 apps. No new directories or modules.

## Implementation Approach

### Phase A — Backend Correctness (P1)

**Goal**: Ensure the backend rejects invalid state transitions and protects against concurrent updates.

1. **Re-enable status validation** in `campaign.service.ts`:
   - Uncomment `validateStatusTransition()` in `startCampaign()` and `pauseCampaign()`
   - Verify `resumeCampaign()` and `stopCampaign()` calls remain active

2. **Add status preservation in `update()`**:
   - Change: `status: updateCampaignDto.status ?? currentCampaign.status`
   - Prevents null/undefined from overwriting status

3. **Add optimistic locking**:
   - Add `version` column to campaign table (Prisma migration)
   - Include `version` in update WHERE clause: `WHERE id = $id AND version = $version`
   - Increment version on each successful update
   - Return 409 with `ConcurrentUpdateConflict` on version mismatch

4. **Add DRAFT guard in scheduler service**:
   - Check campaign status before creating BullMQ jobs
   - Skip job creation when `campaign.status === 'DRAFT'`

### Phase B — Backend Data Integrity (P2)

**Goal**: Ensure progress data satisfies arithmetic invariants.

1. **Add invariant logging in progress service**:
   - Log warning if `sent + failed > totalContacts`
   - Log warning if `delivered > sent`
   - Do not reject updates — just log for monitoring

2. **Add division-by-zero guards in stats service**:
   - Wrap all rate calculations: `denominator === 0 ? 0 : (num / denom) * 100`

3. **Add unique constraint on distribution schedule**:
   - Prisma migration: unique constraint on `campaignId`

### Phase C — Frontend State Guards (P1)

**Goal**: Prevent polling on terminal states, fix status enum mismatches, add double-click prevention.

1. **Add `TERMINAL_STATUSES` constant**:
   - Define in `console-v2/src/types/domain/campaign.ts`
   - Use in both botbat-console and console-v2

2. **Conditional polling in `use-campaigns.ts`**:
   - `refetchInterval: TERMINAL_STATUSES.includes(status) ? false : 5000`

3. **Fix optimistic update status values**:
   - Use uppercase enum values matching backend response

4. **Add 409 conflict handler**:
   - In mutation `onError`, detect 409 → invalidate cache → refetch → toast message

5. **Add terminal state check for distribution polling**:
   - Include `STOPPED` alongside `COMPLETED` and `FAILED`

### Phase D — Frontend Safety (P2)

**Goal**: Prevent infinite polling loops, fix countdown timer, add null guards.

1. **Add max attempts to export polling** (30 attempts = 60 seconds):
   - Counter in recursive `setTimeout` loop
   - Show error toast on timeout

2. **Add max attempts to file processing polling** (30 attempts = 60 seconds):
   - Counter on `setInterval` loop
   - Clear interval and show error on timeout
   - Add cleanup on component unmount

3. **Fix countdown timer**:
   - Clamp to `Math.max(0, scheduledAt - Date.now())`
   - Handle null `scheduledAt`: show "Schedule not set"
   - Handle invalid date: show "Schedule not set"

4. **Add null guards on stats rates**:
   - Ensure `openRate`, `deliveryRate`, `clickRate` default to 0 when undefined

### Phase E — Verification (P3)

**Goal**: Confirm all changes pass the regression checklist.

1. Run full regression checklist (19 items from spec.md)
2. Verify no new API endpoints in network tab
3. Verify no new polling intervals
4. Verify no visual/layout changes
5. Compare Overview tab numbers against direct API call

## Complexity Tracking

> No constitution violations to justify. All changes are minimal, additive guards on existing code.

| Change | Complexity | Justification |
|--------|-----------|---------------|
| `version` column addition | Low | Single column, default value, no data migration |
| Unique constraint on distribution | Low | Additive constraint, no existing duplicates expected |
| Conditional polling | Low | TanStack Query natively supports `refetchInterval: false` |
| Optimistic locking | Medium | Requires coordinated backend + frontend changes, but Prisma supports natively |
| Status enum normalization | Low | Constants + comparison normalization, no type system changes |

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Re-enabling validation breaks a flow that depends on the bypass | Low | High | Test each lifecycle method independently before and after |
| Optimistic locking causes false 409s on high-frequency progress updates | Low | Medium | Version field only on campaign table, not progress table |
| Conditional polling causes stale data on terminal campaigns | Low | Low | Terminal campaigns don't change — stale is correct |
| Export/file polling timeout fires too early | Low | Low | 60 seconds is generous; add "Retry" button as fallback |
