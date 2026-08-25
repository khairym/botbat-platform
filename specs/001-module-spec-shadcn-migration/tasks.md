# Tasks: Frontend Module Spec Pattern & shadcn/ui Migration

**Input**: Design documents from `/specs/001-module-spec-shadcn-migration/`
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, contracts/ ✓
**Scope**: botbat-console project only (`botbat-console/`)

**Tests**: Manual testing only (no test framework configured)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- All paths are relative to `botbat-console/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Verify environment and prepare for component migration

- [x] T001 Verify shadcn/ui configuration in botbat-console/components.json
- [x] T002 [P] Verify Tailwind CSS variables in botbat-console/src/styles/index.css include all required design tokens
- [x] T003 [P] Verify cn() utility exists in botbat-console/src/lib/utils.ts
- [x] T004 Create backup of existing custom components by copying botbat-console/src/components/ui/Button.tsx to botbat-console/src/components/ui/deprecated/Button.legacy.tsx
- [x] T005 [P] Create backup of botbat-console/src/components/ui/Card.tsx to botbat-console/src/components/ui/deprecated/Card.legacy.tsx
- [x] T006 [P] Create backup of botbat-console/src/components/ui/Input.tsx to botbat-console/src/components/ui/deprecated/Input.legacy.tsx
- [x] T007 [P] Create backup of botbat-console/src/components/ui/Badge.tsx to botbat-console/src/components/ui/deprecated/Badge.legacy.tsx
- [x] T008 [P] Create backup of botbat-console/src/components/ui/Modal.tsx to botbat-console/src/components/ui/deprecated/Modal.legacy.tsx
- [x] T009 [P] Create backup of botbat-console/src/components/ui/Dropdown.tsx to botbat-console/src/components/ui/deprecated/Dropdown.legacy.tsx

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Install shadcn/ui components that all user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T010 Install shadcn/ui Button: run `npx shadcn@latest add button` in botbat-console/
- [x] T011 [P] Install shadcn/ui Card: run `npx shadcn@latest add card` in botbat-console/
- [x] T012 [P] Install shadcn/ui Input: run `npx shadcn@latest add input` in botbat-console/
- [x] T013 [P] Install shadcn/ui Textarea: run `npx shadcn@latest add textarea` in botbat-console/
- [x] T014 [P] Install shadcn/ui Label: run `npx shadcn@latest add label` in botbat-console/
- [x] T015 [P] Install shadcn/ui Badge: run `npx shadcn@latest add badge` in botbat-console/
- [x] T016 [P] Install shadcn/ui Dialog: run `npx shadcn@latest add dialog` in botbat-console/
- [x] T017 [P] Install shadcn/ui DropdownMenu: run `npx shadcn@latest add dropdown-menu` in botbat-console/
- [x] T018 [P] Install shadcn/ui Alert: run `npx shadcn@latest add alert` in botbat-console/
- [x] T019 [P] Install shadcn/ui Tooltip: run `npx shadcn@latest add tooltip` in botbat-console/
- [x] T020 Verify all shadcn/ui components installed successfully by running `npm run build` in botbat-console/

**Checkpoint**: Foundation ready - shadcn/ui base components installed

---

## Phase 3: User Story 1 - Consistent Navigation Experience (Priority: P1) 🎯 MVP

**Goal**: Sidebar navigation automatically reflects modules user has access to with correct icons and labels

**Independent Test**: Log in with different user roles and verify sidebar shows only permitted modules with correct icons and labels

### Implementation for User Story 1

- [x] T021 [US1] Verify ModuleSpec type includes navigation metadata in botbat-console/src/modules/types.ts
- [x] T022 [US1] Verify module registry collects all specs in botbat-console/src/modules/registry.ts
- [x] T023 [US1] Create utility to build navigation items filtered by user permissions in botbat-console/src/modules/utils/buildNavItems.ts
- [x] T024 [US1] Update Sidebar component to use module registry for navigation in botbat-console/src/components/layout/Sidebar.tsx
- [x] T025 [US1] Add feature flag filtering to navigation builder in botbat-console/src/modules/utils/buildNavItems.ts
- [x] T026 [US1] Add tooltip display on navigation item hover using shadcn/ui Tooltip in botbat-console/src/components/layout/Sidebar.tsx
- [x] T027 [US1] Verify all existing modules have valid spec files by running validation script botbat-console/scripts/validate-modules.ts
- [x] T028 [US1] Test navigation with admin role - verify all permitted modules visible
- [x] T029 [US1] Test navigation with limited permissions - verify only authorized modules visible

**Checkpoint**: User Story 1 complete - navigation driven by module specs

---

## Phase 4: User Story 2 - Breadcrumb Navigation (Priority: P1)

**Goal**: Breadcrumbs show current location in application hierarchy

**Independent Test**: Navigate to any page and verify breadcrumbs accurately reflect path from home to current page

### Implementation for User Story 2

- [x] T030 [US2] Create utility to generate breadcrumbs from module hierarchy in botbat-console/src/modules/utils/buildBreadcrumbs.ts
- [x] T031 [US2] Create Breadcrumbs component using shadcn/ui styling in botbat-console/src/components/shared/Breadcrumbs.tsx
- [x] T032 [US2] Integrate Breadcrumbs into PageHeader component in botbat-console/src/components/shared/PageHeader.tsx
- [x] T033 [US2] Add route matching to get current module from path in botbat-console/src/modules/utils/getModuleByPath.ts
- [x] T034 [US2] Test breadcrumbs on module detail page - verify shows Home > Module Name > Current Page
- [x] T035 [US2] Test breadcrumb link navigation - verify clicking any link navigates to parent page
- [x] T036 [US2] Test home page breadcrumbs - verify only "Home" is shown

**Checkpoint**: User Story 2 complete - breadcrumb navigation works independently

---

## Phase 5: User Story 3 - Module Page Header with Context (Priority: P2)

**Goal**: Consistent page header displays module's icon and localized title

**Independent Test**: Navigate to different modules and verify each displays configured icon and correctly translated title

### Implementation for User Story 3

- [x] T037 [US3] Add icon display to PageHeader component in botbat-console/src/components/shared/PageHeader.tsx
- [x] T038 [US3] Add i18n integration to PageHeader for localized titles in botbat-console/src/components/shared/PageHeader.tsx
- [x] T039 [US3] Update all module spec files to include icon references in botbat-console/src/modules/specs/
- [x] T040 [US3] Add translation keys for all module titles in botbat-console/public/locales/en/modules.json
- [x] T041 [US3] Add Arabic translations for module titles in botbat-console/public/locales/ar/modules.json
- [x] T042 [US3] Test page header displays correct icon per module
- [x] T043 [US3] Test language switch - verify title displays in selected language

**Checkpoint**: User Story 3 complete - page headers show module context

---

## Phase 6: User Story 4 - Modernized UI Components (Priority: P2)

**Goal**: Modern, accessible UI components (buttons, inputs, dialogs) consistent throughout application

**Independent Test**: Interact with any form, dialog, or button and verify consistent appearance and accessible behavior

### Button Migration

- [x] T044 [US4] Extend shadcn/ui Button with custom variants (primary, danger, success, warning) in botbat-console/src/components/ui/button.tsx
- [x] T045 [US4] Add loading state with spinner to Button in botbat-console/src/components/ui/button.tsx
- [x] T046 [US4] Add leftIcon and rightIcon support to Button in botbat-console/src/components/ui/button.tsx
- [x] T047 [US4] Add size variants (xs, sm, md, lg, xl) to Button in botbat-console/src/components/ui/button.tsx
- [x] T048 [US4] Update Button adapter to use shadcn/ui Button in botbat-console/src/components/ui/adapters/button.tsx

### Input Migration

- [x] T049 [P] [US4] Extend shadcn/ui Input with error variant in botbat-console/src/components/ui/input.tsx
- [x] T050 [P] [US4] Extend shadcn/ui Textarea with error variant in botbat-console/src/components/ui/textarea.tsx
- [x] T051 [US4] Update Input adapter to use shadcn/ui Input in botbat-console/src/components/ui/adapters/input.tsx

### Card Migration

- [x] T052 [P] [US4] Extend shadcn/ui Card with variant prop (default, outline, filled, elevated) in botbat-console/src/components/ui/card.tsx
- [x] T053 [P] [US4] Add padding prop to Card components in botbat-console/src/components/ui/card.tsx
- [x] T054 [US4] Update Card adapter to use shadcn/ui Card in botbat-console/src/components/ui/adapters/card.tsx

### Badge Migration

- [x] T055 [P] [US4] Extend shadcn/ui Badge with semantic variants (success, warning, danger, info, gray) in botbat-console/src/components/ui/badge.tsx
- [x] T056 [P] [US4] Add size prop to Badge in botbat-console/src/components/ui/badge.tsx
- [x] T057 [US4] Update Badge adapter to use shadcn/ui Badge in botbat-console/src/components/ui/adapters/badge.tsx

### Dialog/Modal Migration

- [x] T058 [US4] Create Modal compatibility wrapper around shadcn/ui Dialog in botbat-console/src/components/ui/Modal.tsx
- [x] T059 [US4] Add size prop mapping (sm, md, lg, xl, 2xl, full) to Modal wrapper in botbat-console/src/components/ui/Modal.tsx
- [x] T060 [US4] Create ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter subcomponents in botbat-console/src/components/ui/Modal.tsx
- [x] T061 [US4] Update Dialog adapter to use shadcn/ui Dialog in botbat-console/src/components/ui/adapters/dialog.tsx

### Dropdown Migration

- [x] T062 [US4] Create Dropdown compatibility wrapper around shadcn/ui DropdownMenu in botbat-console/src/components/ui/Dropdown.tsx
- [x] T063 [US4] Map placement/align props to Radix side/align in Dropdown wrapper in botbat-console/src/components/ui/Dropdown.tsx
- [x] T064 [US4] Create DropdownItem wrapper for DropdownMenuItem in botbat-console/src/components/ui/Dropdown.tsx

### Alert Migration

- [x] T065 [P] [US4] Verify shadcn/ui Alert has required variants in botbat-console/src/components/ui/alert.tsx
- [x] T066 [US4] Update Alert adapter to use shadcn/ui Alert in botbat-console/src/components/ui/adapters/alert.tsx

### Verification

- [x] T067 [US4] Run build to verify no type errors: `npm run build` in botbat-console/
- [x] T068 [US4] Test button focus states with keyboard navigation
- [x] T069 [US4] Test dialog focus trapping - verify focus trapped and Escape key closes
- [x] T070 [US4] Test form inputs with screen reader (labels and ARIA attributes)
- [x] T071 [US4] Verify form validation still works on botbat-console/src/pages/chatbots/create.tsx

**Checkpoint**: User Story 4 complete - all core UI components migrated to shadcn/ui

---

## Phase 7: User Story 5 - Developer Module Registration (Priority: P3)

**Goal**: Clear, standardized process for developers to register new modules

**Independent Test**: Create a new module spec file following documented pattern and verify it appears in navigation

### Implementation for User Story 5

- [x] T072 [US5] Document ModuleSpec type and all required fields in botbat-console/src/modules/README.md
- [x] T073 [US5] Create module spec template file in botbat-console/src/modules/specs/_template.ts
- [x] T074 [US5] Add CI validation script that fails if module missing spec in botbat-console/scripts/validate-modules.ts
- [x] T075 [US5] Add duplicate module ID detection to validation script in botbat-console/scripts/validate-modules.ts
- [x] T076 [US5] Add npm script for module validation in botbat-console/package.json
- [x] T077 [US5] Test creating new module spec - verify it appears in navigation automatically
- [x] T078 [US5] Test missing spec file - verify build/CI fails with clear error message
- [x] T079 [US5] Test duplicate module ID - verify build/CI fails with clear error message

**Checkpoint**: User Story 5 complete - developer experience for adding modules is standardized

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Cleanup, optimization, and final verification

### Component Cleanup

- [x] T080 [P] Extract Switch component from AdvancedComponents.tsx to botbat-console/src/components/ui/switch.tsx
- [x] T081 [P] Extract Checkbox component from AdvancedComponents.tsx to botbat-console/src/components/ui/checkbox.tsx
- [x] T082 [P] Extract Progress component from AdvancedComponents.tsx to botbat-console/src/components/ui/progress.tsx
- [x] T083 [P] Extract Tooltip component usage to use shadcn/ui Tooltip in affected files
- [x] T084 Update AdvancedComponents.tsx to re-export from individual files for backward compatibility in botbat-console/src/components/ui/AdvancedComponents.tsx
- [x] T085 Update component index exports in botbat-console/src/components/index.ts

### Deprecation Warnings

- [x] T086 [P] Add deprecation warning to deprecated/Button.legacy.tsx in botbat-console/src/components/ui/deprecated/
- [x] T087 [P] Add deprecation warning to deprecated/Card.legacy.tsx in botbat-console/src/components/ui/deprecated/
- [x] T088 [P] Add deprecation warning to deprecated/Input.legacy.tsx in botbat-console/src/components/ui/deprecated/
- [x] T089 Update deprecation warn utility to only log in development mode in botbat-console/src/components/ui/deprecated/warn.ts

### Final Verification

- [x] T090 Run full build: `npm run build` in botbat-console/
- [x] T091 Test RTL mode (Arabic) - verify all components display correctly
- [x] T092 Verify page load time is within 10% of baseline
- [x] T093 Run quickstart.md validation steps from specs/001-module-spec-shadcn-migration/quickstart.md
- [x] T094 Document component mapping from old to new in botbat-console/src/components/ui/MIGRATION.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - US1 and US2 can proceed in parallel (both P1, independent)
  - US3 and US4 can proceed in parallel (both P2, independent)
  - US5 can proceed after Foundational (P3, independent of others)
- **Polish (Phase 8)**: Depends on all user stories being complete

### User Story Dependencies

| Story | Priority | Depends On | Can Parallel With |
|-------|----------|------------|-------------------|
| US1 - Navigation | P1 | Foundational | US2 |
| US2 - Breadcrumbs | P1 | Foundational | US1 |
| US3 - Page Headers | P2 | Foundational | US4 |
| US4 - UI Components | P2 | Foundational | US3 |
| US5 - Developer DX | P3 | Foundational | US1, US2, US3, US4 |

### Within Each Phase

- Tasks marked [P] can run in parallel
- Non-[P] tasks run sequentially
- Build verification tasks (T020, T067, T090) are checkpoints

---

## Parallel Example: Phase 2 (Foundational)

```bash
# Launch all shadcn/ui installations together:
Task: "Install shadcn/ui Button in botbat-console/"
Task: "Install shadcn/ui Card in botbat-console/"
Task: "Install shadcn/ui Input in botbat-console/"
Task: "Install shadcn/ui Textarea in botbat-console/"
Task: "Install shadcn/ui Label in botbat-console/"
Task: "Install shadcn/ui Badge in botbat-console/"
Task: "Install shadcn/ui Dialog in botbat-console/"
Task: "Install shadcn/ui DropdownMenu in botbat-console/"
Task: "Install shadcn/ui Alert in botbat-console/"
Task: "Install shadcn/ui Tooltip in botbat-console/"
```

## Parallel Example: User Story 4 (UI Components)

```bash
# Launch Input/Card/Badge extensions together:
Task: "Extend shadcn/ui Input with error variant in botbat-console/src/components/ui/input.tsx"
Task: "Extend shadcn/ui Textarea with error variant in botbat-console/src/components/ui/textarea.tsx"
Task: "Extend shadcn/ui Card with variant prop in botbat-console/src/components/ui/card.tsx"
Task: "Extend shadcn/ui Badge with semantic variants in botbat-console/src/components/ui/badge.tsx"
Task: "Verify shadcn/ui Alert has required variants in botbat-console/src/components/ui/alert.tsx"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (install shadcn/ui)
3. Complete Phase 3: US1 - Navigation
4. Complete Phase 4: US2 - Breadcrumbs
5. **STOP and VALIDATE**: Module-driven navigation works
6. Deploy/demo if ready - users have working navigation

