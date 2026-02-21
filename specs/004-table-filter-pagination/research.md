# Research: Table, Filter, Search & Pagination Migration

**Feature**: 004-table-filter-pagination  
**Date**: 2026-02-02

## Executive Summary

This research investigates how to port the TanStack React Table component system and URL state synchronization from console-v2 (which uses TanStack Router) to botbat-console (which uses React Router 6). The key challenge is adapting the `useTableUrlState` hook to work with React Router 6's `useSearchParams` instead of TanStack Router's built-in search param validation.

---

## Decision 1: URL State Management Approach

### Decision
Create a custom `useTableUrlState` hook that wraps React Router 6's `useSearchParams()` with Zod validation to replicate TanStack Router's type-safe search params behavior.

### Rationale
- React Router 6 does not have built-in search param validation like TanStack Router
- The existing `useTableUrlState` hook in console-v2 has minimal dependencies on TanStack Router
- Zod is already used in botbat-console (available via dependencies)
- This approach maintains the same API surface for table components

### Alternatives Considered

| Alternative | Why Rejected |
|-------------|--------------|
| Migrate to TanStack Router | Too disruptive; requires rewriting all routes in botbat-console |
| Use localStorage for state | Loses URL shareability requirement (P1 user story) |
| Use query-string library only | No type safety or validation, error-prone |
| React Query for state sync | Overkill for URL params, adds complexity |

### Implementation Pattern

```typescript
// hooks/use-table-url-state.ts
import { useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useMemo, useCallback, useRef } from 'react'

type ColumnFilterConfig = {
  columnId: string
  searchKey: string
  type: 'string' | 'array'
  serialize?: (value: unknown) => string | string[]
  deserialize?: (value: string | string[]) => unknown
}

type UseTableUrlStateParams = {
  pagination?: {
    pageKey?: string      // default: 'page'
    pageSizeKey?: string  // default: 'pageSize'
    defaultPage?: number  // default: 1
    defaultPageSize?: number // default: 10
  }
  globalFilter?: {
    enabled?: boolean     // default: true
    key?: string          // default: 'filter'
    trim?: boolean        // default: true
  }
  columnFilters?: ColumnFilterConfig[]
}
```

---

## Decision 2: Navigation Function Adaptation

### Decision
Create an adapter function that translates React Router 6's `setSearchParams` to match the `NavigateFn` signature expected by the ported components.

### Rationale
The console-v2 components expect a specific navigation signature:
```typescript
navigate({ search: (prev) => newSearchParams, replace?: boolean })
```

React Router 6 uses:
```typescript
setSearchParams(newParams) // or setSearchParams((prev) => newParams)
```

### Implementation Pattern

```typescript
// Adapter for React Router 6
function createTableNavigate(setSearchParams: SetURLSearchParams) {
  return (opts: { search: SearchRecord | ((prev: SearchRecord) => SearchRecord), replace?: boolean }) => {
    setSearchParams((prevParams) => {
      const prevObj = Object.fromEntries(prevParams.entries())
      const newSearch = typeof opts.search === 'function' 
        ? opts.search(prevObj) 
        : opts.search
      
      // Convert to URLSearchParams
      const result = new URLSearchParams()
      Object.entries(newSearch).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          value.forEach(v => result.append(key, String(v)))
        } else if (value !== undefined && value !== null && value !== '') {
          result.set(key, String(value))
        }
      })
      return result
    }, { replace: opts.replace })
  }
}
```

---

## Decision 3: Search Parameter Validation Strategy

### Decision
Use Zod schemas with `z.coerce` for type coercion from URL string parameters to proper TypeScript types.

### Rationale
- URL search params are always strings
- Need to convert to numbers (page, pageSize) and arrays (filter values)
- Zod's `.catch()` provides safe default values for invalid/missing params
- Matches the pattern used in console-v2 with TanStack Router

### Implementation Pattern

```typescript
// Schema pattern for table search params
const tableSearchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(1).catch(10),
  filter: z.string().optional().catch(''),
  status: z.preprocess(
    (val) => (typeof val === 'string' ? [val] : val),
    z.array(z.string()).catch([])
  ),
})
```

---

## Decision 4: Default Value Handling for Clean URLs

### Decision
Omit default values from URL query strings to maintain clean, shareable URLs.

### Rationale
- `?page=1&pageSize=10` is redundant when those are defaults
- Cleaner URLs are more professional and easier to share
- Matches the console-v2 behavior
- When reading, missing params default to expected values via Zod

### Implementation Pattern

```typescript
const DEFAULTS = { page: 1, pageSize: 10, filter: '', status: [] }

function setCleanParams(updates: Partial<typeof DEFAULTS>) {
  setSearchParams((prev) => {
    const result = new URLSearchParams()
    Object.entries(updates).forEach(([key, value]) => {
      const defaultValue = DEFAULTS[key]
      // Only include non-default values
      if (JSON.stringify(value) !== JSON.stringify(defaultValue)) {
        if (Array.isArray(value)) {
          value.forEach(v => result.append(key, v))
        } else {
          result.set(key, String(value))
        }
      }
    })
    return result
  })
}
```

---

## Decision 5: Debouncing Strategy

