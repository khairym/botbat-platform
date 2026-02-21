/**
 * Component Interface Contracts
 * Feature: 004-table-filter-pagination
 *
 * These TypeScript interfaces define the contracts for all DataTable
 * components being migrated from console-v2 to botbat-console.
 */

import type { ReactNode } from 'react'
import type {
  Table,
  Column,
  ColumnDef,
  OnChangeFn,
  PaginationState,
  ColumnFiltersState,
  SortingState,
  RowSelectionState,
  VisibilityState,
} from '@tanstack/react-table'

// =============================================================================
// URL State Hook Contracts
// =============================================================================

/**
 * Configuration for a column filter that syncs with URL
 */
export interface ColumnFilterConfig {
  /** TanStack Table column ID */
  columnId: string
  /** URL query parameter name */
  searchKey: string
  /** Whether this filter accepts single or multiple values */
  type: 'string' | 'array'
  /** Custom serializer for URL encoding */
  serialize?: (value: unknown) => string | string[]
  /** Custom deserializer for URL decoding */
  deserialize?: (value: string | string[]) => unknown
}

/**
 * Configuration options for useTableUrlState hook
 */
export interface UseTableUrlStateParams {
  /** Pagination URL sync configuration */
  pagination?: {
    /** URL param name for page number (default: 'page') */
    pageKey?: string
    /** URL param name for page size (default: 'pageSize') */
    pageSizeKey?: string
    /** Default page number when not in URL (default: 1) */
    defaultPage?: number
    /** Default page size when not in URL (default: 10) */
    defaultPageSize?: number
  }
  /** Global filter URL sync configuration */
  globalFilter?: {
    /** Whether to enable global filter (default: true) */
    enabled?: boolean
    /** URL param name for global filter (default: 'filter') */
    key?: string
    /** Whether to trim whitespace (default: true) */
    trim?: boolean
  }
  /** Column-specific filter configurations */
  columnFilters?: ColumnFilterConfig[]
}

/**
 * Return value from useTableUrlState hook
 */
export interface UseTableUrlStateReturn {
  // Pagination state and handler
  pagination: PaginationState
  onPaginationChange: OnChangeFn<PaginationState>

  // Column filters state and handler
  columnFilters: ColumnFiltersState
  onColumnFiltersChange: OnChangeFn<ColumnFiltersState>

  // Global filter state and handler
  globalFilter: string
  onGlobalFilterChange: OnChangeFn<string>

  /**
   * Ensures current page is within valid range after filter changes
   * @param pageCount - Total number of pages
   * @param opts.navigate - Whether to navigate if adjustment needed (default: true)
   */
  ensurePageInRange: (pageCount: number, opts?: { navigate?: boolean }) => void

  /**
   * Resets all filters and pagination to default values
   */
  resetFilters: () => void
}

// =============================================================================
// Filter Option Contracts
// =============================================================================

/**
 * A selectable option in a faceted filter
 */
export interface FilterOption {
  /** Display text for the option */
  label: string
  /** Value to use when filtering */
  value: string
  /** Optional icon component */
  icon?: React.ComponentType<{ className?: string }>
}

// =============================================================================
// DataTable Component Contracts
// =============================================================================

/**
 * Props for DataTableToolbar component
 * Provides search input and filter controls
 */
export interface DataTableToolbarProps<TData> {
  /** TanStack Table instance */
  table: Table<TData>
  /** Placeholder text for search input (default: "Search...") */
  searchPlaceholder?: string
  /** Column ID for per-column search; omit for global search */
  searchKey?: string
  /** Filter configurations for faceted filters */
  filters?: Array<{
    /** Column ID to filter */
    columnId: string
    /** Display title for filter button */
    title: string
    /** Available filter options */
    options: FilterOption[]
  }>
  /** Custom content to render before search input */
  leftSlot?: ReactNode
  /** Custom content to render after filters */
  rightSlot?: ReactNode
}

/**
 * Props for DataTablePagination component
 * Provides page navigation and page size controls
 */
export interface DataTablePaginationProps<TData> {
  /** TanStack Table instance */
  table: Table<TData>
  /** Additional CSS classes */
  className?: string
  /** Available page size options (default: [10, 20, 30, 40, 50]) */
  pageSizeOptions?: number[]
  /** Whether to show individual page number buttons (default: true) */
  showPageNumbers?: boolean
  /** Whether to show first/last page buttons (default: true) */
  showFirstLast?: boolean
}

/**
 * Props for DataTableFacetedFilter component
 * Multi-select dropdown filter for a specific column
 */
export interface DataTableFacetedFilterProps<TData, TValue> {
  /** TanStack Table column instance */
  column: Column<TData, TValue>
  /** Display title for the filter button */
  title: string
  /** Available filter options */
  options: FilterOption[]
}

/**
 * Props for DataTableColumnHeader component
 * Sortable column header with dropdown menu
 */
export interface DataTableColumnHeaderProps<TData, TValue> {
  /** TanStack Table column instance */
  column: Column<TData, TValue>
  /** Header display text */
  title: string
  /** Additional CSS classes */
  className?: string
}

/**
 * Props for DataTableViewOptions component
 * Column visibility toggle dropdown
 */
export interface DataTableViewOptionsProps<TData> {
  /** TanStack Table instance */
  table: Table<TData>
  /** Additional CSS classes */
  className?: string
}

/**
 * Props for DataTableBulkActions component
 * Floating action bar for selected rows
 */
export interface DataTableBulkActionsProps<TData> {
  /** TanStack Table instance */
  table: Table<TData>
  /** Singular entity name for display (e.g., "user", "campaign") */
  entityName: string
  /** Action buttons/menu items to render */
  children: ReactNode
}

// =============================================================================
// Column Meta Extension Contract
// =============================================================================

/**
 * Extended column metadata for custom styling
 * This extends TanStack Table's ColumnMeta interface
 */
export interface DataTableColumnMeta {
  /** CSS class applied to both th and td */
  className?: string
  /** CSS class applied only to th (header) */
  thClassName?: string
  /** CSS class applied only to td (cell) */
  tdClassName?: string
}

// =============================================================================
// Type Augmentation for TanStack Table
// =============================================================================

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends unknown, TValue> extends DataTableColumnMeta {}
}
