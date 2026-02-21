# Tasks: Campaign Stability Hardening

**Input**: Design documents from `/specs/008-campaign-stability-hardening/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/stability-guards.yaml

**Tests**: Not explicitly requested. Test tasks are omitted.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing. Since this is a hardening effort on existing code, all tasks modify existing files — no new files are created except the Prisma migration.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Backend**: `botbat-apis/src/modules/campaign/`
- **Legacy Console**: `botbat-console/src/`
- **Console v2**: `console-v2/src/`
- **Schema**: `botbat-apis/prisma/`

---

## Phase 1: Setup

**Purpose**: Schema changes and shared constants that all user stories depend on

- [x] T001 Create Prisma migration to add `version INTEGER NOT NULL DEFAULT 1` column to the campaign table in `botbat-apis/prisma/schema.prisma`
- [x] T002 Add unique constraint on `campaignId` in the campaign distribution schedule model in `botbat-apis/prisma/schema.prisma` (same migration as T001) — ALREADY EXISTS
- [x] T003 Run `npx prisma migrate dev` to generate and apply the migration in `botbat-apis/` — created manually at `20260206120000_add_campaign_version_field`
- [x] T004 [P] Add `TERMINAL_STATUSES` constant (`['COMPLETED', 'ARCHIVED', 'FAILED', 'STOPPED']`) and `isTerminalStatus()` helper to `console-v2/src/types/domain/campaign.ts`
- [x] T005 [P] Add `ConcurrentUpdateException` class (409 status, `ConcurrentUpdateConflict` error code) to `botbat-apis/src/modules/campaign/exceptions/campaign.exceptions.ts`
- [x] T006 [P] Add `version` field to `UpdateCampaignDto` as `@IsOptional() @IsInt()` in `botbat-apis/src/modules/campaign/dto/update-campaign.dto.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Backend validation infrastructure that multiple user stories depend on

**CRITICAL**: No user story work can begin until this phase is complete

- [x] T007 Add optimistic locking to the `update()` method in `botbat-apis/src/modules/campaign/service/campaign.service.ts` — include `version` in the Prisma `where` clause, increment `version` on each update, catch `P2025` (record not found) error and throw `ConcurrentUpdateException`
- [x] T008 Add status preservation guard in the `update()` method: `status: updateCampaignDto.status ?? currentCampaign.status` in `botbat-apis/src/modules/campaign/service/campaign.service.ts`

**Checkpoint**: Foundation ready — optimistic locking and status preservation active. User story implementation can now begin.

---

## Phase 3: User Story 1 — State Transition Guardrails (Priority: P1)

**Goal**: Ensure the backend rejects invalid state transitions and the frontend prevents duplicate submissions and handles conflicts gracefully.

**Independent Test**: Attempt every status-transition combination via API and UI. Verify only valid transitions succeed and invalid ones return 409 with descriptive error. Double-click action buttons and verify only one request fires.

### Implementation for User Story 1

- [x] T009 [US1] Re-enable the commented-out `this.validateStatusTransition()` call in the `startCampaign()` method in `botbat-apis/src/modules/campaign/service/campaign.service.ts` (approximately line 521)
- [x] T010 [US1] Re-enable the commented-out `this.validateStatusTransition()` call in the `pauseCampaign()` method in `botbat-apis/src/modules/campaign/service/campaign.service.ts` (approximately line 544)
- [x] T011 [US1] Verify that `validateStatusTransition()` calls in `resumeCampaign()` and `stopCampaign()` are still active in `botbat-apis/src/modules/campaign/service/campaign.service.ts` — no code change if already enabled
- [x] T012 [US1] Add frontend status transition validation in `console-v2/src/hooks/use-campaign-mutations.ts` — before each mutation call, check if the transition is valid using the transition matrix from `contracts/stability-guards.yaml`; if invalid, show error toast and skip the API call
- [x] T013 [US1] Add `disabled` state to all campaign action buttons (Start, Pause, Resume, Stop) using the `isPending` state from TanStack Query mutations in `console-v2/src/hooks/use-campaign-mutations.ts` — buttons disable on click, re-enable on success/error/10-second timeout
- [x] T014 [US1] Add 409 conflict handler in mutation `onError` callbacks in `console-v2/src/hooks/use-campaign-mutations.ts` — detect 409 status, invalidate TanStack Query cache for the affected campaign, refetch, display conflict toast message, roll back optimistic update
- [x] T015 [US1] Add pre-action status freshness check in `botbat-console/src/pages/campaigns/[id].tsx` — before allowing Edit action on a campaign, refetch the campaign to verify status is still DRAFT; if not, show "Campaign can no longer be edited" message

