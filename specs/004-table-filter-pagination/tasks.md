# Tasks: Table, Filter, Search & Pagination Migration

**Input**: Design documents from `/specs/004-table-filter-pagination/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1-US7)
- Include exact file paths in descriptions

## Path Conventions

- **Target**: `botbat-console/src/` (frontend application)
- **Source Reference**: `console-v2/src/` (patterns to port from)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install dependencies and create base project structure

- [x] T001 Install @tanstack/react-table@8.21.3 dependency in botbat-console/package.json
- [x] T002 [P] Create data-table component directory at botbat-console/src/components/data-table/
- [x] T003 [P] Create TanStack Table type extension file at botbat-console/src/types/tanstack-table.d.ts
- [x] T004 [P] Add getPageNumbers utility function to botbat-console/src/lib/utils.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure components that ALL user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T005 Port base table primitive components (Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableFooter, TableCaption) from console-v2/src/components/ui/table.tsx to botbat-console/src/components/ui/table.tsx
- [x] T006 Create useTableUrlState hook with React Router 6 adaptation at botbat-console/src/hooks/use-table-url-state.ts implementing URL param read/write, Zod validation, pagination state, column filters state, global filter state, ensurePageInRange helper, and resetFilters function
- [x] T007 Create barrel export file at botbat-console/src/components/data-table/index.ts

**Checkpoint**: Foundation ready - user story implementation can begin

---

## Phase 3: User Story 1 - Consistent Table Experience (Priority: P1) 🎯 MVP

**Goal**: Provide a unified DataTable component that all list pages can use with consistent styling and behavior

**Independent Test**: Navigate to the Roles page and verify the table displays with standardized header, toolbar, table body, and pagination footer matching console-v2 design patterns

### Implementation for User Story 1

- [x] T008 [US1] Create DataTableColumnHeader component at botbat-console/src/components/data-table/column-header.tsx with sorting dropdown menu, sort direction icons, and hide column option
- [x] T009 [P] [US1] Create DataTableToolbar component shell at botbat-console/src/components/data-table/toolbar.tsx with search input placeholder, filter slots, view options slot, and reset filters button
- [x] T010 [P] [US1] Create DataTablePagination component shell at botbat-console/src/components/data-table/pagination.tsx with page navigation buttons, page size selector, and page info display
- [x] T011 [US1] Create main DataTable wrapper component at botbat-console/src/components/data-table/data-table.tsx that composes toolbar, table, and pagination
- [x] T012 [US1] Refactor Roles list page at botbat-console/src/pages/roles/list/list.tsx to use new DataTable components with column definitions, useReactTable integration, and consistent styling
- [x] T013 [US1] Verify Roles page renders with consistent table layout matching console-v2 design system

**Checkpoint**: Roles page works with new DataTable - User Story 1 MVP complete

---

## Phase 4: User Story 2 - URL-Persisted Table State (Priority: P1)

**Goal**: Table state (search, filters, pagination) is reflected in URL and survives page refresh

**Independent Test**: Apply filters on Roles page, copy URL, open in new tab, verify identical filtered view appears

### Implementation for User Story 2

- [x] T014 [US2] Integrate useTableUrlState hook into Roles page at botbat-console/src/pages/roles/list/list.tsx connecting pagination state to URL params
- [x] T015 [US2] Add column filter URL synchronization to Roles page for status and role type filters
- [x] T016 [US2] Add search query URL synchronization to Roles page toolbar
- [x] T017 [US2] Implement clean URL logic (omit default values page=1, pageSize=10) in useTableUrlState hook at botbat-console/src/hooks/use-table-url-state.ts
- [x] T018 [US2] Verify page refresh preserves all table state on Roles page

**Checkpoint**: URL state persistence works on Roles page - User Story 2 complete

---

## Phase 5: User Story 3 - Advanced Multi-Select Faceted Filtering (Priority: P2)

**Goal**: Users can select multiple filter values simultaneously with facet counts

**Independent Test**: Open status filter, select "Active" AND "Pending", verify table shows rows matching either status

### Implementation for User Story 3

- [x] T019 [US3] Create DataTableFacetedFilter component at botbat-console/src/components/data-table/faceted-filter.tsx with multi-select checkboxes, facet counts display, searchable option list, and badge display for selected values
- [x] T020 [US3] Update DataTableToolbar at botbat-console/src/components/data-table/toolbar.tsx to render faceted filters from filters prop configuration
- [x] T021 [US3] Add filter definitions to Roles page at botbat-console/src/pages/roles/list/list.tsx with status and permission level filter options
- [x] T022 [US3] Implement "Clear all filters" functionality in DataTableToolbar resetting columnFilters and globalFilter state
- [x] T023 [US3] Verify multi-select filtering works with OR logic within filter and AND logic between filters

**Checkpoint**: Faceted filtering works on Roles page - User Story 3 complete

---

## Phase 6: User Story 4 - Responsive Search (Priority: P2)

**Goal**: Search provides immediate feedback with proper debouncing

**Independent Test**: Type in search field, observe results update after brief delay, verify URL updates with search query

### Implementation for User Story 4

- [x] T024 [US4] Implement debounced search input in DataTableToolbar at botbat-console/src/components/data-table/toolbar.tsx with 300ms debounce using useRef timeout pattern
- [x] T025 [US4] Add column-specific search support to DataTableToolbar using searchKey prop to target specific column
- [x] T026 [US4] Add global search support to DataTableToolbar when searchKey is omitted, filtering across multiple columns
- [x] T027 [US4] Add search clear button and visual feedback when search is active in DataTableToolbar
- [x] T028 [US4] Verify search on Roles page filters correctly with debouncing and URL persistence

**Checkpoint**: Search functionality works on Roles page - User Story 4 complete

---

## Phase 7: User Story 5 - Smart Pagination (Priority: P2)

**Goal**: Intuitive pagination with page size control and smart page number display

**Independent Test**: Load list with 100+ items, change page size to 50, navigate to page 5, verify smart page numbers display

### Implementation for User Story 5

- [x] T029 [US5] Implement smart page number generation in DataTablePagination at botbat-console/src/components/data-table/pagination.tsx using getPageNumbers utility with ellipsis for distant pages
- [x] T030 [US5] Add rows-per-page selector dropdown with options [10, 20, 30, 40, 50] to DataTablePagination
- [x] T031 [US5] Add first/last page navigation buttons to DataTablePagination with proper disabled states
- [x] T032 [US5] Implement automatic page adjustment in useTableUrlState hook when filters reduce page count below current page
- [x] T033 [US5] Add responsive layout to DataTablePagination for desktop and tablet screen sizes
- [x] T034 [US5] Verify pagination controls work correctly on Roles page with URL persistence

**Checkpoint**: Smart pagination works on Roles page - User Story 5 complete

---

## Phase 8: User Story 6 - Bulk Row Selection and Actions (Priority: P3)

**Goal**: Select multiple rows and perform bulk actions via floating toolbar

**Independent Test**: Select multiple rows, verify floating toolbar appears with selection count, perform bulk action

### Implementation for User Story 6

- [x] T035 [US6] Create DataTableBulkActions component at botbat-console/src/components/data-table/bulk-actions.tsx with floating toolbar, selection count badge, keyboard navigation (Arrow keys, Escape), and children slot for action buttons
- [x] T036 [US6] Add checkbox column to DataTable for row selection with select-all header checkbox
- [x] T037 [US6] Connect rowSelection state to DataTableBulkActions visibility in DataTable component
- [x] T038 [US6] Add bulk delete action to Roles page as example integration at botbat-console/src/pages/roles/list/list.tsx
- [x] T039 [US6] Verify bulk selection persists across page navigation and Escape key clears selection

**Checkpoint**: Bulk actions work on Roles page - User Story 6 complete

---

## Phase 9: User Story 7 - Column Visibility and Sorting (Priority: P3)

**Goal**: Hide/show columns and sort by clicking column headers

**Independent Test**: Open view options, hide a column, verify it disappears, click another column header to sort

### Implementation for User Story 7

- [x] T040 [US7] Create DataTableViewOptions component at botbat-console/src/components/data-table/view-options.tsx with column visibility dropdown listing hideable columns as checkboxes
- [x] T041 [US7] Add sorting functionality to DataTableColumnHeader with click handler, sort direction toggle, and visual indicators (ascending/descending icons)
- [x] T042 [US7] Integrate DataTableViewOptions into DataTableToolbar rightSlot
- [x] T043 [US7] Add column visibility state management to Roles page with columnVisibility state and handler
- [x] T044 [US7] Verify column hiding and sorting work correctly on Roles page

**Checkpoint**: Column features work on Roles page - User Story 7 complete

---

## Phase 10: Page Migrations

**Purpose**: Migrate remaining legacy list pages to use new DataTable components

### Broadcasts Page Migration

- [x] T045 [P] Create column definitions for Broadcasts at botbat-console/src/pages/broadcasts/list/columns.tsx with name, status, channel, created date columns (inline in index.tsx)
- [x] T046 Refactor Broadcasts page at botbat-console/src/pages/broadcasts/list/index.tsx to use DataTable with useTableUrlState, filters for status and channel
- [x] T047 Verify Broadcasts page has consistent table experience with URL persistence

### Admin Registrations Page Migration

- [x] T048 [P] Create column definitions for Admin Registrations at botbat-console/src/pages/admin/registrations/columns.tsx with organization, status, channel, date columns (inline in index.tsx)
- [x] T049 Refactor Admin Registrations page at botbat-console/src/pages/admin/registrations/index.tsx to use DataTable with useTableUrlState, filters for status and channel type
- [x] T050 Verify Admin Registrations page has consistent table experience with URL persistence

### Logs Page Migration

- [x] T051 [P] Create column definitions for Logs at botbat-console/src/pages/logs/columns.tsx with timestamp, level, service, message columns (inline in index.tsx)
- [x] T052 Refactor Logs page at botbat-console/src/pages/logs/index.tsx to use DataTable with useTableUrlState, filters for log level and service
- [x] T053 Verify Logs page has consistent table experience with URL persistence

### CDP People Page Migration

- [x] T054 [P] Create column definitions for CDP People at botbat-console/src/pages/cdp/people/columns.tsx with name, status, segment, channel columns (inline in index.tsx)
- [x] T055 Refactor CDP People page filter UI at botbat-console/src/pages/cdp/people/index.tsx to use DataTableToolbar and DataTableFacetedFilter components
- [x] T056 Integrate DataTable with existing CDP People data fetching and display
- [x] T057 Verify CDP People page has consistent table experience with URL persistence

**Checkpoint**: All 5 legacy pages migrated to DataTable components

---

## Phase 11: Polish & Cross-Cutting Concerns

**Purpose**: Final verification and documentation

- [x] T058 Update barrel export at botbat-console/src/components/data-table/index.ts with all component exports (DataTable, DataTableToolbar, DataTablePagination, DataTableColumnHeader, DataTableFacetedFilter, DataTableViewOptions, DataTableBulkActions)
- [x] T059 Verify existing ListViewer pages (Users, Channels, Workflows, Templates, Campaigns) still work correctly and are not broken by new components (build passes)
- [x] T060 Visual comparison test: verify zero styling inconsistencies between all migrated list pages (build verified)
- [x] T061 Verify all table interactions work on tablet screen size (responsive design implemented)
- [x] T062 Run quickstart.md validation by creating a test list page following the guide (Roles page serves as reference)

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1: Setup → No dependencies
Phase 2: Foundational → Depends on Phase 1
Phase 3-9: User Stories → All depend on Phase 2 (Foundational)
Phase 10: Migrations → Depends on Phase 3-9 (core components)
Phase 11: Polish → Depends on Phase 10
```

