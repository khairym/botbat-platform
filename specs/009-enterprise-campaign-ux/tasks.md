# Tasks: Enterprise Campaign UX

**Input**: Design documents from `/specs/009-enterprise-campaign-ux/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/component-contracts.yaml

**Tests**: Not explicitly requested. Test tasks are omitted.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing. This is a **frontend-only** feature — no backend changes, no migrations, no new API endpoints. All changes are within the `botbat-console` submodule.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Console**: `botbat-console/src/`
- **Components**: `botbat-console/src/components/campaigns/`
- **Pages**: `botbat-console/src/pages/campaigns/`

---

## Phase 1: Setup

**Purpose**: Add translation keys and shared utilities needed by multiple user stories

- [x] T001 Add translation keys for all new UI text (launch mode labels, countdown messages, delivery details labels, tab names) in `botbat-console/src/locales/en/common.json` and `botbat-console/src/locales/ar/common.json`

---

## Phase 2: Foundational — New Reusable Components

**Purpose**: Create the new reusable components that multiple user stories depend on. These are independent files with no cross-dependencies, so all can be built in parallel.

- [x] T002 [P] Create `CircularProgress` component in `botbat-console/src/components/campaigns/CircularProgress.tsx` — ApexCharts `radialBar` wrapper with props: `value` (0-100), `label` (string), `size` ('sm'|'md'|'lg' → 120/160/200px), `color` (auto or explicit), `locale` (for RTL). Auto color: green (#10B981) >=70%, amber (#F59E0B) 30-69%, red (#EF4444) <30%. Use `plotOptions.radialBar.hollow.size='65%'` for center text. Handle 0% gracefully (gray ring). Cap visual ring at 100% but show actual value as text.
- [x] T003 [P] Create `CountdownTimer` component in `botbat-console/src/components/campaigns/CountdownTimer.tsx` — Circular countdown using ApexCharts `radialBar` for elapsed time percentage. Props: `scheduledAt` (ISO UTC), `timezone` (IANA), `size`, `locale`. Use `setInterval(1000)` in `useEffect` with cleanup. Center text shows `HH:MM:SS`. Below ring: "Scheduled to fire at {time} ({timezone})". When remaining <= 0: show "Starting soon..." with pulse animation. Compute: `remainingMs = Math.max(0, new Date(scheduledAt).getTime() - Date.now())`.
- [x] T004 [P] Create `ScheduleDialog` component in `botbat-console/src/components/campaigns/ScheduleDialog.tsx` — Modal dialog with date picker, time picker, timezone selector, and confirm/cancel buttons. Props: `campaignId`, `onScheduled` callback, `onClose`. Use existing `Dialog` component from `components/ui/`. Validate that selected date/time is in the future. Include RTL support.
- [x] T005 [P] Create `DeliveryDetailsTab` component in `botbat-console/src/components/campaigns/DeliveryDetailsTab.tsx` — Presentational component showing campaign configuration. Props: `campaign` (CampaignDetails), `distribution` (DistributionScheduleDto | null). Sections: (1) Channel Configuration with icon + name + type badge, (2) Template Details with name + type + "View Template" link, (3) Schedule with type badge (Immediate/Scheduled) + date/time + timezone, (4) Audience with source badge (CDP/File) + segment/file name + contact count, (5) Variable Mappings table per channel (workflow variable → contact field), (6) Distribution Schedule table with daily allocations if `distribution?.hasDistribution`. Show "Not configured" for missing sections. Include RTL support.

**Checkpoint**: All 4 reusable components are ready. Page modifications can now begin.

---

## Phase 3: User Story 1 — Campaign Launch Mode Selection (Priority: P1)

**Goal**: Replace the schedule step (step 4) of campaign creation with three clear launch mode options: Save as Draft, Fire Now, Schedule Campaign.

**Independent Test**: Create three campaigns — one as Draft, one as Fire Now, one as Scheduled — and verify each produces the correct status and behavior.

### Implementation for User Story 1

- [x] T006 [US1] Add `launchMode` state variable (`'draft' | 'fire_now' | 'scheduled'`, default `'draft'`) to the campaign creation form state in `botbat-console/src/pages/campaigns/create.tsx`, replacing or augmenting the existing `publishImmediately` boolean
- [x] T007 [US1] Replace the step 4 (`case 4:`) content in `renderStepContent()` in `botbat-console/src/pages/campaigns/create.tsx` with a LaunchModeSelector — three radio cards with icons (FileEdit for Draft, Zap for Fire Now, Calendar for Schedule). When "Schedule Campaign" is selected, show date/time/timezone fields (required). When "Save as Draft" is selected, show date/time fields as optional. When "Fire Now" is selected, hide date/time fields entirely.
- [x] T008 [US1] Update the `validateStep(4)` function in `botbat-console/src/pages/campaigns/create.tsx` — when `launchMode === 'scheduled'`, require date and time fields. When `launchMode === 'draft'` or `'fire_now'`, date/time are not required.
- [x] T009 [US1] Add a confirmation dialog for "Fire Now" mode in `botbat-console/src/pages/campaigns/create.tsx` — when `launchMode === 'fire_now'` and the user clicks submit, show a `ConfirmationModal` warning that the campaign will start sending immediately. Only proceed with creation on confirmation.
- [x] T010 [US1] Update the `handleSubmit` function in `botbat-console/src/pages/campaigns/create.tsx` — map `launchMode` to API payload: `draft` → `status: "DRAFT"` (no schedule job), `fire_now` → `status: "ACTIVE"` (immediate start), `scheduled` → `status: "DRAFT"` + schedule payload with startDate/timezone. Replace all references to `publishImmediately` with `launchMode` checks.
- [x] T011 [US1] Update the submit button label in `botbat-console/src/pages/campaigns/create.tsx` — show "Save Draft" when `launchMode === 'draft'`, "Launch Campaign" when `launchMode === 'fire_now'`, "Schedule Campaign" when `launchMode === 'scheduled'`.

**Checkpoint**: Campaign creation now offers three distinct launch modes. Each mode produces the correct campaign status and schedule behavior.

---

## Phase 4: User Story 2 — Draft Campaign Editing & Launching (Priority: P1)

**Goal**: Add "Fire Now" and "Schedule" action buttons on the DRAFT campaign details page so operators can launch without re-entering the creation wizard.

**Independent Test**: Create a draft campaign, navigate to its details page, fire it or schedule it using the new action buttons.

### Implementation for User Story 2

- [x] T012 [US2] Add "Fire Now" and "Schedule" action buttons to the DRAFT campaign action area in `botbat-console/src/pages/campaigns/[id].tsx` — show these buttons only when `campaign.status === 'DRAFT'`. "Fire Now" uses a Zap icon, "Schedule" uses a Calendar icon. Place them prominently in the header action area alongside the existing "Edit" button.
- [x] T013 [US2] Add "Fire Now" handler in `botbat-console/src/pages/campaigns/[id].tsx` — when clicked, show a `ConfirmationModal` asking "Are you sure you want to launch this campaign immediately?". On confirm, call `CampaignsService.startCampaign(id, { updatedBy })`. On success, update local campaign state to ACTIVE and enable SSE for live progress. Show success toast.
- [x] T014 [US2] Add "Schedule" handler in `botbat-console/src/pages/campaigns/[id].tsx` — when clicked, open the `ScheduleDialog` component. On schedule confirmation, call `CampaignsService.updateCampaign(id, { schedule: { startDate, timezone } })` then `CampaignsService.startCampaign(id, { startDate, timezone, updatedBy })`. On success, reload campaign data to show the countdown timer.

**Checkpoint**: DRAFT campaigns can be launched or scheduled directly from the details page without re-entering the creation wizard.

---

## Phase 5: User Story 3 — Scheduled Campaign Countdown Timer (Priority: P1)

**Goal**: Display a circular countdown timer on the details page when a campaign is scheduled for a future time.

**Independent Test**: Schedule a campaign for a known future time, open details page, verify the countdown matches expected remaining time within 2-second tolerance.

### Implementation for User Story 3

- [x] T015 [US3] Integrate the `CountdownTimer` component into the campaign header area of `botbat-console/src/pages/campaigns/[id].tsx` — show it when `campaign.status === 'DRAFT' && campaign.schedule?.startDate` and the scheduled time is in the future. Pass `scheduledAt={campaign.schedule.startDate}` and `timezone={campaign.schedule.timezone}`. Position it prominently below the campaign name/status area.
- [x] T016 [US3] Add auto-refresh behavior when countdown expires in `botbat-console/src/pages/campaigns/[id].tsx` — when the countdown reaches zero (campaign should transition to ACTIVE soon), the page should listen for SSE status change events. When status changes from DRAFT to ACTIVE, update local state, hide the countdown timer, and show live progress. If SSE is not connected, poll every 5 seconds until status changes.

**Checkpoint**: Scheduled campaigns display a live circular countdown timer that automatically transitions when the campaign fires.

---

## Phase 6: User Story 4 — Enhanced Overview Tab with Circular Progress (Priority: P2)

**Goal**: Replace rate-based KPI text displays with circular progress indicators for delivery rate, open rate, click rate, and overall progress.

**Independent Test**: View an active or completed campaign Overview tab and verify circular progress indicators match raw API values.

### Implementation for User Story 4

- [x] T017 [US4] Add a row of 4 `CircularProgress` components to the top of the Overview tab in `botbat-console/src/pages/campaigns/[id].tsx` — (1) Overall Progress: `value = (sent + failed) / totalContacts * 100`, label "Progress", color blue (#3B82F6); (2) Delivery Rate: `value = deliveryRate`, label "Delivery Rate", auto color; (3) Open Rate: `value = openRate`, label "Open Rate", auto color; (4) Click Rate: `value = clickRate`, label "Click Rate", auto color. Use a responsive grid: 4 columns on desktop, 2 on mobile.
- [x] T018 [US4] Restructure the Overview tab layout in `botbat-console/src/pages/campaigns/[id].tsx` — place circular progress row at the top, followed by the delivery funnel chart, engagement timeline chart, then remaining KPI cards (conversions, unsubscribes, bounces, replies, etc.) as a secondary metrics section. Remove the campaign configuration info (workflow/channel/template references) from Overview — that content now belongs in the Delivery Details tab.

**Checkpoint**: The Overview tab shows enterprise-grade circular progress indicators with accurate, color-coded metrics.

---

## Phase 7: User Story 5 — Engagement Timeline Chart Fix (Priority: P2)

**Goal**: Fix the engagement timeline chart to properly reflect `stats.timeline` data from the backend.

**Independent Test**: Compare chart data points against the raw `stats.timeline` API response and verify each point maps correctly.

### Implementation for User Story 5

- [x] T019 [US5] Read and debug the current `EngagementTimelineChart` component in `botbat-console/src/components/campaigns/EngagementTimelineChart.tsx` — trace how `stats.timeline` data is mapped to ApexCharts series and categories. Identify the root cause of incorrect data display (possible issues: timestamp parsing, series mapping, category format, data ordering).
- [x] T020 [US5] Fix the data mapping in `botbat-console/src/components/campaigns/EngagementTimelineChart.tsx` — ensure `timeline[].timestamp` values are properly parsed and formatted for the X-axis categories (use locale-appropriate time format, e.g., "2:00 PM" for hourly data). Ensure `timeline[].sent`, `timeline[].delivered`, `timeline[].opened`, `timeline[].clicked` are correctly mapped to their respective series arrays. Sort by timestamp ascending.
- [x] T021 [US5] Add empty state handling to `botbat-console/src/components/campaigns/EngagementTimelineChart.tsx` — when `timeline` is undefined, null, or an empty array, show a styled empty state with a chart icon and "No engagement data yet" message instead of rendering a blank or broken chart.
- [x] T022 [US5] Verify channel-specific series in `botbat-console/src/components/campaigns/EngagementTimelineChart.tsx` — for EMAIL campaigns show Sent, Delivered, Opened, Clicked; for WHATSAPP show Sent, Delivered, Read, Replied; for SMS show Sent, Delivered only. Ensure the `channel` prop is used correctly to filter series.

**Checkpoint**: The engagement timeline chart accurately reflects all timeline data points from the API with correct formatting and channel-specific series.

---

## Phase 8: User Story 6 — Delivery Details Tab (Priority: P2)

**Goal**: Add a dedicated "Delivery Details" tab showing the campaign's full configuration.

**Independent Test**: Create a campaign with all configuration options filled, run it, and verify the Delivery Details tab displays every field accurately.

### Implementation for User Story 6

- [x] T023 [US6] Integrate the `DeliveryDetailsTab` component into the campaign details page tabs in `botbat-console/src/pages/campaigns/[id].tsx` — add it as the second tab (between Overview and Recipients List). Pass `campaign` and `distribution` as props. Ensure the tab content renders correctly for all campaign statuses (DRAFT through ARCHIVED).

**Checkpoint**: The Delivery Details tab displays complete campaign configuration including channel, template, schedule, audience, mappings, and distribution.

---

## Phase 9: User Story 7 — Campaign Details Tab Structure (Priority: P2)

**Goal**: Ensure the three-tab structure (Overview, Delivery Details, Recipients List) works correctly with state preservation.

**Independent Test**: Navigate between all three tabs and verify each loads correctly without data loss.

### Implementation for User Story 7

- [x] T024 [US7] Refactor the tab implementation in `botbat-console/src/pages/campaigns/[id].tsx` — ensure the Radix UI `Tabs` component uses controlled state (`value`/`onValueChange`) with three tabs: "overview", "delivery-details", "recipients". Default to "overview". Ensure all tab content is rendered (not unmounted) when inactive to preserve state — use CSS `display:none` or `hidden` attribute on inactive `TabsContent` instead of conditional rendering.
- [x] T025 [US7] Verify tab state preservation in `botbat-console/src/pages/campaigns/[id].tsx` — confirm that switching from Recipients List (with filters applied) to Overview and back preserves the filter state. Confirm that scroll position is maintained within each tab. Confirm that no API calls are re-triggered when switching tabs.

**Checkpoint**: All three tabs work correctly with smooth transitions and complete state preservation.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Edge case handling, RTL validation, and final consistency checks

- [x] T026 [P] Verify RTL rendering for all new components — test `CircularProgress`, `CountdownTimer`, `ScheduleDialog`, `DeliveryDetailsTab`, and the LaunchModeSelector in Arabic locale. Ensure chart legends, labels, and layouts are properly mirrored.
- [x] T027 [P] Handle edge case: circular progress values exceeding 100% in `botbat-console/src/components/campaigns/CircularProgress.tsx` — cap the visual ring at `Math.min(value, 100)` but display the actual percentage as center text (e.g., ring shows full but text shows "105%").
- [x] T028 [P] Handle edge case: countdown timer expiry while viewing in `botbat-console/src/components/campaigns/CountdownTimer.tsx` — when `remainingMs` reaches 0, stop the interval, show "Starting soon..." with a CSS pulse animation, and optionally call an `onExpired` callback prop.
- [x] T029 Handle edge case: campaigns with missing configuration in `botbat-console/src/components/campaigns/DeliveryDetailsTab.tsx` — show "Not configured" with a neutral icon for sections where data is null/undefined (no template, no channel mappings, no schedule).
- [x] T030 Run the full 7-item verification checklist from `specs/009-enterprise-campaign-ux/quickstart.md` — verify all items pass

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 (translation keys)
- **Phase 3 (US1)**: Depends on Phase 2 (no new components needed, but LaunchModeSelector is inline)
- **Phase 4 (US2)**: Depends on Phase 2 (needs ScheduleDialog component)
- **Phase 5 (US3)**: Depends on Phase 2 (needs CountdownTimer component)
- **Phase 6 (US4)**: Depends on Phase 2 (needs CircularProgress component)
- **Phase 7 (US5)**: Independent — can start after Phase 1
- **Phase 8 (US6)**: Depends on Phase 2 (needs DeliveryDetailsTab component)
- **Phase 9 (US7)**: Depends on Phase 6 + Phase 8 (needs all tabs integrated)
- **Phase 10 (Polish)**: Depends on all user stories being complete

### User Story Dependencies

- **US1 (Launch Mode)**: Independent after Foundational
- **US2 (Draft Actions)**: Independent after Foundational. Uses ScheduleDialog from Phase 2.
- **US3 (Countdown)**: Independent after Foundational. Uses CountdownTimer from Phase 2.
- **US4 (Circular Progress)**: Independent after Foundational. Uses CircularProgress from Phase 2.
- **US5 (Timeline Fix)**: Fully independent — only modifies EngagementTimelineChart.tsx
- **US6 (Delivery Details)**: Independent after Foundational. Uses DeliveryDetailsTab from Phase 2.
- **US7 (Tab Structure)**: Depends on US4 (Overview changes) and US6 (Delivery Details tab) being integrated into [id].tsx

### Within Each User Story

- Components must be created (Phase 2) before page integration
- Read/debug existing code before modifying it
- Core functionality before edge cases

### Parallel Opportunities

**Phase 2 (all foundational components are independent):**
```
T002 (CircularProgress) || T003 (CountdownTimer) || T004 (ScheduleDialog) || T005 (DeliveryDetailsTab)
```

**After Phase 2 completes, user stories can run in parallel:**
```
US1 (Phase 3: create.tsx) || US2 (Phase 4: [id].tsx actions) || US3 (Phase 5: [id].tsx countdown) || US5 (Phase 7: EngagementTimelineChart.tsx)
```

**Note**: US2, US3, US4, and US6 all modify `[id].tsx` — if running in parallel, coordinate to avoid merge conflicts. Recommended approach: implement US4 + US6 first (they add content), then US2 + US3 (they add behaviors).

---

## Implementation Strategy

### MVP First (User Stories 1 + 3)

1. Complete Phase 1: Setup (translation keys)
2. Complete Phase 2: Foundational (build CircularProgress + CountdownTimer)
3. Complete Phase 3: US1 — Launch Mode Selection (create.tsx step 4)
4. Complete Phase 5: US3 — Countdown Timer ([id].tsx)
5. **STOP and VALIDATE**: Create campaigns in all 3 modes, verify countdown works
6. This alone delivers the core campaign creation UX improvement

### Incremental Delivery

1. **Setup + Foundational** → 4 new components ready
2. **US1 (Launch Modes)** → Test → Deploy (MVP — eliminates accidental launches)
3. **US3 (Countdown)** → Test → Deploy (visual confirmation of scheduled campaigns)
4. **US2 (Draft Actions)** → Test → Deploy (launch from details page)
5. **US4 (Circular Progress) + US5 (Timeline Fix)** → Test → Deploy (enhanced Overview)
6. **US6 (Delivery Details) + US7 (Tab Structure)** → Test → Deploy (complete tab layout)
7. **Polish** → Final verification → Merge

### Parallel Team Strategy

With 2 developers after Foundational completes:

- **Developer A**: US1 (create.tsx) → US5 (EngagementTimelineChart.tsx)
- **Developer B**: US4 + US6 ([id].tsx Overview + DeliveryDetailsTab) → US2 + US3 ([id].tsx actions + countdown) → US7 (tab structure)

---

## Notes

- All changes are in `botbat-console` — no backend modifications
- No new npm dependencies — ApexCharts and Radix UI are already installed
- Every new component follows existing patterns: `useMemo` for chart options, `useTranslation` for i18n, `locale === 'ar'` for RTL
- The `publishImmediately` boolean in create.tsx is replaced by `launchMode` enum — ensure backward compatibility with edit mode (pre-existing campaigns)
- Commit after each task to enable easy bisection if a regression is found
