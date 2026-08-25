# Tasks: Select2 Wizard Refactor

**Input**: Design documents from `/specs/010-select2-wizard-refactor/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Not requested — no test tasks included.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Frontend**: `botbat-console/src/` (React 18.2.0, TypeScript 5.3.3)
- No backend changes required for this feature

---

## Phase 1: Setup

**Purpose**: No new dependencies or project initialization needed. This feature builds entirely on existing infrastructure.

- [X] T001 Verify existing dependencies are available: confirm `@radix-ui/react-select`, `lucide-react`, `react-i18next`, `mobx-react` are installed in `botbat-console/package.json`

---

## Phase 2: Foundational — SearchableSelect Component (US1)

**Purpose**: Build the reusable SearchableSelect component. This is the foundation that US2, US3, and US4 depend on.

**Goal**: A standalone, reusable searchable dropdown component that works with any data source.

**Independent Test**: Render the component with mock data, verify search filters options, selection updates value, all states (loading, empty, error) display correctly.

- [X] T002 [US1] Create SearchableSelect component types and interfaces in `botbat-console/src/components/ui/searchable-select.tsx` — define `SearchableSelectOption<T>` and `SearchableSelectProps<T>` per contracts/searchable-select.md
- [X] T003 [US1] Implement SearchableSelect trigger element in `botbat-console/src/components/ui/searchable-select.tsx` — button with `role="combobox"`, `aria-expanded`, placeholder/selected value display, chevron icon, disabled state
- [X] T004 [US1] Implement SearchableSelect dropdown with portal rendering in `botbat-console/src/components/ui/searchable-select.tsx` — `ReactDOM.createPortal()` to `document.body`, position calculation via `getBoundingClientRect()`, open above/below based on viewport space
- [X] T005 [US1] Implement search input with debounce in `botbat-console/src/components/ui/searchable-select.tsx` — auto-focus on open, 300ms debounce (configurable via `debounceMs`), case-insensitive label match as default `filterFn`, clear on close
- [X] T006 [US1] Implement option list with custom rendering in `botbat-console/src/components/ui/searchable-select.tsx` — scrollable list with `role="listbox"`, `role="option"` per item, `renderOption` prop support, selected item highlight, disabled option handling
- [X] T007 [US1] Implement keyboard navigation in `botbat-console/src/components/ui/searchable-select.tsx` — Arrow Up/Down to move `activeIndex`, Enter to select, Escape to close, Tab to close, scroll active item into view
- [X] T008 [US1] Implement loading, error, and empty states in `botbat-console/src/components/ui/searchable-select.tsx` — loading spinner when `loading=true`, error message with retry button when `error` is set, `emptyMessage` when no options match
- [X] T009 [US1] Implement footer action slot in `botbat-console/src/components/ui/searchable-select.tsx` — render `footerAction` ReactNode at bottom of dropdown (e.g., "Create Template" button), separated by border
- [X] T010 [US1] Implement click-outside-to-close in `botbat-console/src/components/ui/searchable-select.tsx` — fixed backdrop div (z-40) to catch outside clicks, same pattern as existing TemplateSelector

**Checkpoint**: SearchableSelect component is complete, reusable, and can be tested in isolation with mock data.

---

## Phase 3: User Story 2 — Channel-First Campaign Setup (Priority: P1)

**Goal**: Move channel selection to Step 1 of the wizard as the first field, establishing the cascade that drives template filtering.

**Independent Test**: Open campaign wizard → Step 1 shows channel card grid first → selecting a channel works → changing channel clears template.

**Depends on**: Phase 2 (SearchableSelect needed for template/workflow in same step)

- [X] T011 [US2] Refactor `renderStepContent()` case 1 in `botbat-console/src/pages/campaigns/create.tsx` — move channel card grid from current Step 3 (case 3) to the top of Step 1 (case 1), before template and workflow sections
- [X] T012 [US2] Add channel → template cascade logic in `botbat-console/src/pages/campaigns/create.tsx` — when channel selection changes, clear `templateId`, clear `channelMappings`, recompute `filteredTemplates` based on selected channel's `channelType`
- [X] T013 [US2] Implement single-channel auto-select in `botbat-console/src/pages/campaigns/create.tsx` — if `availableChannels.length === 1`, auto-select that channel on load/when channels finish loading
- [X] T014 [US2] Add empty state for channels in `botbat-console/src/pages/campaigns/create.tsx` — when no active channels exist, show guidance message to configure channels first (with link to channels page)

**Checkpoint**: Channel selection is the first field in Step 1. Selecting a channel correctly filters the template list.

---

## Phase 4: User Story 3 — Template Selection via SearchableSelect (Priority: P2)

**Goal**: Replace the template card grid with the SearchableSelect component, filtered by selected channel type.

**Independent Test**: Select a channel → open template dropdown → only matching templates shown → search works → select a template → selection reflected in campaign data.

**Depends on**: Phase 2 (SearchableSelect), Phase 3 (channel selection in Step 1)

- [X] T015 [US3] Replace template card grid with SearchableSelect in `botbat-console/src/pages/campaigns/create.tsx` — remove the entire template card grid, search input, and pagination from Step 1; replace with `<SearchableSelect>` using template options filtered by channel type
- [X] T016 [US3] Implement template `renderOption` in `botbat-console/src/pages/campaigns/create.tsx` — custom option renderer showing template name, channel type badge, category badge, truncated content preview
- [X] T017 [US3] Implement template `renderValue` in `botbat-console/src/pages/campaigns/create.tsx` — custom trigger renderer showing selected template name and channel type badge
- [X] T018 [US3] Implement template `filterFn` in `botbat-console/src/pages/campaigns/create.tsx` — custom search filter matching template name, content, and category (case-insensitive)
- [X] T019 [US3] Add "Create Template" footer action to template SearchableSelect in `botbat-console/src/pages/campaigns/create.tsx` — button in dropdown footer that opens template creation page in new tab
- [X] T020 [US3] Add WhatsApp approval warning in `botbat-console/src/pages/campaigns/create.tsx` — when a WhatsApp template is selected and `metaApprovalStatus !== "APPROVED"`, show a yellow warning below the SearchableSelect

**Checkpoint**: Templates are selectable via SearchableSelect, filtered by channel, with search, custom rendering, and WhatsApp validation.

---

## Phase 5: User Story 4 — Workflow Selection via SearchableSelect (Priority: P2)

**Goal**: Replace the workflow card grid with the SearchableSelect component showing only active workflows. Workflow selection is optional.

**Independent Test**: Open workflow dropdown → only active workflows shown → search by name/description works → selection is optional.

**Depends on**: Phase 2 (SearchableSelect)

- [X] T021 [US4] Replace workflow card grid with SearchableSelect in `botbat-console/src/pages/campaigns/create.tsx` — remove the workflow card grid, search input, and pagination from Step 1; replace with `<SearchableSelect>` using active workflow options
- [X] T022 [US4] Implement workflow `renderOption` in `botbat-console/src/pages/campaigns/create.tsx` — custom option renderer showing workflow name, description preview (truncated), and status badge
- [X] T023 [US4] Implement workflow `filterFn` in `botbat-console/src/pages/campaigns/create.tsx` — custom search filter matching workflow name and description (case-insensitive)
- [X] T024 [US4] Add workflow empty state message in `botbat-console/src/pages/campaigns/create.tsx` — "No active workflows found" empty message, with optional "Create Workflow" footer action

**Checkpoint**: Workflows are selectable via SearchableSelect, optional, showing only active workflows with search.

---

## Phase 6: User Story 5 — Reorganized Wizard Step Flow (Priority: P3)

**Goal**: Finalize the wizard reorganization so step labels, validation, and navigation reflect the new 4-step flow.

**Independent Test**: Walk through the entire wizard from start to finish — all 4 steps show expected content, step navigation works, campaign creates successfully.

**Depends on**: Phases 3-5 (all selection fields in Step 1)

- [X] T025 [US5] Update step definitions array in `botbat-console/src/pages/campaigns/create.tsx` — change step labels: "Campaign Setup", "Target Audience", "Variable Mapping", "Launch" with updated descriptions
- [X] T026 [US5] Refactor `renderStepContent()` case 3 in `botbat-console/src/pages/campaigns/create.tsx` — remove channel selection UI from Step 3, keep only variable mapping logic (channels are already selected in Step 1)
- [X] T027 [US5] Update `validateStep()` for new step structure in `botbat-console/src/pages/campaigns/create.tsx` — Step 1 now validates: channels (required), template (required), name (required); Step 3 validates only variable mappings; remove old Step 3 channel validation
- [X] T028 [US5] Reorder Step 1 fields in `botbat-console/src/pages/campaigns/create.tsx` — ensure field order is: Channel cards → Template SearchableSelect → Workflow SearchableSelect → Name input → Description textarea (move Name/Description below the selectors)
- [X] T029 [US5] Update campaign summary in Step 4 in `botbat-console/src/pages/campaigns/create.tsx` — update the summary section to show selected channel name(s), template name (from SearchableSelect), workflow name (if selected)
- [X] T030 [US5] Verify edit mode compatibility in `botbat-console/src/pages/campaigns/create.tsx` — ensure pre-population of channel, template, and workflow fields works correctly when editing an existing campaign; SearchableSelect `value` prop receives the correct IDs

**Checkpoint**: Complete wizard flow works end-to-end. Campaign data payload is identical to current flow.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Cleanup, translation keys, and final validation.

- [X] T031 [P] Add translation keys for new step labels in `botbat-console/public/locales/en/campaigns.json` — "Campaign Setup", "Target Audience", "Variable Mapping", step descriptions
- [X] T032 [P] Add Arabic translation keys for new step labels in `botbat-console/public/locales/ar/campaigns.json` — Arabic equivalents for all new keys from T031
- [X] T033 [P] Add SearchableSelect translation keys in `botbat-console/public/locales/en/translation.json` — "No results found", "Loading...", "Retry", placeholder texts
- [X] T034 [P] Add SearchableSelect Arabic translation keys in `botbat-console/public/locales/ar/translation.json` — Arabic equivalents for all keys from T033
- [X] T035 Remove dead code from `botbat-console/src/pages/campaigns/create.tsx` — remove unused template card grid code, workflow card grid code, template pagination state, workflow pagination state, template search state, workflow search state
- [X] T036 Run quickstart.md validation against `specs/010-select2-wizard-refactor/quickstart.md` — verify all checklist items pass: SearchableSelect behavior, wizard step flow, edit mode, edge cases

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — immediate
- **Phase 2 (Foundational — SearchableSelect)**: Depends on Phase 1
- **Phase 3 (Channel-First)**: Depends on Phase 2
- **Phase 4 (Template SearchableSelect)**: Depends on Phase 2 + Phase 3
- **Phase 5 (Workflow SearchableSelect)**: Depends on Phase 2 only (independent of Phase 3/4)
- **Phase 6 (Wizard Reorganization)**: Depends on Phases 3, 4, 5
- **Phase 7 (Polish)**: Depends on all prior phases

### User Story Dependencies

```
US1 (SearchableSelect) ──→ US2 (Channel-First) ──→ US3 (Template Select)
         │                                                     │
         └──→ US4 (Workflow Select) ──────────────────────────→ US5 (Wizard Reorg)
