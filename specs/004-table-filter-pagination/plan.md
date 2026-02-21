# Implementation Plan: Table, Filter, Search & Pagination Migration

**Branch**: `004-table-filter-pagination` | **Date**: 2026-02-02 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-table-filter-pagination/spec.md`

## Summary

Migrate the unified table, filter, search, and pagination patterns from console-v2 to botbat-console. This involves porting the TanStack React Table-based DataTable component system, the useTableUrlState hook for URL state synchronization, and refactoring all existing list pages (Roles, Broadcasts, Admin Registrations, Logs, CDP People) to use the new standardized components while ensuring compatibility with existing ListViewer-based pages.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode) with React 18.2.0  
**Primary Dependencies**: 
- Source (console-v2): TanStack React Table 8.21.3, TanStack React Router 1.141.2, Zustand 5.0.9, Zod 4.2.0
- Target (botbat-console): React Router 6.4.5, MobX 6.12.0, Radix UI components, Tailwind CSS 3.4.13
**Storage**: N/A (API-driven, no local storage changes)  
**Testing**: Vitest 2.1.1  
**Target Platform**: Web browser (modern browsers, desktop and tablet)
**Project Type**: web (frontend application)  
**Performance Goals**: <500ms filter response time, support 100+ filter options with search  
**Constraints**: Must maintain compatibility with existing ListViewer pages, existing React Router 6 (not TanStack Router)  
**Scale/Scope**: 10 list pages to migrate/update, ~15 new components to create

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The constitution template is not configured with specific project rules. Proceeding with general best practices:

- [x] **Reusability**: Components are designed as a reusable library (data-table components)
- [x] **Testing**: Test approach defined (Vitest for unit/integration tests)
- [x] **Simplicity**: Migration uses proven patterns from console-v2, no over-engineering
- [x] **Documentation**: Quickstart guide will be generated for component usage

## Project Structure

### Documentation (this feature)

```text
specs/004-table-filter-pagination/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (component interfaces)
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)

```text
botbat-console/
├── src/
│   ├── components/
│   │   ├── ui/
│   │   │   └── table.tsx              # Base table primitives (NEW)
│   │   └── data-table/
│   │       ├── index.ts               # Barrel export (NEW)
│   │       ├── data-table.tsx         # Main DataTable component (NEW)
│   │       ├── toolbar.tsx            # Search + filter toolbar (NEW)
│   │       ├── pagination.tsx         # Smart pagination (NEW)
│   │       ├── column-header.tsx      # Sortable column header (NEW)
│   │       ├── faceted-filter.tsx     # Multi-select filter (NEW)
│   │       ├── view-options.tsx       # Column visibility toggle (NEW)
│   │       └── bulk-actions.tsx       # Row selection actions (NEW)
│   ├── hooks/
│   │   └── use-table-url-state.ts     # URL state sync hook (NEW)
│   ├── lib/
│   │   └── utils.ts                   # Add getPageNumbers utility (MODIFY)
│   └── pages/
│       ├── roles/list/list.tsx        # Refactor to DataTable (MODIFY)
│       ├── broadcasts/list/index.tsx  # Refactor to DataTable (MODIFY)
│       ├── admin/registrations/       # Refactor to DataTable (MODIFY)
│       ├── logs/index.tsx             # Refactor to DataTable (MODIFY)
│       └── cdp/people/index.tsx       # Refactor filters (MODIFY)
└── tests/
    ├── components/
    │   └── data-table/                # Component tests (NEW)
    └── hooks/
        └── use-table-url-state.test.ts # Hook tests (NEW)
```

**Structure Decision**: Web application with shared component library. New data-table components go in `src/components/data-table/`, hook in `src/hooks/`, and each list page is refactored in place.

## Complexity Tracking

No constitution violations identified. The migration follows established patterns from console-v2 and uses proven libraries.
