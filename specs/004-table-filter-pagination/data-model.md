# Data Model: Table, Filter, Search & Pagination Migration

**Feature**: 004-table-filter-pagination  
**Date**: 2026-02-02

## Overview

This feature is primarily a frontend component migration with no backend data model changes. The "entities" defined here are TypeScript interfaces and types that define the component contracts.

---

## Core Type Definitions

### TableState

The combined state object for a data table, synchronized with URL parameters.

```typescript
interface TableState<TData> {
  // URL-synced state
  pagination: PaginationState
  columnFilters: ColumnFiltersState
  globalFilter: string
  
  // Local-only state (not in URL)
  sorting: SortingState
  rowSelection: RowSelectionState
  columnVisibility: VisibilityState
}

interface PaginationState {
  pageIndex: number  // 0-based internally, 1-based in URL
  pageSize: number   // 10, 20, 30, 40, or 50
}

type ColumnFiltersState = Array<{
  id: string         // Column accessor key
  value: unknown     // Filter value (string or string[])
}>

type SortingState = Array<{
  id: string         // Column accessor key
  desc: boolean      // true = descending, false = ascending
}>

type RowSelectionState = Record<string, boolean>  // rowId -> selected

type VisibilityState = Record<string, boolean>    // columnId -> visible
```

---

### ColumnDefinition

Configuration for a single table column.

```typescript
interface ColumnDefinition<TData, TValue = unknown> {
  // Required
  accessorKey?: keyof TData           // Property to access
  accessorFn?: (row: TData) => TValue // Custom accessor function
  id?: string                         // Unique column identifier
  
  // Header
  header: string | ((props: HeaderContext) => ReactNode)
  
  // Cell rendering
  cell?: (props: CellContext<TData, TValue>) => ReactNode
  
  // Filtering
  filterFn?: FilterFn<TData>         // Custom filter function
  enableColumnFilter?: boolean       // Default: true
  
  // Sorting
  enableSorting?: boolean            // Default: true
  sortingFn?: SortingFn<TData>       // Custom sort function
  
  // Visibility
  enableHiding?: boolean             // Default: true
  
  // Metadata (custom extension)
  meta?: {
    className?: string     // Applied to th and td
    thClassName?: string   // Applied to th only
    tdClassName?: string   // Applied to td only
  }
}
```

---

### FilterOption

A selectable value in a faceted filter dropdown.

```typescript
interface FilterOption {
  label: string                      // Display text
  value: string                      // Filter value to apply
  icon?: React.ComponentType<{ className?: string }>  // Optional icon
}

// Runtime representation includes facet count
interface FilterOptionWithCount extends FilterOption {
  count: number  // Number of rows matching this value
}
```

---

### URLSearchConfig

Configuration for URL state synchronization.

```typescript
interface ColumnFilterConfig {
  columnId: string                   // TanStack Table column ID
  searchKey: string                  // URL parameter name
  type: 'string' | 'array'           // Single value or multi-select
  serialize?: (value: unknown) => string | string[]
  deserialize?: (value: string | string[]) => unknown
}

interface UseTableUrlStateParams {
  pagination?: {
    pageKey?: string                 // Default: 'page'
    pageSizeKey?: string             // Default: 'pageSize'
    defaultPage?: number             // Default: 1
    defaultPageSize?: number         // Default: 10
  }
  globalFilter?: {
    enabled?: boolean                // Default: true
    key?: string                     // Default: 'filter'
    trim?: boolean                   // Default: true
  }
  columnFilters?: ColumnFilterConfig[]
}

interface UseTableUrlStateReturn {
  // Pagination
  pagination: PaginationState
  onPaginationChange: OnChangeFn<PaginationState>
  
  // Filtering
  columnFilters: ColumnFiltersState
  onColumnFiltersChange: OnChangeFn<ColumnFiltersState>
  
  // Global filter
  globalFilter: string
  onGlobalFilterChange: OnChangeFn<string>
  
  // Helpers
  ensurePageInRange: (pageCount: number, opts?: { navigate?: boolean }) => void
  resetFilters: () => void
}
```

---

## Component Props Interfaces

### DataTableToolbar

```typescript
interface DataTableToolbarProps<TData> {
  table: Table<TData>
  
  // Search configuration
  searchPlaceholder?: string         // Default: "Search..."
  searchKey?: string                 // Column ID for per-column search (omit for global)
  
  // Filter configuration
  filters?: Array<{
    columnId: string                 // TanStack Table column ID
    title: string                    // Filter button label
    options: FilterOption[]          // Available filter values
  }>
  
  // Optional slots
  leftSlot?: ReactNode               // Custom content before search
  rightSlot?: ReactNode              // Custom content after filters
}
```