```

- **US1**: Foundation — no dependencies
- **US2**: Depends on US1
- **US3**: Depends on US1 + US2
- **US4**: Depends on US1 only (can run parallel to US2/US3)
- **US5**: Depends on US2 + US3 + US4

### Within Each User Story

- Tasks are sequential within each story (same file: `create.tsx`)
- SearchableSelect tasks (Phase 2) can be parallelized since they modify different sections of the same new file

### Parallel Opportunities

```
Phase 2 (SearchableSelect component — new file, all tasks sequential but isolated)
  ↓ complete
Phase 3 (Channel-First)  ←→  Phase 5 (Workflow Select)  [PARALLEL]
  ↓ complete                    ↓ complete
Phase 4 (Template Select)
  ↓ complete
Phase 6 (Wizard Reorg)
  ↓ complete
Phase 7: T031 ←→ T032 ←→ T033 ←→ T034  [ALL PARALLEL — different files]
          ↓ all complete
         T035 → T036  [SEQUENTIAL]
```

---

## Implementation Strategy

### MVP First (US1 + US2 + US3)

1. Complete Phase 1: Setup verification
2. Complete Phase 2: Build SearchableSelect component
3. Complete Phase 3: Move channels to Step 1
4. Complete Phase 4: Replace template cards with SearchableSelect
5. **STOP and VALIDATE**: Channel → Template cascade works, search works
6. This is a usable increment — workflow cards can remain temporarily

### Incremental Delivery

1. Phase 2 → SearchableSelect works in isolation (MVP foundation)
2. Phase 3 + 4 → Channel-first with template SearchableSelect (core value delivered)
3. Phase 5 → Workflow SearchableSelect (consistency improvement)
4. Phase 6 → Step labels and validation cleanup (polish)
5. Phase 7 → Translations and dead code removal (final cleanup)

---

## Notes

- All Phase 3-6 tasks modify the same file (`create.tsx`) — they CANNOT run in parallel
- Phase 2 tasks modify a new file (`searchable-select.tsx`) — isolated from wizard changes
- Phase 7 translation tasks modify different files — CAN run in parallel
- No backend changes needed — `CreateCampaignDto` payload structure is unchanged
- Edit mode must continue to work — verify pre-population in T030
