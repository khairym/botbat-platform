# Feature Specification: Campaign Stability Hardening

**Feature Branch**: `008-campaign-stability-hardening`  
**Created**: 2026-02-06  
**Status**: Draft  
**Input**: Correctness fixes, defensive checks, data consistency guardrails, and regression prevention for the already-implemented campaign lifecycle system.

## Assumptions

- The campaign system is **in production** and serving live traffic across `botbat-console`, `console-v2`, and `botbat-apis`.
- All existing user-facing behavior (creation flow, status transitions, tab navigation, visual layout) is considered **correct and stable** unless a specific data-integrity or correctness bug is identified.
- Campaign statuses are: `DRAFT`, `ACTIVE`, `PAUSED`, `COMPLETED`, `ARCHIVED`, `FAILED`, `STOPPED` (backend) and `draft`, `scheduled`, `running`, `paused`, `completed`, `cancelled`, `failed` (frontend).
- Campaign Details page has three tabs: **Overview**, **Delivery Details**, **Recipients List**.
- Campaign creation supports three modes: **Draft** (save for later), **Fire Now** (immediate), **Scheduled** (future time).
- The backend uses BullMQ for scheduling and RabbitMQ for execution. The frontend polls campaign progress every 5 seconds and stats every 30 seconds.
- No new API endpoints, states, tabs, or UX paradigms will be introduced.
- Timezone handling uses IANA format and `scheduledAt` is stored in UTC on the backend.

## Known Stable Behaviors (Do Not Touch)

These behaviors are confirmed correct and must be preserved exactly:

1. **Campaign creation wizard** — multi-step flow (metadata → workflow → audience → channels → schedule → review) must remain unchanged.
2. **Status transition matrix** — `DRAFT→ACTIVE`, `ACTIVE→PAUSED`, `PAUSED→ACTIVE`, `ACTIVE→COMPLETED`, `COMPLETED→ARCHIVED`, `FAILED→DRAFT`, `STOPPED→DRAFT` transitions must remain as implemented.
3. **Tab navigation** — Overview, Delivery Details, Recipients List tabs with their current layout and ordering.
4. **Visual chart types** — existing chart library, chart types (bar/circle for progress, line for timeline), and layout positions.
5. **Polling intervals** — progress polling at 5s, stats polling at 30s; SSE for real-time updates.
6. **Export functionality** — current export modal and data export flow.
7. **File upload and column mapping** — audience file processing pipeline.
8. **Optimistic updates** — mutation hooks with optimistic UI patterns in console-v2.

## User Scenarios & Testing

### User Story 1 — State Transition Guardrails (Priority: P1)

An operator triggers a campaign action (start, pause, resume, stop) while the campaign is in a state that does not permit that action — either due to a race condition, a stale UI, or a double-click. The system must reject the invalid transition gracefully and keep the campaign in its current state without data corruption.

**Why this priority**: Invalid state transitions can cause data corruption, orphaned jobs, or stuck campaigns in production. This is the highest-risk area.

**Independent Test**: Can be fully tested by attempting every status-transition combination and verifying that only valid transitions succeed while invalid ones produce a clear, non-destructive error.

**Acceptance Scenarios**:

1. **Given** a campaign in `COMPLETED` status, **When** the operator clicks "Start", **Then** the system rejects the action with a clear message and the campaign remains `COMPLETED`.
2. **Given** a campaign in `ACTIVE` status and the operator clicks "Start" twice in rapid succession, **Then** the second click is ignored (idempotent) and no duplicate jobs are queued.
3. **Given** the campaign list shows a campaign as `DRAFT` but the backend has already transitioned it to `ACTIVE`, **When** the operator clicks "Edit", **Then** the system fetches fresh status, detects the mismatch, and informs the operator the campaign can no longer be edited.

---

### User Story 2 — Draft Campaign Safe Editing (Priority: P1)

An operator edits a draft campaign — changing name, audience, schedule, or channel mappings. The save action must persist changes without accidentally triggering scheduling, resetting recipient counts, or changing the campaign status from `DRAFT`.

**Why this priority**: Accidental status changes during draft editing can cause campaigns to fire prematurely, which is irreversible.

**Independent Test**: Can be fully tested by editing every editable field on a draft campaign, saving, and verifying the campaign remains `DRAFT` with all changes persisted and recipients intact.

**Acceptance Scenarios**:

1. **Given** a draft campaign with 500 recipients already mapped, **When** the operator changes the campaign name and saves, **Then** the campaign remains `DRAFT`, the name is updated, and the recipient count stays at 500.
2. **Given** a draft campaign with a schedule set to a future date, **When** the operator updates the message template and saves, **Then** no BullMQ scheduling job is created and the status remains `DRAFT`.
3. **Given** a draft campaign, **When** the operator clicks "Save" and then immediately refreshes the browser, **Then** all saved fields are persisted and displayed correctly.

---

### User Story 3 — Scheduled Campaign Countdown Accuracy (Priority: P2)

An operator views the details of a scheduled campaign and sees a countdown timer. The timer must reflect the exact `scheduledAt` timestamp from the backend, handle timezone differences correctly, and never display negative values.

**Why this priority**: An inaccurate countdown erodes operator trust and may lead to incorrect manual interventions (e.g., canceling a campaign they believe already fired).

**Independent Test**: Can be fully tested by scheduling a campaign for a known future time, navigating to the details page, and verifying the countdown matches the expected remaining time within a 2-second tolerance.

**Acceptance Scenarios**:

1. **Given** a campaign scheduled for 2026-02-07T15:00:00Z and the current time is 2026-02-07T14:00:00Z, **When** the operator opens the campaign details, **Then** the countdown displays approximately "1 hour remaining" (within 2-second drift tolerance).
2. **Given** a scheduled campaign whose `scheduledAt` has already passed but the backend has not yet transitioned it to `ACTIVE`, **When** the operator views the campaign, **Then** the countdown displays "Starting soon" or "0:00" rather than a negative value.
3. **Given** a campaign scheduled in the `America/New_York` timezone, **When** an operator in `Europe/London` views it, **Then** the countdown reflects the correct absolute remaining time regardless of the viewer's local timezone.

---

### User Story 4 — Overview Tab Data Consistency (Priority: P2)

An operator views the Overview tab of an active or completed campaign. The progress indicators, engagement timeline, and funnel numbers must be internally consistent — totals must reconcile, timeline buckets must align with backend timestamps, and no stale data is displayed.

**Why this priority**: Inconsistent metrics undermine operator confidence and can lead to wrong decisions about campaign effectiveness.

**Independent Test**: Can be fully tested by comparing displayed metrics against direct backend API responses and verifying that sent + failed = total, delivery funnel numbers are monotonically consistent, and timeline totals match aggregate counters.

**Acceptance Scenarios**:

1. **Given** a campaign with 1000 total contacts where 800 are sent and 200 are failed, **When** the operator views the Overview tab, **Then** the progress bar shows 100% processed (800 sent + 200 failed = 1000 total).
2. **Given** a campaign with engagement timeline data, **When** the operator views the timeline chart, **Then** the sum of all timeline bucket values equals the total shown in the corresponding aggregate counter.
3. **Given** a campaign that has just completed, **When** the operator navigates to the Overview tab, **Then** the data reflects the final state without requiring a manual refresh.

---

### User Story 5 — Recipients List Tab Stability (Priority: P3)

An operator views the Recipients List tab and pages through recipients. The total count, pagination, and individual recipient statuses must be accurate and consistent with the Overview tab's aggregate numbers.

**Why this priority**: Off-by-one counts and loading inconsistencies are low-severity but high-annoyance issues that accumulate trust debt.

**Independent Test**: Can be fully tested by navigating through all pages of a recipients list and verifying the sum of per-page counts equals the total, and that status filters produce correct subsets.

**Acceptance Scenarios**:

1. **Given** a campaign with 150 recipients and a page size of 20, **When** the operator pages to the last page, **Then** it shows 10 recipients and the total count header still reads 150.
2. **Given** a campaign where recipients are still being resolved (async loading), **When** the operator views the list, **Then** a loading indicator is shown for unresolved recipients and the total count reflects the expected final count, not the currently-resolved count.
3. **Given** the operator applies a "Failed" status filter, **When** the filtered list loads, **Then** the filtered count matches the "Failed" number shown on the Overview tab.

---

### User Story 6 — Delivery Details Tab Correctness (Priority: P3)

An operator views the Delivery Details tab. All displayed configuration values (channel settings, schedule, audience source, mappings) must match the stored backend configuration exactly, with no stale cached values.

**Why this priority**: Stale delivery details can mislead operators about what was actually sent.

**Independent Test**: Can be fully tested by comparing every displayed field on the Delivery Details tab against the raw API response for the same campaign.

**Acceptance Scenarios**:

1. **Given** a campaign configured with WhatsApp channel and a specific template, **When** the operator views Delivery Details, **Then** the displayed channel, template name, and template data match the backend configuration.
2. **Given** a campaign whose schedule was updated from "immediate" to a specific date before firing, **When** the operator views Delivery Details after execution, **Then** the displayed schedule reflects the final configuration that was actually used.

---

### User Story 7 — Performance: No Re-fetch Storms (Priority: P2)

When an operator navigates between campaign list and campaign details, or between tabs within campaign details, the system must not trigger unnecessary API calls. Conditional fetching based on campaign status must prevent redundant polling on terminal-state campaigns.

**Why this priority**: Re-fetch storms degrade performance for all users and can cause backend rate-limiting issues.

**Independent Test**: Can be fully tested by monitoring network requests while navigating between campaigns and tabs, and verifying no duplicate or unnecessary calls are made.

**Acceptance Scenarios**:

1. **Given** a campaign in `COMPLETED` status, **When** the operator views its details, **Then** the system does not start a 5-second polling loop for progress updates.
2. **Given** an `ACTIVE` campaign details page is already open, **When** the operator switches between tabs, **Then** no duplicate API calls are triggered for data already loaded.
3. **Given** the operator navigates away from a campaign details page and returns, **When** the cached data is less than 30 seconds old, **Then** the system uses the cache rather than making a fresh API call.

### Edge Cases

- What happens when the backend returns a campaign status that the frontend does not recognize? The UI must display the raw status string rather than crashing or showing a blank state.
- What happens when `scheduledAt` is `null` on a campaign marked as `scheduled`? The UI must show a "Schedule not set" message rather than rendering `NaN` or crashing the timer.
- What happens when the campaign progress API returns `totalContacts: 0`? Progress bars must show 0% rather than dividing by zero.
- What happens when a campaign is deleted while another operator is viewing its details? The UI must handle the 404 gracefully with a "Campaign not found" message and redirect.
- What happens when the operator's network drops during a status transition? The optimistic UI update must be rolled back and the campaign must revert to its pre-transition state.

## Requirements

### Functional Requirements

- **FR-001**: System MUST reject invalid campaign status transitions on both frontend and backend, returning a descriptive error message without altering campaign state.
- **FR-002**: System MUST prevent duplicate action submissions via button disabling after first click, re-enabling only after the server responds or a timeout occurs.
- **FR-003**: Draft campaign save/update operations MUST NOT alter the campaign status from `DRAFT` under any circumstances.
- **FR-004**: Draft campaign save/update operations MUST NOT create BullMQ scheduling jobs.
- **FR-005**: Draft campaign save/update operations MUST NOT reset or invalidate the existing recipient list.
- **FR-006**: Scheduled campaign countdown timer MUST derive its value exclusively from the backend `scheduledAt` field, not from any client-side calculation or inference.
- **FR-007**: Countdown timer MUST never display negative values; when `scheduledAt` is in the past, the timer MUST show a non-negative fallback (e.g., "Starting soon" or "0:00").
- **FR-008**: Countdown timer MUST handle timezone differences correctly — the displayed remaining time must be identical regardless of the viewer's local timezone.
- **FR-009**: Campaign status MUST be the single source of truth; the UI MUST NOT infer status from timestamp fields (`scheduledAt`, `firedAt`, `completedAt`).
- **FR-010**: Overview tab progress indicators MUST satisfy the invariant: `sent + failed ≤ totalContacts` and `processed = sent + failed`.
- **FR-011**: Overview tab engagement timeline bucket totals MUST reconcile with the corresponding aggregate counters (delivery funnel numbers).
- **FR-012**: Delivery Details tab MUST display values fetched from the backend; it MUST NOT display stale or incorrectly cached configuration data.
- **FR-013**: Recipients List tab total count MUST reflect the expected total, not the count of currently-loaded/resolved recipients.
- **FR-014**: Recipients List pagination MUST not produce off-by-one errors — the sum of all page sizes must equal the total count.
- **FR-015**: System MUST NOT start polling loops (progress or stats) for campaigns in terminal states (`COMPLETED`, `ARCHIVED`, `FAILED`, `STOPPED`).
- **FR-016**: System MUST NOT introduce new API endpoints, background refresh loops, or polling intervals beyond what currently exists.
- **FR-017**: When the frontend receives a status transition conflict (409 or equivalent), it MUST refresh the campaign data to get the current state and roll back any optimistic UI updates.
- **FR-018**: The system MUST handle `totalContacts: 0` in progress calculations without division-by-zero errors, displaying 0% progress.

### Key Entities

