# Quickstart: DataTable Components

**Feature**: 004-table-filter-pagination  
**Date**: 2026-02-02

## Overview

This guide shows how to create a new list page using the DataTable component system migrated from console-v2.

## Prerequisites

Ensure the following dependencies are installed:

```bash
npm install @tanstack/react-table
```

## Basic Usage

### Step 1: Define Your Columns

```tsx
// pages/my-items/columns.tsx
import type { ColumnDef } from '@tanstack/react-table'
import { Checkbox } from '@/components/ui/checkbox'
import { DataTableColumnHeader } from '@/components/data-table'

export type Item = {
  id: string
  name: string
  status: 'active' | 'inactive' | 'pending'
  createdAt: Date
}

export const columns: ColumnDef<Item>[] = [
  // Selection checkbox column
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected()}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  // Data columns
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Name" />
    ),
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created" />
    ),
    cell: ({ row }) => new Date(row.getValue('createdAt')).toLocaleDateString(),
  },
]
```

### Step 2: Create the Table Component

```tsx
// pages/my-items/items-table.tsx
import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  flexRender,
  type SortingState,
  type VisibilityState,
  type RowSelectionState,
} from '@tanstack/react-table'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DataTableToolbar,
  DataTablePagination,
  DataTableBulkActions,
} from '@/components/data-table'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { columns, type Item } from './columns'

interface ItemsTableProps {
  data: Item[]
}

// Filter options for the status column
const statusOptions = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Pending', value: 'pending' },
]

export function ItemsTable({ data }: ItemsTableProps) {
  // Local UI state (not in URL)
  const [sorting, setSorting] = useState<SortingState>([])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})

  // URL-synced state
  const {
    pagination,
    onPaginationChange,
    columnFilters,
    onColumnFiltersChange,
    globalFilter,
    onGlobalFilterChange,
    ensurePageInRange,
  } = useTableUrlState({
    pagination: { defaultPage: 1, defaultPageSize: 10 },
    globalFilter: { enabled: false }, // Using column-specific search
    columnFilters: [
      { columnId: 'name', searchKey: 'name', type: 'string' },
      { columnId: 'status', searchKey: 'status', type: 'array' },
    ],
  })

  // Create table instance
  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      pagination,
      rowSelection,
      columnFilters,
      columnVisibility,
    },
    enableRowSelection: true,
    onSortingChange: setSorting,
    onPaginationChange,
    onRowSelectionChange: setRowSelection,
    onColumnFiltersChange,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  // Ensure page is valid after filtering
  useEffect(() => {
    ensurePageInRange(table.getPageCount())
  }, [table, ensurePageInRange])

  return (
    <div className="space-y-4">
      {/* Toolbar with search and filters */}
      <DataTableToolbar
        table={table}
        searchKey="name"
        searchPlaceholder="Search by name..."
        filters={[
          {
            columnId: 'status',
            title: 'Status',
            options: statusOptions,
          },
        ]}
      />

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <DataTablePagination table={table} />

      {/* Bulk actions (shown when rows selected) */}
      <DataTableBulkActions table={table} entityName="item">
        <button onClick={() => console.log('Delete selected')}>
          Delete Selected
        </button>
      </DataTableBulkActions>
    </div>
  )
}
```

### Step 3: Create the Page Component

```tsx
// pages/my-items/index.tsx
import { PageHeader } from '@/components/shared/PageHeader'
import { ItemsTable } from './items-table'
import { useItems } from './use-items' // Your data fetching hook

export function ItemsPage() {
  const { data, isLoading, error } = useItems()

  if (isLoading) return <div>Loading...</div>
  if (error) return <div>Error loading items</div>

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Items"
        description="Manage your items"
      />
      <ItemsTable data={data ?? []} />
    </div>
  )
}
```

## URL State Synchronization

The table state is automatically synced to URL parameters:

| State | URL Parameter | Example |
|-------|---------------|---------|
| Page number | `page` | `?page=2` |
| Page size | `pageSize` | `?pageSize=20` |
| Name search | `name` | `?name=test` |
| Status filter | `status` | `?status=active&status=pending` |

**Clean URLs**: Default values are omitted. `?page=1&pageSize=10` becomes just `/items`.

## Adding Filters

### Single-Value Filter (Text Search)

```tsx
// In useTableUrlState config
columnFilters: [
  { columnId: 'name', searchKey: 'name', type: 'string' },
]

// In DataTableToolbar
<DataTableToolbar
  table={table}
  searchKey="name"  // Enables column-specific search
/>
```

### Multi-Value Filter (Faceted)

```tsx
// In useTableUrlState config
columnFilters: [
  { columnId: 'status', searchKey: 'status', type: 'array' },
]

// In DataTableToolbar
<DataTableToolbar
  table={table}
  filters={[
    {
      columnId: 'status',
      title: 'Status',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ],
    },
  ]}
/>
```

### Global Search (All Columns)

```tsx
// In useTableUrlState config
globalFilter: { enabled: true, key: 'q' }

// In useReactTable
globalFilterFn: (row, columnId, filterValue) => {
  const search = String(filterValue).toLowerCase()
  return ['name', 'email'].some(key => 
    String(row.getValue(key)).toLowerCase().includes(search)
  )
}

// In DataTableToolbar - omit searchKey for global search
<DataTableToolbar table={table} searchPlaceholder="Search all..." />
```

## Bulk Actions

```tsx
<DataTableBulkActions table={table} entityName="item">
  <Button variant="destructive" onClick={handleDeleteSelected}>
    <Trash className="mr-2 h-4 w-4" />
    Delete
  </Button>
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="outline">
        More Actions
        <ChevronDown className="ml-2 h-4 w-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuItem onClick={handleExport}>Export</DropdownMenuItem>
      <DropdownMenuItem onClick={handleArchive}>Archive</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</DataTableBulkActions>
```

Access selected rows:
```tsx
const selectedRows = table.getFilteredSelectedRowModel().rows
const selectedIds = selectedRows.map(row => row.original.id)
```

## Column Visibility

```tsx
// Include ViewOptions in toolbar
<DataTableToolbar table={table} ... />

// Or render separately
import { DataTableViewOptions } from '@/components/data-table'
<DataTableViewOptions table={table} />

// Make columns non-hideable
{
  accessorKey: 'name',
  enableHiding: false, // Cannot be hidden
}
```

## Custom Column Styling

Use the `meta` property for per-column CSS:

```tsx
{
  accessorKey: 'status',
  meta: {
    className: 'w-[100px]',      // Both th and td
    thClassName: 'text-center',  // Header only
    tdClassName: 'font-mono',    // Cell only
  },
}
```

## Server-Side Pagination

For large datasets, use server-side pagination:

```tsx
// Disable client-side pagination
const table = useReactTable({
  data,
  columns,
  pageCount: serverPageCount, // From API
  manualPagination: true,     // Disable client-side
  onPaginationChange,
  // Don't include getPaginationRowModel
})

// Fetch data when pagination changes
useEffect(() => {
  fetchData({ page: pagination.pageIndex + 1, limit: pagination.pageSize })
}, [pagination])
```

## Component Reference

| Component | Purpose |
|-----------|---------|
| `DataTableToolbar` | Search input + filter buttons + view options |
| `DataTablePagination` | Page navigation + page size selector |
| `DataTableColumnHeader` | Sortable column header with dropdown |
| `DataTableFacetedFilter` | Multi-select filter popover |
| `DataTableViewOptions` | Column visibility toggle |
| `DataTableBulkActions` | Floating action bar for selected rows |
| `useTableUrlState` | URL state synchronization hook |
