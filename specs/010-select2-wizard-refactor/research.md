# Research: Select2 Wizard Refactor

**Feature**: 010-select2-wizard-refactor
**Date**: 2026-02-06

## Decision 1: SearchableSelect Component Architecture

**Decision**: Build a custom SearchableSelect using a Radix UI Popover-style pattern (manual `div` portal with backdrop) rather than introducing `@radix-ui/react-popover` or a third-party library like `react-select`.

**Rationale**:
- The project already has two working searchable dropdown implementations:
  - `TemplateSelector` (`/src/components/templates/whatsapp/TemplateSelector.tsx`) — custom dropdown with search, click-outside, and accessibility
  - `CustomFieldSelector` (`/src/components/cdp/SegmentBuilder/CustomFieldSelector.tsx`) — custom dropdown with search, debounce, category filter, directional positioning
- Both use the same pattern: local `isOpen` state, `fixed inset-0 z-40` backdrop div for click-outside, absolute-positioned dropdown, keyboard handling
- Radix UI Popover is not installed (`@radix-ui/react-popover` not in package.json) and adding it is unnecessary since the pattern is already solved
- No new npm dependencies needed

**Alternatives Considered**:
1. **react-select**: Heavy dependency (29KB gzipped), different styling paradigm, overkill for this use case
2. **@radix-ui/react-popover + custom**: Would require new dependency install; the existing backdrop pattern already works well
3. **cmdk (Command Menu)**: Different UX paradigm (command palette), not appropriate for form field selection

## Decision 2: Async Loading Strategy

**Decision**: Use a callback-based async loader pattern (`onSearch?: (query: string) => Promise<Option[]>`) alongside static options (`options: Option[]`), with the component managing loading/error states internally.

**Rationale**:
- Templates are loaded via `TemplatesService.getTemplates()` (API call), but currently fetched once and filtered client-side
- Workflows are loaded from MobX store (`workflowStore.data`), also filtered client-side
- Channels are loaded from MobX store (`channelsStore.allChannels`), also filtered client-side
- For all three cases, data is loaded once and filtered locally — so static `options` prop with client-side search is sufficient
- The async loader callback provides extensibility for future server-side search without coupling the component to any specific data source

**Alternatives Considered**:
1. **Server-side search on every keystroke**: Unnecessary overhead — datasets are small (<100 items each)
2. **React Query integration inside component**: Would couple the reusable component to TanStack Query; better to let consumers handle data fetching

## Decision 3: Wizard Step Reorganization

**Decision**: Restructure from the current 4 steps to a new 4 steps with reorganized content:

| Current Flow | New Flow |
|---|---|
| Step 1: Name + Description + Template + Workflow | Step 1: Channel + Template + Workflow + Name + Description |
| Step 2: Target Audience | Step 2: Target Audience (unchanged) |
| Step 3: Channel Config + Variable Mapping | Step 3: Variable Mapping (channels already selected in Step 1) |
| Step 4: Launch Mode & Schedule | Step 4: Launch Mode & Schedule (unchanged) |

**Rationale**:
- Channel selection currently happens in Step 3, but it should logically come first because it determines which templates are available
- Template selection depends on channel type (e.g., only Email templates for Email channel)
- Moving channel to Step 1 creates a natural cascade: Channel → Template → Workflow → Name/Description
- Step count stays at 4, minimizing UX disruption
- Steps 2 and 4 are unchanged, reducing refactoring scope
- Step 3 simplifies from "Channel Config + Variable Mapping" to just "Variable Mapping" since channel selection moves to Step 1

**Alternatives Considered**:
1. **5-step wizard**: More granular but adds an extra click and makes the flow feel longer
2. **3-step wizard**: Merging audience and mapping into one step makes it too dense
3. **Keep current order, add channel filter to template section**: Doesn't address the logical dependency; confusing UX

## Decision 4: Channel Selection UX — Single Select vs Multi-Select

**Decision**: Keep channel selection as **multi-select** (current behavior), but make it a prominent card grid in Step 1 rather than putting it in the SearchableSelect component.

**Rationale**:
- The current wizard supports selecting multiple channels per campaign (e.g., Email + SMS)
- The SearchableSelect component is designed for single-select use cases
- Channel count is typically small (2-8 channels), so a card grid is more appropriate than a dropdown
- Template filtering will be based on the **first selected channel's type**, with a note that additional channels must match the template's channel type
- The existing channel card grid in Step 3 (with icons, toggle selection, checkmarks) works well and can be moved to Step 1

**Alternatives Considered**:
1. **SearchableSelect with multi-select**: Would add complexity to the component; overkill for 2-8 items
2. **Single channel only**: Would break existing multi-channel campaign support
3. **Dropdown with checkboxes**: Less visual than cards for channel selection

## Decision 5: Template Filtering by Channel

**Decision**: When a channel is selected, filter templates client-side by matching `template.channelType` against the selected channel's type. When the channel changes, clear the selected template.

**Rationale**:
- Templates already have a `channelType` field (e.g., "EMAIL", "WHATSAPP", "SMS")
- Channels have a `channelType` property that matches
- Current template loading fetches all templates; filtering by channel type is a simple `Array.filter()`
- No backend API change needed

**Alternatives Considered**:
1. **Server-side filtering**: Unnecessary — template list is already fully loaded
2. **Allow cross-channel templates**: Not supported by the data model; each template has exactly one channel type

## Decision 6: Component File Location and Naming

**Decision**: Place the new component at `src/components/ui/searchable-select.tsx` using kebab-case filename (matching existing `select.tsx` pattern), with the exported component named `SearchableSelect`.

**Rationale**:
- Follows existing UI component location pattern (`src/components/ui/`)
- Kebab-case filename matches other UI files: `select.tsx`, `dialog.tsx`, `dropdown-menu.tsx`
- PascalCase export matches React component naming convention
- Keeps it alongside the existing Select component for discoverability

**Alternatives Considered**:
1. **`src/components/shared/`**: No such directory exists; would break convention
2. **`src/components/SearchableSelect/` (directory)**: Overhead for a single file component
3. **Inside create.tsx**: Would not be reusable

## Decision 7: Keyboard Navigation Implementation

**Decision**: Implement keyboard navigation using `onKeyDown` handlers on the dropdown container: Arrow Up/Down to move highlight, Enter to select, Escape to close, Tab to close.

**Rationale**:
- Matches standard combobox ARIA pattern (WAI-ARIA Combobox)
- Consistent with how the existing `CustomFieldSelector` handles keyboard events
- No complex focus management library needed
- `activeIndex` state tracks the currently highlighted option

**Alternatives Considered**:
1. **Radix UI focus management**: Would require installing Radix Popover
2. **downshift library**: External dependency; overkill for this use case
3. **No keyboard support**: Would fail accessibility requirements

## Decision 8: Portal Rendering for Dropdown

**Decision**: Use `ReactDOM.createPortal()` to render the dropdown list in the document body, preventing overflow clipping from parent containers.

**Rationale**:
- Wizard steps are inside `Card` components with potential `overflow: hidden`
- The existing `TemplateSelector` uses a z-index trick but no portal (works because it's in a simple container)
- Portal rendering ensures the dropdown is never clipped, regardless of parent CSS
- Position calculated relative to the trigger element using `getBoundingClientRect()`

**Alternatives Considered**:
1. **z-index only**: Fragile; depends on parent containers not having `overflow: hidden`
2. **Radix UI Portal**: Would require new dependency
3. **CSS `position: fixed`**: Works but harder to position relative to trigger on scroll
