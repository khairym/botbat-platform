# Feature Specification: Table, Filter, Search & Pagination Migration

**Feature Branch**: `004-table-filter-pagination`  
**Created**: 2026-02-02  
**Status**: Draft  
**Input**: User description: "copy how tables and their filters and search pagination is done in console-v2 in botbat-console and make sure that we refactor all the list pages we have"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consistent Table Experience Across All List Pages (Priority: P1)

As a botbat-console user, I want all list pages to have a consistent, modern table experience with unified filtering, search, and pagination so that I can efficiently navigate and manage data without learning different interfaces for each section of the application.

**Why this priority**: This is the core value proposition - users currently experience inconsistent interfaces across different list pages. A unified experience reduces cognitive load and improves productivity.

**Independent Test**: Can be fully tested by navigating through any refactored list page (e.g., Roles, Broadcasts) and verifying the table displays data with working search, filters, and pagination controls identical to the console-v2 pattern.

**Acceptance Scenarios**:

1. **Given** I am on any list page in botbat-console, **When** I view the page, **Then** I see a consistent table layout with standardized header, toolbar, table body, and pagination footer matching the console-v2 design system.
2. **Given** I am viewing a list page, **When** I interact with search, filters, or pagination, **Then** the controls behave identically across all list pages in the application.
3. **Given** I have used one list page, **When** I navigate to a different list page, **Then** I can immediately use all controls without needing to learn new interaction patterns.

---

### User Story 2 - URL-Persisted Table State (Priority: P1)

As a user working with filtered and paginated data, I want my current table state (search query, active filters, current page) to be reflected in the URL so that I can share specific views with colleagues, bookmark filtered views, and maintain my context when refreshing the page.

**Why this priority**: URL persistence is critical for collaboration and workflow efficiency. Users frequently need to share specific filtered views and losing state on page refresh causes frustration.

**Independent Test**: Can be tested by applying filters/search on a list page, copying the URL, opening it in a new browser tab, and verifying the exact same filtered view appears.

**Acceptance Scenarios**:

1. **Given** I am on a list page, **When** I apply filters, search terms, or navigate to a specific page, **Then** the URL updates to reflect my current table state.
2. **Given** I have a URL with table state parameters, **When** I paste it into a new browser tab, **Then** the list page loads with the exact same filters, search, and page position.
3. **Given** I am viewing a filtered list, **When** I refresh the browser, **Then** my filters, search query, and page position are preserved.
4. **Given** I share a URL with a colleague, **When** they open the link, **Then** they see the same filtered view I intended to share.

---

### User Story 3 - Advanced Multi-Select Faceted Filtering (Priority: P2)

As a user managing large datasets, I want to apply multiple filter values simultaneously (e.g., filter by multiple statuses or roles at once) so that I can quickly narrow down data to exactly what I need without multiple filter operations.

**Why this priority**: Multi-select filtering significantly improves efficiency when dealing with complex filtering needs. Current botbat-console has limited filter capabilities compared to console-v2.

**Independent Test**: Can be tested by opening a filter dropdown, selecting multiple values (e.g., "Active" AND "Pending" status), and verifying the table shows rows matching any of the selected values.

**Acceptance Scenarios**:

1. **Given** I am viewing a list with filterable columns, **When** I open a faceted filter, **Then** I can select multiple values from a searchable list of options.
2. **Given** I have selected multiple filter values, **When** I view the table, **Then** I see all rows that match ANY of my selected values (OR logic within a filter).
3. **Given** I have multiple filters active, **When** I view the results, **Then** I see rows that match ALL filter criteria (AND logic between different filters).
4. **Given** I have multiple filter values selected, **When** I click a "Clear filters" button, **Then** all filters are reset and I see the full unfiltered dataset.

---

### User Story 4 - Responsive Search with Instant Feedback (Priority: P2)

As a user searching for specific items in a list, I want search to provide immediate visual feedback and work consistently whether searching a specific column or across all visible data so that I can quickly find what I'm looking for.

**Why this priority**: Search is a primary navigation mechanism. Fast, responsive search with clear feedback improves user experience and productivity.

**Independent Test**: Can be tested by typing in the search field and observing that results update as you type (with appropriate debouncing) and the search term is highlighted or clearly indicated.

**Acceptance Scenarios**:

1. **Given** I am on a list page with a search field, **When** I type a search query, **Then** the table filters to show matching results within a reasonable response time.
2. **Given** I am searching, **When** I type, **Then** the search is debounced to prevent excessive filtering on every keystroke.
3. **Given** I have entered a search query, **When** results are displayed, **Then** I can clearly see what column or fields are being searched.
4. **Given** I have a search query active, **When** I clear the search field, **Then** the full dataset is immediately restored.

---

### User Story 5 - Smart Pagination with Page Size Control (Priority: P2)