### DataTablePagination

```typescript
interface DataTablePaginationProps<TData> {
  table: Table<TData>
  className?: string
  
  // Optional configuration
  pageSizeOptions?: number[]         // Default: [10, 20, 30, 40, 50]
  showPageNumbers?: boolean          // Default: true
  showFirstLast?: boolean            // Default: true
}
```

### DataTableFacetedFilter

```typescript
interface DataTableFacetedFilterProps<TData, TValue> {
  column: Column<TData, TValue>      // TanStack Table column instance
  title: string                      // Filter button label
  options: FilterOption[]            // Available filter values
}
```

### DataTableColumnHeader

```typescript
interface DataTableColumnHeaderProps<TData, TValue> {
  column: Column<TData, TValue>      // TanStack Table column instance
  title: string                      // Header text
  className?: string
}
```

### DataTableViewOptions

```typescript
interface DataTableViewOptionsProps<TData> {
  table: Table<TData>
  className?: string
}
```

### DataTableBulkActions

```typescript
interface DataTableBulkActionsProps<TData> {
  table: Table<TData>
  entityName: string                 // e.g., "user", "campaign"
  children: ReactNode                // Action buttons/items
}
```

---

## State Transitions

### URL Parameter Updates

```
User Action          → State Change           → URL Effect
─────────────────────────────────────────────────────────────
Type in search       → globalFilter updates   → ?filter=value (debounced)
Select filter value  → columnFilters updates  → ?status=active&status=pending
Change page          → pagination.pageIndex   → ?page=3
Change page size     → pagination.pageSize    → ?pageSize=20
Clear all filters    → reset state            → URL params removed
```

### Page Validation Flow

```
Filter Change
    ↓
Total rows decrease
    ↓
Page count changes
    ↓
ensurePageInRange() called
    ↓
If currentPage > pageCount:
    Navigate to last valid page
```

---

## Validation Rules

### URL Parameters

| Parameter | Type | Validation | Default |
|-----------|------|------------|---------|
| `page` | number | `z.coerce.number().int().min(1)` | 1 |
| `pageSize` | number | `z.coerce.number().int().oneOf([10,20,30,40,50])` | 10 |
| `filter` | string | `z.string().optional()` | '' |
| `{filterKey}` | string[] | `z.array(z.string()).optional()` | [] |

### Column Filter Values

- Status filters: Enum values from predefined status list
- Role filters: Enum values from role list
- Free-text search: Any string, trimmed

---

## Relationships

```
┌─────────────────────────────────────────────────────────────┐
│                         Page Component                       │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                   useTableUrlState                     │  │
│  │  - Reads URL params                                    │  │
│  │  - Validates with Zod                                  │  │
│  │  - Provides state + handlers                           │  │
│  └───────────────────────────────────────────────────────┘  │
│                            ↓                                 │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                    useReactTable                       │  │
│  │  - Receives state from hook                            │  │
│  │  - Provides table instance                             │  │
│  └───────────────────────────────────────────────────────┘  │
│                            ↓                                 │
│  ┌─────────────────────────────────────────────────────────┐│
│  │              DataTable Component Tree                    ││
│  │  ┌─────────────────┐  ┌──────────────────────┐          ││
│  │  │ DataTableToolbar │  │ DataTableViewOptions │          ││
│  │  └─────────────────┘  └──────────────────────┘          ││
│  │           ↓                                              ││
│  │  ┌─────────────────────────────────────────────┐        ││
│  │  │                  <Table>                     │        ││
│  │  │  ┌─────────────────────────────────────┐    │        ││
│  │  │  │ DataTableColumnHeader (per column)  │    │        ││
│  │  │  └─────────────────────────────────────┘    │        ││
│  │  │  ┌─────────────────────────────────────┐    │        ││
│  │  │  │ Table rows with cells               │    │        ││
│  │  │  └─────────────────────────────────────┘    │        ││
│  │  └─────────────────────────────────────────────┘        ││
│  │           ↓                                              ││
│  │  ┌──────────────────────────────────────────────┐       ││
│  │  │         DataTablePagination                   │       ││
│  │  └──────────────────────────────────────────────┘       ││
│  │           ↓                                              ││
│  │  ┌──────────────────────────────────────────────┐       ││
│  │  │    DataTableBulkActions (when selected)      │       ││
│  │  └──────────────────────────────────────────────┘       ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```
