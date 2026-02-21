# Tasks: Campaign Cloning

**Input**: Design documents from `/specs/011-campaign-cloning/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/clone-campaign.yaml, quickstart.md

**Tests**: Not requested — no test tasks included.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- Include exact file paths in descriptions

## Path Conventions

- **Frontend**: `botbat-console/src/` (React 18.2.0, TypeScript 5.3.3)
- No backend changes — assumes `POST /campaigns/:id/clone` endpoint exists per `contracts/clone-campaign.yaml`

---

## Phase 1: Setup — Translation Keys

**Purpose**: Add all clone-related translation keys upfront so UI work can reference them immediately.

- [X] T001 [P] Add English translation keys for clone UI in `botbat-console/public/locales/en/campaigns.json` — add keys under `"common"`: `clone-campaign`, `clone-campaign-confirm-title`, `clone-campaign-confirm-message` (with `{{name}}` interpolation), `clone-campaign-confirm-button`, `clone-campaign-success`, `clone-campaign-error`, `clone-campaign-warning-template`, `clone-campaign-warning-workflow`, `clone-campaign-warning-channel` (with `{{channel}}` interpolation) per quickstart.md
- [X] T002 [P] Add Arabic translation keys for clone UI in `botbat-console/public/locales/ar/campaigns.json` — Arabic equivalents for all keys from T001

**Checkpoint**: Translation keys are available for all subsequent UI tasks.

---

## Phase 2: Foundational — Service Layer (US1, US2, US3)

**Purpose**: Add the `cloneCampaign` service method. This is the shared foundation that both the detail page and list page depend on.

**Goal**: A single API method that calls `POST /campaigns/:id/clone` and returns the typed response.

**Independent Test**: Call `CampaignsService.cloneCampaign(id)` with a valid campaign ID and verify the response matches `CloneCampaignResponse`.

**Depends on**: None

- [X] T003 Add `CloneCampaignResponse` interface to `botbat-console/src/services/campaigns.service.ts` — define `{ campaign: Campaign; sourceId: string; warnings?: string[] }` per data-model.md
- [X] T004 Add `cloneCampaign(id: string)` static method to `CampaignsService` class in `botbat-console/src/services/campaigns.service.ts` — call `apiClient.post<CloneCampaignResponse>(\`/campaigns/${id}/clone\`)`, return `response.data`

**Checkpoint**: Service method compiles and is ready for use by pages.

---

## Phase 3: User Story 1 — Clone from Detail Page (Priority: P1)

**Goal**: Add a "Clone" action to the campaign detail page that creates a DRAFT copy and navigates to the edit wizard.

**Independent Test**: Open any campaign's detail page → click Clone in actions dropdown → confirm dialog → verify redirect to `/campaigns/{newId}/edit` with pre-populated data.

**Depends on**: Phase 2 (service method)

- [X] T005 [US1] Add clone state variables to `botbat-console/src/pages/campaigns/[id].tsx` — add `showCloneConfirm: boolean` (default `false`), `cloneLoading: boolean` (default `false`) state
- [X] T006 [US1] Add "Clone" option to the actions Dropdown in `botbat-console/src/pages/campaigns/[id].tsx` — add a `DropdownMenuItem` with clone icon (`Copy` from lucide-react) and label `t("common.clone-campaign")`, visible for all campaign statuses, onClick sets `showCloneConfirm = true`
- [X] T007 [US1] Add clone ConfirmationModal to `botbat-console/src/pages/campaigns/[id].tsx` — render `<ConfirmationModal>` with `type="info"`, title from `t("common.clone-campaign-confirm-title")`, message from `t("common.clone-campaign-confirm-message", { name: campaign.name })`, confirm button text from `t("common.clone-campaign-confirm-button")`, controlled by `showCloneConfirm` state
- [X] T008 [US1] Implement `handleCloneCampaign()` in `botbat-console/src/pages/campaigns/[id].tsx` — set `cloneLoading = true`, call `CampaignsService.cloneCampaign(campaign.id)`, on success: show success toast `t("common.clone-campaign-success")`, display any `warnings[]` as warning toasts, navigate to `/campaigns/${response.campaign.id}/edit`; on error: show error toast `t("common.clone-campaign-error")`; finally: set `cloneLoading = false`, set `showCloneConfirm = false`
- [X] T009 [US1] Wire confirm button loading state in `botbat-console/src/pages/campaigns/[id].tsx` — pass `cloneLoading` to ConfirmationModal's confirm button `disabled`/`loading` prop to prevent double-clicks (FR-009)

**Checkpoint**: Cloning from the detail page works end-to-end. New campaign opens in edit wizard with all fields pre-populated.

---

## Phase 4: User Story 2 — Clone from Campaign List (Priority: P2)

**Goal**: Add a "Clone" action to the campaign list page's per-row action dropdown with the same behavior as the detail page.

**Independent Test**: Open campaign list → click three-dot menu on any row → click Clone → confirm → verify redirect to edit wizard.

**Depends on**: Phase 2 (service method)

- [X] T010 [US2] Add clone state variables to `botbat-console/src/pages/campaigns/index.tsx` — add `cloneConfirm: { show: boolean; campaign: Campaign | null }` state (same pattern as existing `deleteConfirm`), add `cloneLoading: boolean` state
- [X] T011 [US2] Add "Clone" option to the per-row DropdownMenu in `botbat-console/src/pages/campaigns/index.tsx` — add a `<DropdownMenuItem>` with clone icon (`Copy` from lucide-react) and label `t("common.clone-campaign")`, visible for all campaign statuses, onClick sets `cloneConfirm = { show: true, campaign }`
- [X] T012 [US2] Add clone ConfirmationModal to `botbat-console/src/pages/campaigns/index.tsx` — render `<ConfirmationModal>` with same config as T007 but using `cloneConfirm.campaign?.name` for the message interpolation, controlled by `cloneConfirm.show`
- [X] T013 [US2] Implement `handleCloneCampaign()` in `botbat-console/src/pages/campaigns/index.tsx` — same logic as T008: call service, show toasts for success/warnings/errors, navigate to edit wizard, reset state; use `cloneConfirm.campaign?.id` as the source ID

**Checkpoint**: Cloning from the list page works identically to the detail page. Both entry points produce the same result.

---

## Phase 5: User Story 3 — Validation & Error Handling (Priority: P2)

**Goal**: Ensure clone handles invalid resources gracefully by displaying warnings from the API response.

**Independent Test**: Clone a campaign whose template was deleted → verify clone is created → verify warning toast appears → verify template field is empty in edit wizard.

**Depends on**: Phase 3 or Phase 4 (warning display is already wired in T008/T013)

- [X] T014 [US3] Verify warning toast display in `botbat-console/src/pages/campaigns/[id].tsx` — confirm that `handleCloneCampaign()` iterates over `response.warnings` and displays each as a separate warning-level toast with the server-provided message text
- [X] T015 [US3] Verify warning toast display in `botbat-console/src/pages/campaigns/index.tsx` — confirm that `handleCloneCampaign()` in the list page also iterates over `response.warnings` and displays warning toasts
- [X] T016 [US3] Verify error handling prevents partial state in both pages — confirm that on API error (catch block), the user remains on the current page, no navigation occurs, and the confirmation modal closes cleanly with loading state reset

**Checkpoint**: Warning and error flows work correctly. Invalid resources produce clear user notifications without blocking the clone.

---

## Phase 6: User Story 4 — Clone Confirmation Dialog (Priority: P3)

**Goal**: The confirmation dialog is already implemented in Phase 3 (T007) and Phase 4 (T012). This phase validates the UX polish.

**Depends on**: Phases 3 and 4

- [X] T017 [US4] Verify confirmation dialog shows campaign name in `botbat-console/src/pages/campaigns/[id].tsx` — confirm the dialog body renders the interpolated campaign name in the message so the user can verify they selected the right campaign
- [X] T018 [US4] Verify cancel action in both pages — confirm that clicking "Cancel" in the confirmation dialog closes the modal, sets `show = false`, and does NOT call the clone API
- [X] T019 [US4] Verify clone button disabled state during loading — confirm that after clicking "Confirm", the confirm button shows a loading indicator and is disabled until the API responds (prevents FR-009 rapid-click duplication)

**Checkpoint**: Confirmation dialog provides clear feedback, correct campaign identification, and prevents accidental/duplicate clones.

---

## Phase 7: Polish & Final Validation

**Purpose**: Final verification against quickstart.md and cleanup.

- [ ] T020 Run quickstart.md verification step 1 — clone from detail page: navigate to campaign detail → Clone → confirm → verify redirect to edit wizard with all fields pre-populated, "(Copy)" suffix, no schedule
- [ ] T021 Run quickstart.md verification step 2 — clone from list page: navigate to campaign list → three-dot menu → Clone → confirm → verify same behavior as step 1
- [ ] T022 Run quickstart.md verification step 3 — resource validation: clone a campaign with deleted template → verify clone created with empty template field → verify warning notification
- [ ] T023 Run quickstart.md verification step 4 — name disambiguation: clone "Test Campaign" → verify name "Test Campaign (Copy)" → clone again → verify "Test Campaign (Copy 2)"
- [ ] T024 Run quickstart.md verification step 5 — rapid click prevention: click Clone → rapidly click Confirm multiple times → verify only one clone created
**Note**: T020-T024 require the backend `POST /campaigns/:id/clone` endpoint to be deployed. These are manual E2E verification steps.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup — Translations)**: No dependencies — immediate
- **Phase 2 (Foundational — Service)**: No dependencies — immediate
- **Phase 3 (US1 — Detail Page)**: Depends on Phase 1 + Phase 2
- **Phase 4 (US2 — List Page)**: Depends on Phase 1 + Phase 2
- **Phase 5 (US3 — Validation)**: Depends on Phase 3 + Phase 4
- **Phase 6 (US4 — Confirmation)**: Depends on Phase 3 + Phase 4
- **Phase 7 (Polish)**: Depends on all prior phases