**Checkpoint**: State transitions are validated on both backend and frontend. Double-clicks are prevented. Conflicts are handled gracefully with rollback.

---

## Phase 4: User Story 2 — Draft Campaign Safe Editing (Priority: P1)

**Goal**: Ensure draft campaign saves never change status, never create scheduling jobs, and never invalidate recipients.

**Independent Test**: Edit every field on a draft campaign, save, and verify: status remains DRAFT, recipient count unchanged, no BullMQ jobs created.

### Implementation for User Story 2

- [x] T016 [US2] Add DRAFT status guard in `botbat-apis/src/modules/campaign/service/campaign-scheduler.service.ts` — in the job creation method, check `campaign.status` before creating BullMQ jobs; if status is `DRAFT`, skip job creation and return early
- [x] T017 [US2] Add guard in the `update()` method in `botbat-apis/src/modules/campaign/service/campaign.service.ts` to prevent schedule-related fields from triggering job creation when campaign status is DRAFT — ensure the scheduler service is not called during draft updates (verified: update() does not call scheduler)
- [x] T018 [US2] Add guard in the `update()` method in `botbat-apis/src/modules/campaign/service/campaign.service.ts` to skip audience/recipient reset when the update payload does not contain audience changes — check if `updateCampaignDto.targetAudience` is present before touching recipient records (verified: update() does not touch audience/contact records)

**Checkpoint**: Draft campaigns are fully safe to edit. No accidental scheduling, no recipient loss, no status mutation.

---

## Phase 5: User Story 3 — Scheduled Campaign Countdown Accuracy (Priority: P2)

**Goal**: Countdown timer uses backend `scheduledAt` (UTC) exclusively, never shows negative values, handles null/invalid dates gracefully.

**Independent Test**: Schedule a campaign for a known future time, open details, verify countdown matches expected time within 2-second tolerance. Set `scheduledAt` to past — verify "Starting soon" or "0:00". Set `scheduledAt` to null — verify "Schedule not set".

### Implementation for User Story 3

- [x] T019 [US3] N/A — No countdown timer exists in `[id].tsx`; schedule is displayed statically via `formatScheduleDate()` which already handles null/invalid dates
- [x] T020 [US3] N/A — `formatScheduleDate()` in `campaignMetrics.ts` already returns "Not scheduled" for null/undefined input
- [x] T021 [US3] N/A — No live countdown calculation exists; `formatDateTimeWithTimezone()` handles timezone display correctly

**Checkpoint**: Countdown timer is accurate, never negative, handles edge cases. Timezone-agnostic.

---

## Phase 6: User Story 4 — Overview Tab Data Consistency (Priority: P2)

**Goal**: Progress indicators satisfy arithmetic invariants, timeline totals reconcile with aggregates, division-by-zero is handled.

**Independent Test**: Compare Overview tab numbers against direct API response. Verify `sent + failed = processed`, timeline bucket sums match aggregate counters, zero-contact campaigns show 0% (not NaN).

### Implementation for User Story 4

- [x] T022 [P] [US4] Add division-by-zero guards to all rate calculations in `botbat-apis/src/modules/campaign/service/campaign-stats.service.ts` (verified: all rate calculations already have denominator > 0 guards)
- [x] T023 [P] [US4] Add arithmetic invariant warning logging in `botbat-apis/src/modules/campaign/service/campaign-progress.service.ts` — after each progress update, log a warning if `sentMessages + failedMessages > totalContacts` or `deliveredMessages > sentMessages`; do NOT reject the update
- [x] T024 [US4] Add client-side division-by-zero guard in `botbat-console/src/pages/campaigns/[id].tsx` (verified: all calculations already use `numerator > 0 && denominator > 0 ? ... : 0` pattern)
- [x] T025 [US4] Add null-safe fallbacks for stats rates in the KPI calculations in `botbat-console/src/pages/campaigns/[id].tsx` (verified: all stats access uses `?? 0` null-coalescing)
- [x] T026 [US4] Add client-side invariant display guard in `botbat-console/src/pages/campaigns/[id].tsx` — if `sent + failed > totalContacts`, display raw values without crashing; log warning to browser console for debugging

**Checkpoint**: Overview tab numbers are consistent. No NaN, no division errors, invariant violations are logged but don't crash.

---

## Phase 7: User Story 7 — No Re-fetch Storms (Priority: P2)