- **Campaign**: Core entity with status, schedule, audience, channel configuration, and progress tracking. Status is the authoritative field for lifecycle state.
- **Campaign Progress**: Tracks `totalContacts`, `sent`, `delivered`, `failed`, `replied`, `conversions` with `updatedAt` timestamp. Must satisfy arithmetic invariants.
- **Campaign Schedule**: Contains `type` (immediate/scheduled/recurring), `startAt`, `timezone`. The `scheduledAt` field is the single source for countdown calculations.
- **Campaign Contact (Recipient)**: Individual recipient with delivery status. Aggregate counts must reconcile with progress totals.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Zero campaigns enter an invalid status due to race conditions or double-clicks over a 30-day observation period.
- **SC-002**: 100% of draft campaign edits preserve `DRAFT` status — no accidental state transitions detected in audit logs.
- **SC-003**: Scheduled campaign countdown timers are accurate within a 2-second tolerance when compared to the actual `scheduledAt` time.
- **SC-004**: Overview tab metrics reconcile exactly: `sent + failed = processed` and timeline totals = aggregate counters, with zero discrepancies reported.
- **SC-005**: Recipients List total count matches Overview tab total count on every page load.
- **SC-006**: No polling requests are made to progress or stats endpoints for campaigns in terminal states.
- **SC-007**: No new API endpoints or background processes are introduced by this work.
- **SC-008**: All existing campaign creation, editing, and execution flows pass a regression checklist without behavior changes.

## High-Risk Areas (Do Not Change)

These areas are sensitive and must not be modified unless a specific, documented data-integrity bug demands it:

1. **Campaign creation wizard step sequence and validation logic** — any change risks breaking the multi-step form state.
2. **BullMQ job creation and delay calculation** — changing scheduling math can cause campaigns to fire at wrong times.
3. **RabbitMQ execution consumer** — message processing pipeline is critical path.
4. **Status transition matrix in `campaign.service.ts`** — the allowed transitions are battle-tested; adding or removing transitions is a breaking change.
5. **Optimistic update rollback logic in `use-campaign-mutations.ts`** — incorrect rollback can leave the UI in an inconsistent state.
6. **Chart library and chart type selections** — visual changes risk regression in all dashboard views.
7. **File processing and column mapping pipeline** — audience ingestion is complex and fragile.

## Data Consistency Rules

1. **Status is authoritative**: The `status` field on a campaign is the only field that determines what UI state to show. Never infer status from `scheduledAt`, `firedAt`, or `completedAt`.
2. **Progress arithmetic**: `sent + failed ≤ totalContacts` at all times. If the backend violates this, the UI must display the raw numbers without crashing.
3. **Timeline reconciliation**: The sum of all timeline bucket values for a given metric must equal the corresponding aggregate counter.
4. **Recipient count consistency**: The total recipient count shown in the list header must match `totalContacts` from the progress endpoint.
5. **Timestamp integrity**: `scheduledAt`, `firedAt`, and `completedAt` must never be ambiguous — `null` means "not applicable" and must be handled explicitly in the UI (never rendered as `NaN`, `Invalid Date`, or blank).
6. **Cache freshness**: Delivery Details and Overview data must come from the most recent API response. If stale cache is used, it must be within the defined polling interval.

## Regression Checklist

Before merging any changes from this work, engineers must verify:

- [ ] Campaign creation flow (all steps) completes successfully and produces a `DRAFT` campaign
- [ ] Draft campaign edit saves all fields without changing status
- [ ] Draft campaign edit does not reset recipient count
- [ ] "Fire Now" creates and starts a campaign immediately (status transitions to `ACTIVE`)
- [ ] Scheduled campaign countdown displays correct remaining time (within 2s tolerance)
- [ ] Scheduled campaign countdown never shows negative values
- [ ] Overview tab progress bar matches `sent + failed / totalContacts`
- [ ] Overview tab timeline totals match aggregate counters
- [ ] Delivery Details tab values match backend API response
- [ ] Recipients List total count matches Overview tab totals
- [ ] Recipients List pagination works correctly (no off-by-one)
- [ ] No new API endpoints introduced
- [ ] No new polling intervals or background refresh loops introduced
- [ ] No UX layout shifts or visual changes
- [ ] Terminal-state campaigns (`COMPLETED`, `ARCHIVED`, `FAILED`, `STOPPED`) do not trigger polling
- [ ] Double-clicking action buttons does not queue duplicate operations
- [ ] Status transition errors display user-friendly messages without corrupting state
- [ ] Browser refresh on any campaign page loads correct data
- [ ] Network error during status transition rolls back optimistic update