As a user browsing large datasets, I want intuitive pagination controls with the ability to change how many items I see per page and quick navigation to any page so that I can efficiently browse through data regardless of dataset size.

**Why this priority**: Good pagination is essential for usability with large datasets. Smart pagination (showing relevant page numbers with ellipsis) prevents overwhelming users while maintaining navigability.

**Independent Test**: Can be tested by loading a list with 100+ items, changing page size from 10 to 50, navigating to page 5, and verifying all controls work correctly.

**Acceptance Scenarios**:

1. **Given** I am viewing a paginated list, **When** I look at the pagination controls, **Then** I see the current page, total pages, and smart page number buttons that adapt based on my position (showing ellipsis for distant pages).
2. **Given** I am on a list page, **When** I change the rows per page selector, **Then** the table immediately updates to show the new number of rows and pagination adjusts accordingly.
3. **Given** I am on page 5 of 10, **When** I look at page numbers, **Then** I see a smart display like [1] [...] [4] [5] [6] [...] [10] allowing quick jumps.
4. **Given** I am on the first page, **When** I look at pagination controls, **Then** the "Previous" and "First page" buttons are appropriately disabled.
5. **Given** I change filters that reduce results to fewer than one page, **When** I was previously on page 3, **Then** pagination automatically adjusts to show page 1.

---

### User Story 6 - Bulk Row Selection and Actions (Priority: P3)

As a user managing multiple items, I want to select multiple rows and perform bulk actions on them so that I can efficiently manage data without repeating the same action for each item individually.

**Why this priority**: Bulk actions significantly improve efficiency for administrative tasks but are a secondary concern after basic table functionality is working.

**Independent Test**: Can be tested by selecting multiple rows via checkboxes, observing the bulk action toolbar appears with selection count, and verifying bulk actions apply to all selected rows.

**Acceptance Scenarios**:

1. **Given** I am viewing a list with selectable rows, **When** I click the header checkbox, **Then** all visible rows are selected/deselected.
2. **Given** I have selected one or more rows, **When** I look at the interface, **Then** I see a floating action toolbar showing the count of selected items and available bulk actions.
3. **Given** I have rows selected, **When** I perform a bulk action, **Then** the action applies to all selected rows and provides appropriate feedback.
4. **Given** I have rows selected across multiple pages, **When** I navigate to a different page, **Then** my selections are preserved and the selection count remains accurate.
5. **Given** I have rows selected, **When** I press Escape, **Then** all selections are cleared.

---

### User Story 7 - Column Visibility and Sorting Control (Priority: P3)

As a user with specific data viewing needs, I want to hide/show columns and sort by any column so that I can customize my view to focus on the most relevant information.

**Why this priority**: Column control and sorting are useful refinements but not critical for basic list functionality.

**Independent Test**: Can be tested by opening the view options menu, hiding a column, verifying it disappears, then clicking a column header to sort and observing the sort indicator and reordered data.

**Acceptance Scenarios**:

1. **Given** I am viewing a list with sortable columns, **When** I click a column header, **Then** the table sorts by that column and shows a visual indicator of sort direction.
2. **Given** I have sorted by a column, **When** I click the same column header again, **Then** the sort direction toggles (ascending/descending).
3. **Given** I am viewing a list, **When** I open the column visibility menu, **Then** I can toggle visibility of individual columns.
4. **Given** I have hidden a column, **When** I view the table, **Then** the column is no longer displayed but can be restored from the visibility menu.

---

### Edge Cases

- What happens when a user navigates to a URL with invalid filter values? System should ignore invalid values and display available data with a subtle notification.
- How does the system handle when filtered results return zero items? Display an appropriate empty state with option to clear filters.
- What happens when page size is changed while on a page that would no longer exist? Automatically navigate to the last available page.
- How does the system behave with very long filter option lists? Provide search within filter dropdown to find options quickly.
- What happens during slow network conditions? Show loading states while maintaining current view until new data arrives.
- How are special characters handled in search queries? Escape special characters appropriately to prevent errors.
- What happens when the user has no permission to view certain data? Show appropriate permission-based empty state, not an error.

## Requirements *(mandatory)*

### Functional Requirements

**Core Table Infrastructure**:
- **FR-001**: System MUST provide a unified DataTable component that wraps TanStack React Table with consistent styling and behavior across all list pages.
- **FR-002**: System MUST support both server-side and client-side data handling patterns through the DataTable component.
- **FR-003**: System MUST provide composable sub-components: DataTableToolbar, DataTablePagination, DataTableColumnHeader, DataTableFacetedFilter, DataTableViewOptions, DataTableBulkActions.

**Search Functionality**:
- **FR-004**: System MUST support column-specific search (searching within a designated column).
- **FR-005**: System MUST support global search (searching across multiple columns simultaneously).
- **FR-006**: System MUST debounce search input to prevent excessive API calls or re-renders.
- **FR-007**: Search queries MUST be persisted in the URL for shareability.