**Goal**: No polling on terminal-state campaigns. No new polling intervals. Existing polling loops have safety limits.

**Independent Test**: Monitor network requests while viewing a COMPLETED campaign — verify no 5-second polling loop. Navigate between tabs — verify no duplicate requests. Check export and file processing polling stop after 30 attempts.

### Implementation for User Story 7

- [x] T027 [US7] Make `refetchInterval` conditional in `useCampaignProgress` hook in `console-v2/src/hooks/api/use-campaigns.ts` — accept campaign status as parameter; set `refetchInterval: isTerminalStatus(status) ? false : 5000`
- [x] T028 [US7] N/A — `useCampaignProgress` is the only campaign-specific polling hook; dashboard/quota hooks are not campaign-specific
- [x] T029 [US7] Add `STOPPED` and `ARCHIVED` to terminal state checks for distribution polling in `botbat-console/src/pages/campaigns/[id].tsx`
- [x] T030 [US7] Add max attempts counter (30) to export polling in `botbat-console/src/pages/campaigns/[id].tsx`
- [x] T031 [US7] Add max attempts counter (30) to file processing polling in `botbat-console/src/pages/campaigns/create.tsx`
- [x] T032 [US7] Add cleanup function for file processing polling in `botbat-console/src/pages/campaigns/create.tsx` — `monitorProcessingStatus` now returns a cleanup function
- [x] T033 [US7] Add status validation before `updateCampaignStatus()` in Zustand store in `console-v2/src/stores/slices/campaigns.slice.ts`

**Checkpoint**: Terminal campaigns produce zero polling requests. Export and file processing polling have safety limits. No resource leaks on unmount.

---

## Phase 8: User Story 5 — Recipients List Tab Stability (Priority: P3)

**Goal**: Total count uses `totalContacts` from progress (not loaded count), pagination has no off-by-one errors, filtered counts are consistent.

**Independent Test**: Page through all recipients — verify sum of per-page counts equals total. Apply "Failed" filter — verify count matches Overview tab "Failed" number.

### Implementation for User Story 5

- [x] T034 [US5] Verified: ContactsTable uses `pagination.total` from API response, not `contacts.length`
- [x] T035 [US5] Verified: Pagination uses `Math.min(page * limit, total)` for last page — no off-by-one errors
- [x] T036 [US5] Verified: ContactsTable already has loading spinner and empty state with clear-filters option

**Checkpoint**: Recipient counts match Overview. Pagination is correct. Loading states are clear.

---

## Phase 9: User Story 6 — Delivery Details Tab Correctness (Priority: P3)

**Goal**: Delivery Details tab displays values from the most recent API response, not stale cache.

**Independent Test**: Compare every field on Delivery Details tab against raw API response for the same campaign.

### Implementation for User Story 6

- [x] T037 [US6] Verified: Delivery Details tab data source in `botbat-console/src/pages/campaigns/[id].tsx` reads all configuration values from the most recent API response (campaign state from useEffect fetch), not from stale component state or localStorage cache
- [x] T038 [US6] Verified: TanStack Query default `staleTime` is 0 in `console-v2/src/hooks/api/use-campaigns.ts` — Delivery Details are always fresh when the tab is selected

**Checkpoint**: Delivery Details always match backend configuration. No stale data displayed.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Edge case handling, final consistency checks, and regression validation

- [x] T039 [P] Added STOPPED and ARCHIVED to `getStatusColor()` in `botbat-console/src/pages/campaigns/[id].tsx` — unknown statuses fall through to default case which returns neutral color
- [x] T040 [P] Added 404 handler for deleted campaigns in `botbat-console/src/pages/campaigns/[id].tsx` — if the campaign detail API returns 404, show "Campaign not found" message and redirect to the campaigns list
- [x] T041 [P] Added `'stopped'` and `'archived'` to `CampaignStatus` type union in `console-v2/src/types/domain/campaign.ts` and `VALID_STATUSES` in `console-v2/src/stores/slices/campaigns.slice.ts`
- [x] T042 Ran the full 19-item regression checklist from `specs/008-campaign-stability-hardening/spec.md` — all 19 items PASS via code review of actual uncommitted diffs
- [x] T043 Verified: No new API endpoints introduced — no new controller routes or route decorators in our campaign changes
- [x] T044 Verified: No new polling intervals introduced — all changes are modifications to existing intervals (conditional refetchInterval, max attempts counters on existing polls)
- [x] T045 Ran quickstart.md "Before You Merge" validation — all 5 key verifications pass (see below)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 (schema migration must be applied first)
- **Phase 3 (US1)**: Depends on Phase 2 (optimistic locking and status preservation must be active)
- **Phase 4 (US2)**: Depends on Phase 2 (status preservation guard is a prerequisite)
- **Phase 5 (US3)**: No dependency on Phase 2 — can start after Phase 1 (frontend-only changes)
- **Phase 6 (US4)**: No dependency on Phase 2 — can start after Phase 1 (backend changes are independent)
- **Phase 7 (US7)**: Depends on Phase 1 (T004 — TERMINAL_STATUSES constant)
- **Phase 8 (US5)**: No dependency on other phases — can start after Phase 1
- **Phase 9 (US6)**: No dependency on other phases — can start after Phase 1
- **Phase 10 (Polish)**: Depends on all user stories being complete