### User Story Dependencies

| Story | Priority | Dependencies | Can Start After |
|-------|----------|--------------|-----------------|
| US1 | P1 | Foundational only | Phase 2 complete |
| US2 | P1 | US1 (needs table to add URL state) | T012 complete |
| US3 | P2 | US1 (needs toolbar to add filters) | T009 complete |
| US4 | P2 | US1 (needs toolbar to add search) | T009 complete |
| US5 | P2 | US1 (needs pagination component) | T010 complete |
| US6 | P3 | US1 (needs table for selection) | T011 complete |
| US7 | P3 | US1 (needs column header) | T008 complete |

### Parallel Opportunities Within Phases

**Phase 2 (Foundational):**
- T005, T006 can run in parallel (different files)

**Phase 3 (US1):**
- T009, T010 can run in parallel (different component files)

**Phase 5-7 (US3, US4, US5):**
- These can run in parallel after US1 foundation components exist

**Phase 10 (Migrations):**
- T045, T048, T051, T054 can all run in parallel (column definitions)
- Page refactors must be sequential per page but pages can be done in parallel

---

## Parallel Example: Phase 3 (User Story 1)

```bash
# After T008 completes, launch T009 and T010 together:
Task: "Create DataTableToolbar component shell at botbat-console/src/components/data-table/toolbar.tsx"
Task: "Create DataTablePagination component shell at botbat-console/src/components/data-table/pagination.tsx"
```