**Filtering**:
- **FR-008**: System MUST provide faceted filtering with multi-select capability for designated columns.
- **FR-009**: Filter options MUST display count of matching items (facet counts) when available.
- **FR-010**: Filters MUST support searchable option lists for columns with many possible values.
- **FR-011**: Active filters MUST be persisted in the URL for shareability.
- **FR-012**: System MUST provide a "Reset filters" action that clears all active filters and search.

**Pagination**:
- **FR-013**: System MUST display smart pagination with page numbers, ellipsis for distant pages, and first/last/prev/next navigation.
- **FR-014**: System MUST provide a rows-per-page selector with standard options (10, 20, 30, 40, 50).
- **FR-015**: Current page and page size MUST be persisted in the URL for shareability.
- **FR-016**: System MUST automatically adjust current page when filters reduce available pages.

**Row Selection**:
- **FR-017**: System MUST support row selection via checkboxes with select-all capability.
- **FR-018**: System MUST display a floating bulk actions toolbar when rows are selected.
- **FR-019**: Bulk actions toolbar MUST show count of selected items and support keyboard navigation.

**Column Features**:
- **FR-020**: System MUST support sortable columns with visual sort direction indicators.
- **FR-021**: System MUST provide column visibility toggle through a view options menu.
- **FR-022**: Column headers MUST provide sorting controls via dropdown menu or direct click.

**URL State Synchronization**:
- **FR-023**: System MUST provide a useTableUrlState hook that synchronizes table state (filters, pagination, search) with URL query parameters.
- **FR-024**: URL state synchronization MUST support custom serialization/deserialization for complex filter types.
- **FR-025**: Default values (page 1, default page size) SHOULD be omitted from URL to keep URLs clean.

**Migration Requirements**:
- **FR-026**: System MUST refactor the Roles list page to use the new DataTable components.
- **FR-027**: System MUST refactor the Broadcasts list page to use the new DataTable components.
- **FR-028**: System MUST refactor the Admin Registrations list page to use the new DataTable components.
- **FR-029**: System MUST refactor the Logs page to use the new DataTable components.
- **FR-030**: System MUST refactor the CDP People page filter UI to use the standardized FilterBar and DataTable components.
- **FR-031**: System MUST ensure existing list pages using ListViewer (Users, Channels, Workflows, Templates, Campaigns) are compatible with the new shared components.

### Key Entities

- **DataTable**: The core table component that manages table state, rendering, and interactions. Composes toolbar, table body, and pagination.
- **Column Definition**: Configuration object specifying column accessor, header, cell renderer, filter function, sortability, and visibility.
- **Table State**: The combined state including sorting, column filters, global filter, pagination, row selection, and column visibility.
- **Filter Option**: A selectable filter value with label, value, optional icon, and facet count.
- **URL State**: The serialized representation of table state stored in URL query parameters.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 10 identified list pages in botbat-console use the unified DataTable component pattern by project completion.
- **SC-002**: Users can share a filtered/paginated table view URL and recipients see the identical view 100% of the time.
- **SC-003**: Page refresh preserves table state (search, filters, pagination) without data loss.
- **SC-004**: Users can apply filters and see results update within 500ms for client-side filtering.
- **SC-005**: Pagination controls allow navigation to any page within 2 clicks (direct page number or first/last buttons).
- **SC-006**: Users can select 50+ rows and perform bulk actions in a single operation.
- **SC-007**: Filter dropdowns with 100+ options remain usable through in-dropdown search functionality.
- **SC-008**: Zero visual inconsistencies in table styling between different list pages (verified by visual comparison).
- **SC-009**: All table interactions (sort, filter, paginate, search) work correctly on both desktop and tablet screen sizes.
- **SC-010**: New list pages can be created using the DataTable pattern with less than 50 lines of page-specific code.

## Assumptions

- The existing ListViewer component in botbat-console will be enhanced/replaced rather than maintained as a parallel system.
- TanStack React Table will be added as a dependency to botbat-console to match console-v2's approach.
- The router in botbat-console supports URL search parameter manipulation for state synchronization.
- Backend APIs support the filtering and pagination parameters needed (page, pageSize, filter parameters).
- The shadcn/ui component library is available or will be added to botbat-console for consistent styling.
- Performance optimization for very large datasets (10,000+ rows) will use server-side pagination rather than client-side.

## Out of Scope

- Real-time data updates/live refresh of table data (websocket integration).
- Export functionality (CSV, Excel export of table data).
- Inline editing of table cells.
- Drag-and-drop row reordering.
- Column resizing.
- Virtual scrolling for extremely large client-side datasets.
- Mobile-specific table views (card-based layouts for small screens) - existing mobile patterns will be maintained.
- Keyboard-only table navigation (beyond bulk actions toolbar).