### Incremental Delivery

1. Setup + Foundational → shadcn/ui installed
2. Add US1 (Navigation) → Test independently → Demo
3. Add US2 (Breadcrumbs) → Test independently → Demo
4. Add US3 (Page Headers) → Test independently → Demo
5. Add US4 (UI Components) → Test independently → Demo (major milestone)
6. Add US5 (Developer DX) → Test independently → Demo
7. Complete Polish phase → Final release

### Risk Mitigation

- Each component migration is independent - if one fails, others continue
- Legacy backups preserved in `deprecated/` folder
- Adapter pattern means no changes to consuming code
- Build verification after each major task group

---

## Summary

| Metric | Value |
|--------|-------|
| **Total Tasks** | 94 |
| **Setup Tasks** | 9 |
| **Foundational Tasks** | 11 |
| **US1 Tasks** | 9 |
| **US2 Tasks** | 7 |
| **US3 Tasks** | 7 |
| **US4 Tasks** | 28 |
| **US5 Tasks** | 8 |
| **Polish Tasks** | 15 |
| **Parallel Opportunities** | 45 tasks marked [P] |
| **MVP Scope** | US1 + US2 (Setup + Foundational + 16 tasks) |

---

## Notes

- All paths relative to `botbat-console/` directory
- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story
- Each user story independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