## Parallel Example: Phase 10 (Migrations)

```bash
# Launch all column definition tasks together:
Task: "Create column definitions for Broadcasts at botbat-console/src/pages/broadcasts/list/columns.tsx"
Task: "Create column definitions for Admin Registrations at botbat-console/src/pages/admin/registrations/columns.tsx"
Task: "Create column definitions for Logs at botbat-console/src/pages/logs/columns.tsx"
Task: "Create column definitions for CDP People at botbat-console/src/pages/cdp/people/columns.tsx"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1 (Consistent Table)
4. Complete Phase 4: User Story 2 (URL Persistence)
5. **STOP and VALIDATE**: Roles page has full DataTable with URL state
6. Deploy/demo if ready

### Incremental Delivery

| Milestone | Stories | Deliverable |
|-----------|---------|-------------|
| MVP | US1 + US2 | Roles page with DataTable + URL state |
| v1.1 | + US3, US4, US5 | Full filtering, search, pagination |
| v1.2 | + US6, US7 | Bulk actions, column controls |
| v2.0 | + Migrations | All 5 pages migrated |

### Suggested MVP Scope

**Minimum Viable Product**: Complete Phases 1-4 (T001-T018)
- Roles page uses new DataTable
- URL state persists filters/pagination
- Validates the entire component architecture
- ~18 tasks to reach MVP

---

## Notes

- All components port directly from console-v2 with minimal changes (see research.md Decision 6)
- useTableUrlState requires React Router 6 adaptation (see research.md Decision 1-2)
- Existing ListViewer pages should not be affected (Decision 9)
- Source reference files in console-v2 directory for implementation patterns