### User Story Dependencies

```
US1 (Detail Page Clone) ──→ US3 (Validation) ──→ US4 (Confirmation Polish)
                        ↗                    ↗
US2 (List Page Clone)  ──→ US3 (Validation) ──→ US4 (Confirmation Polish)
```

- **US1**: Depends on service layer only
- **US2**: Depends on service layer only (independent of US1)
- **US3**: Depends on US1 + US2 (validates both entry points)
- **US4**: Depends on US1 + US2 (polishes both entry points)

### Parallel Opportunities

```
Phase 1: T001 ←→ T002  [PARALLEL — different locale files]
Phase 2: T003 → T004   [SEQUENTIAL — same file, T004 uses T003's type]

  ↓ Phase 1 + Phase 2 complete

Phase 3 (Detail Page)  ←→  Phase 4 (List Page)  [PARALLEL — different files]
  T005 → T006 → T007 → T008 → T009     T010 → T011 → T012 → T013

  ↓ Phase 3 + Phase 4 complete

Phase 5: T014 ←→ T015  [PARALLEL — different files]
           ↓ both complete
         T016 (verify both)

Phase 6: T017 ←→ T018 ←→ T019  [PARALLEL — verification tasks]

  ↓ all complete

Phase 7: T020 → T021 → T022 → T023 → T024  [SEQUENTIAL — manual verification steps]
```

---

## Implementation Strategy

### MVP First (Phase 1 + 2 + 3)

1. Complete Phase 1: Translation keys (both locales in parallel)
2. Complete Phase 2: Service method (`cloneCampaign`)
3. Complete Phase 3: Clone from detail page
4. **STOP and VALIDATE**: Clone works end-to-end from the detail page
5. This is a usable increment — users can clone campaigns from the detail view

### Incremental Delivery

1. Phase 1 + 2 → Translations + service method (foundation)
2. Phase 3 → Detail page clone (core value delivered — MVP)
3. Phase 4 → List page clone (convenience shortcut)
4. Phase 5 → Validation & error handling (reliability)
5. Phase 6 → Confirmation polish (UX confidence)
6. Phase 7 → Final verification (quality gate)

---

## Notes

- Phase 3 and Phase 4 modify different files (`[id].tsx` vs `index.tsx`) — they CAN run in parallel
- Phase 5 and Phase 6 are primarily verification/validation tasks — lightweight
- No new files are created — all changes are to existing service + page + locale files
- Backend endpoint `POST /campaigns/:id/clone` must be deployed before E2E verification
- The edit wizard already handles pre-populating all fields from API data — no wizard changes needed
- Total: 24 tasks across 7 phases covering 4 user stories