### Decision
Debounce URL updates by 300ms for search/filter input, but apply immediate updates for pagination and explicit filter selections.

### Rationale
- Prevents excessive URL history entries during typing
- Maintains responsive feel for deliberate actions (page clicks, filter selections)
- 300ms is industry-standard debounce for search inputs

### Implementation Pattern

```typescript
// In useTableUrlState hook
const debounceRef = useRef<NodeJS.Timeout>()

const syncToUrl = useCallback((updates, debounce = false) => {
  if (debounce) {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setParams(updates), 300)
  } else {
    setParams(updates)
  }
}, [setParams])
```

---

## Decision 6: Component Porting Strategy

### Decision
Port all data-table components as-is since they have no TanStack Router dependencies.

### Rationale
After analyzing the console-v2 components:
- `DataTablePagination` - Zero router dependencies
- `DataTableColumnHeader` - Zero router dependencies  
- `DataTableFacetedFilter` - Zero router dependencies
- `DataTableViewOptions` - Zero router dependencies
- `DataTableToolbar` - Zero router dependencies
- `DataTableBulkActions` - Zero router dependencies

All components only depend on the `table` object from `useReactTable()`.

### Files to Port Directly

| Source File | Target File |
|-------------|-------------|
| `console-v2/src/components/ui/table.tsx` | `botbat-console/src/components/ui/table.tsx` |
| `console-v2/src/components/data-table/pagination.tsx` | `botbat-console/src/components/data-table/pagination.tsx` |
| `console-v2/src/components/data-table/column-header.tsx` | `botbat-console/src/components/data-table/column-header.tsx` |
| `console-v2/src/components/data-table/faceted-filter.tsx` | `botbat-console/src/components/data-table/faceted-filter.tsx` |
| `console-v2/src/components/data-table/view-options.tsx` | `botbat-console/src/components/data-table/view-options.tsx` |
| `console-v2/src/components/data-table/toolbar.tsx` | `botbat-console/src/components/data-table/toolbar.tsx` |
| `console-v2/src/components/data-table/bulk-actions.tsx` | `botbat-console/src/components/data-table/bulk-actions.tsx` |

---

## Decision 7: TanStack React Table Version

### Decision
Install TanStack React Table v8.21.3 (matching console-v2) in botbat-console.

### Rationale
- Proven to work with the component patterns in console-v2
- Headless library with no routing dependencies
- Well-documented migration path
- Active maintenance and community support

### Dependencies to Add

```json
{
  "@tanstack/react-table": "^8.21.3"
}
```

Note: React 18.2.0 is compatible with TanStack Table v8.

---

## Decision 8: Utility Functions

### Decision
Port the `getPageNumbers()` utility function to support smart pagination display.

### Rationale
This function generates the page number array with ellipsis for large page counts:
- [1, 2, 3, 4, 5] for small counts
- [1, 2, 3, 4, '...', 10] near beginning
- [1, '...', 7, 8, 9, 10] near end
- [1, '...', 4, 5, 6, '...', 10] in middle

### Implementation Pattern

```typescript
export function getPageNumbers(currentPage: number, totalPages: number): (number | '...')[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  
  if (currentPage <= 3) {
    return [1, 2, 3, 4, '...', totalPages]
  }
  
  if (currentPage >= totalPages - 2) {
    return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  }
  
  return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages]
}
```

---

## Decision 9: Existing ListViewer Compatibility

### Decision
Keep the existing `ListViewer` component functional but gradually migrate pages to use the new `DataTable` components.

### Rationale
- Some pages (Users, Channels, Workflows, Templates, Campaigns) already use `ListViewer`
- Wholesale replacement is risky and time-consuming
- Parallel systems allow gradual migration
- Can deprecate `ListViewer` once all pages are migrated

### Migration Path
1. Create new `DataTable` component system (independent)
2. Migrate legacy pages first (Roles, Broadcasts, Admin Registrations, Logs, CDP People)
3. Optionally migrate ListViewer pages in a future iteration
4. Keep ListViewer until all migrations complete

---

## Decision 10: TypeScript Type Extensions

### Decision
Port the TanStack Table type extensions for column metadata.

### Rationale
The console-v2 extends `ColumnMeta` interface for custom styling:

```typescript
// tanstack-table.d.ts
import '@tanstack/react-table'

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    className?: string   // Applied to both th and td
    tdClassName?: string // Applied only to td
    thClassName?: string // Applied only to th
  }
}
```

This allows per-column styling without prop drilling.

---

## Technical Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| React Router 6 URL sync issues | Medium | High | Comprehensive unit tests for useTableUrlState |
| Breaking existing ListViewer pages | Low | High | Keep ListViewer untouched initially |
| Performance with large datasets | Medium | Medium | Server-side pagination for 100+ rows |
| Browser history pollution | Medium | Low | Debounce URL updates, use `replace` for filters |
| Style conflicts with existing components | Low | Medium | Use isolated component directory, test visually |

---

## Research Sources

- console-v2 codebase exploration
- TanStack React Table documentation v8
- React Router 6 documentation (useSearchParams)
- Zod documentation (coerce, preprocess)
- botbat-console package.json analysis