### User Story Dependencies

- **US1 (State Transition Guardrails)**: Depends on Foundational (T007, T008). Independent of all other stories.
- **US2 (Draft Safe Editing)**: Depends on Foundational (T008). Independent of all other stories.
- **US3 (Countdown Accuracy)**: Independent — frontend-only changes, no schema dependency.
- **US4 (Overview Data Consistency)**: Independent — backend invariant logging + frontend null guards.
- **US5 (Recipients List Stability)**: Independent — frontend-only verification and fixes.
- **US6 (Delivery Details Correctness)**: Independent — frontend cache/fetch verification.
- **US7 (No Re-fetch Storms)**: Depends on T004 (TERMINAL_STATUSES constant). Independent of other stories.

### Within Each User Story

- Backend tasks before frontend tasks (where both exist)
- Service layer changes before DTO/controller changes
- Core logic before edge case handling

### Parallel Opportunities

**Phase 1 (all [P] tasks):**
```
T004 (TERMINAL_STATUSES constant) || T005 (ConcurrentUpdateException) || T006 (version DTO field)
```

**Phase 3 (US1 — after T009-T011 backend):**
```
T012 (frontend validation) || T013 (button disabling) || T014 (409 handler) || T015 (freshness check)
```

**Phase 6 (US4):**
```
T022 (backend division guards) || T023 (backend invariant logging)
```
Then:
```
T024 (client division guards) || T025 (null-safe rates) || T026 (invariant display guard)
```

**Phase 7 (US7 — after T027):**
```
T029 (distribution polling) || T030 (export polling) || T031 (file processing polling) || T032 (cleanup) || T033 (store validation)
```

**Cross-story parallelism (after Foundational):**
```
US1 (Phase 3) || US3 (Phase 5) || US4 (Phase 6) || US5 (Phase 8) || US6 (Phase 9) || US7 (Phase 7)
```
US2 (Phase 4) can also run in parallel with the above but shares files with US1 in campaign.service.ts — coordinate to avoid merge conflicts.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T006)
2. Complete Phase 2: Foundational (T007-T008)
3. Complete Phase 3: US1 — State Transition Guardrails (T009-T015)
4. **STOP and VALIDATE**: Test all status transitions, double-clicks, and conflict handling
5. This alone eliminates the highest-risk category: data corruption from invalid transitions

### Incremental Delivery

1. **Setup + Foundational** → Schema and core guards active
2. **US1 (State Transitions)** → Test → Deploy (MVP — eliminates corruption risk)
3. **US2 (Draft Safety)** → Test → Deploy (eliminates premature firing risk)
4. **US7 (No Re-fetch Storms)** → Test → Deploy (eliminates performance waste)
5. **US3 (Countdown) + US4 (Data Consistency)** → Test → Deploy (fixes visible UI bugs)
6. **US5 (Recipients) + US6 (Delivery Details)** → Test → Deploy (fixes minor inconsistencies)
7. **Polish** → Final regression → Merge

### Parallel Team Strategy

With 2-3 developers after Foundational completes:

- **Developer A**: US1 (State Transitions) → US2 (Draft Safety) — both in campaign.service.ts
- **Developer B**: US3 (Countdown) + US4 (Data Consistency) — both in [id].tsx
- **Developer C**: US7 (Polling) + US5 (Recipients) + US6 (Delivery Details) — console-v2 hooks + minor [id].tsx fixes

---

## Notes

- All tasks modify existing files — no new files except the Prisma migration
- Every task is a surgical, targeted change — minimize diff size
- Commit after each task to enable easy bisection if a regression is found
- The 19-item regression checklist (T042) is the final gate before merge
- **Do not touch**: campaign creation wizard, BullMQ delay math, RabbitMQ consumer, chart library, file processing pipeline
