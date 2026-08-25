# Feature Specification: Select2 Wizard Refactor

**Feature Branch**: `010-select2-wizard-refactor`
**Created**: 2026-02-06
**Status**: Draft
**Input**: Refactor campaign creation wizard with reusable searchable select (Select2) components and reorganized step flow. Move channel selection to the first step, load templates based on selected channel, and replace card grids with searchable dropdowns.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Searchable Select Component (Priority: P1)

A developer needs a reusable, searchable dropdown component that can be used anywhere in the application. The component behaves like a Select2-style control: when clicked it opens a dropdown with a search input at the top, a scrollable list of options below, and supports keyboard navigation. It can load options synchronously (from a provided array) or asynchronously (via a callback). Each option can render custom content (icons, descriptions, badges) beyond plain text. The component shows appropriate states for loading, empty results, and errors.

**Why this priority**: This is the foundation component — all other stories depend on it existing as a standalone, reusable piece.

**Independent Test**: Can be tested in isolation by rendering the component with mock data, verifying search filters options, selection updates the value, and all states (loading, empty, error) display correctly.

**Acceptance Scenarios**:

1. **Given** the component is rendered with a list of options, **When** the user clicks the trigger, **Then** a dropdown opens showing all options with a search input focused at the top.
2. **Given** the dropdown is open, **When** the user types in the search input, **Then** the option list filters in real-time (debounced at 300ms) to show only matching items.
3. **Given** the dropdown is open with filtered results, **When** the user clicks an option, **Then** the dropdown closes, the trigger displays the selected option's label, and the onChange callback fires with the selected value.
4. **Given** the component is configured with an async loader, **When** the dropdown opens, **Then** it shows a loading spinner while options are being fetched, then displays the results.
5. **Given** the search returns no matching options, **When** the user views the dropdown, **Then** an empty state message is displayed (e.g., "No results found").
6. **Given** the async loader fails, **When** the user views the dropdown, **Then** an error state is displayed with a retry option.
7. **Given** the dropdown is open, **When** the user presses Escape or clicks outside, **Then** the dropdown closes without changing the selection.
8. **Given** the dropdown is open, **When** the user navigates with arrow keys and presses Enter, **Then** the highlighted option is selected.

---

### User Story 2 - Channel-First Campaign Setup (Priority: P1)

A campaign creator starts a new campaign and the first thing they select is the communication channel (e.g., Email, SMS, WhatsApp). This selection determines which templates are available in the next field. The channel selector uses the new searchable select component, showing each channel with its icon, name, and description. Only channels that are configured and active in the organization are shown.

**Why this priority**: Channel selection is the gate that controls template filtering — it must come first to establish the correct cascade.

**Independent Test**: Can be tested by opening the campaign wizard, selecting a channel from the searchable dropdown, and verifying that the template list updates to show only templates matching that channel type.

**Acceptance Scenarios**:

1. **Given** the user opens the campaign creation wizard, **When** step 1 loads, **Then** the channel selector is displayed as the first field, pre-populated with available active channels.
2. **Given** the channel selector is open, **When** the user selects "Email", **Then** the template selector below refreshes to show only Email templates.
3. **Given** a channel is selected, **When** the user changes to a different channel, **Then** the previously selected template is cleared and the template list refreshes for the new channel type.
4. **Given** no channels are configured in the organization, **When** step 1 loads, **Then** an empty state is shown with guidance to configure channels first.

---

### User Story 3 - Template Selection via Searchable Select (Priority: P2)

A campaign creator selects a message template using the searchable select component instead of scrolling through a card grid. The dropdown shows each template with its name, channel type badge, category, and a content preview. Templates are filtered by the channel selected in the previous field. The user can search by template name or content. A "Create Template" action is available for when no suitable template exists.

**Why this priority**: Template selection is the most complex card grid to replace — it has search, pagination, content preview, and WhatsApp approval validation.

**Independent Test**: Can be tested by selecting a channel first, then opening the template dropdown, searching for a template by name, selecting it, and verifying the selection is reflected in the campaign data.

**Acceptance Scenarios**:

1. **Given** a channel has been selected, **When** the user opens the template dropdown, **Then** only templates matching the selected channel type are displayed.
2. **Given** the template dropdown is open, **When** the user types a search term, **Then** templates are filtered by name, content, and category.
3. **Given** the user selects a template, **When** the dropdown closes, **Then** the trigger shows the template name and channel badge.
4. **Given** no templates exist for the selected channel, **When** the dropdown opens, **Then** an empty state shows a message and a "Create Template" action button.
5. **Given** a WhatsApp channel is selected and the user picks a WhatsApp template, **When** the template's Meta approval status is not "APPROVED", **Then** a warning is displayed indicating the template is not yet approved for sending.
6. **Given** templates are loading from the server, **When** the dropdown is opened, **Then** a loading indicator is shown until templates are ready.

---

### User Story 4 - Workflow Selection via Searchable Select (Priority: P2)

A campaign creator may optionally select a workflow using the searchable select component. Workflow selection is not required to create a campaign. The dropdown shows each workflow with its name, description preview, and status badge. Only active workflows are shown. The user can search by workflow name or description. If no workflow is selected, the campaign is created without a workflow association.

**Why this priority**: Workflow selection follows the same pattern as template selection, leveraging the same component for consistency.

**Independent Test**: Can be tested by opening the workflow dropdown, searching for a workflow by name, selecting it, and verifying the campaign data updates.

**Acceptance Scenarios**:

1. **Given** the user is on step 1, **When** they open the workflow dropdown, **Then** only active workflows are listed.
2. **Given** the workflow dropdown is open, **When** the user types a search term, **Then** workflows are filtered by name and description.
3. **Given** the user selects a workflow, **When** the dropdown closes, **Then** the trigger shows the workflow name.
4. **Given** no active workflows exist, **When** the dropdown opens, **Then** an empty state is shown with guidance to create a workflow.

---

### User Story 5 - Reorganized Wizard Step Flow (Priority: P3)

The campaign creation wizard is reorganized so that the logical flow matches the dependency chain: channel drives template availability, template drives variable mapping, audience provides the data columns. The new step order is: (1) Campaign Setup — channel, template, workflow, name, description; (2) Target Audience; (3) Variable Mapping; (4) Launch Mode & Schedule.

**Why this priority**: The step reorganization is a structural change that ties all the previous stories together into a coherent flow.

**Independent Test**: Can be tested by walking through the entire wizard from start to finish, verifying each step shows the expected content, step navigation works, and a campaign can be successfully created.

**Acceptance Scenarios**:

1. **Given** the user opens the campaign wizard, **When** they view the step indicator, **Then** there are 4 steps: Campaign Setup, Target Audience, Variable Mapping, and Launch.
2. **Given** the user is on step 1 (Campaign Setup), **When** they fill in channel, template, workflow, name, and description, **Then** they can proceed to step 2.
3. **Given** the user has not selected a channel, **When** they try to proceed to step 2, **Then** validation prevents advancement and highlights the required channel field.
4. **Given** the user completes all steps and submits, **When** the campaign is created, **Then** the campaign data is identical in structure to the current creation flow (no backend changes).

---

### Edge Cases

- What happens when the user selects a channel, picks a template, then changes the channel? The template selection is cleared and the user must re-select a template for the new channel.
- What happens when templates fail to load? The template searchable select shows an error state with a retry button. The user cannot proceed until templates are loaded or they use the "Create Template" action.
- What happens when the async load for the searchable select is slow? A loading spinner is shown inside the dropdown. The search input remains interactive but shows "Loading..." placeholder in the results area.
- What happens when the user has very many templates (100+)? The searchable select uses virtual scrolling or pagination within the dropdown to maintain performance. Search narrows results before the user needs to scroll far.
- What happens when the organization has only one channel configured? The channel selector pre-selects that single channel automatically and the user can proceed directly to template selection.
- What happens if the dropdown extends beyond the viewport? The dropdown repositions itself (portal-based) to remain fully visible.

## Requirements *(mandatory)*

### Functional Requirements

**Searchable Select Component**

- **FR-001**: The system MUST provide a reusable searchable select component that accepts options as an array or an async loader function.
- **FR-002**: The component MUST display a trigger element showing the currently selected option's label (or a placeholder when nothing is selected).
- **FR-003**: When the trigger is activated, the component MUST open a dropdown containing a search input and a scrollable list of options.
- **FR-004**: The component MUST filter options in real-time as the user types, with debounced input (300ms).
- **FR-005**: The component MUST support custom rendering of each option via a render prop or slot, allowing icons, badges, descriptions, and other rich content.
- **FR-006**: The component MUST support custom rendering of the selected value in the trigger area.
- **FR-007**: The component MUST display a loading state when options are being fetched asynchronously.
- **FR-008**: The component MUST display an empty state when no options match the search query, with a customizable message.
- **FR-009**: The component MUST display an error state when async loading fails, with a retry action.
- **FR-010**: The component MUST close when the user presses Escape, clicks outside, or selects an option.
- **FR-011**: The component MUST support keyboard navigation (arrow keys to move, Enter to select, Escape to close).
- **FR-012**: The component MUST render the dropdown via a portal to avoid overflow/clipping issues with parent containers.
- **FR-013**: The component MUST support a disabled state where the trigger is non-interactive.
- **FR-014**: The component MUST support an optional "action" slot at the bottom of the dropdown (e.g., "Create Template" or "Refresh" buttons).

**Channel Selection**

- **FR-015**: The campaign wizard step 1 MUST display a channel selector as the first field, using the searchable select component.
- **FR-016**: The channel selector MUST show only channels that are active and configured in the organization.
- **FR-017**: Each channel option MUST display the channel icon, name, and type.
- **FR-018**: When only one channel is available, the system MUST auto-select it.

**Template Selection**

- **FR-019**: The template selector MUST use the searchable select component and display only templates matching the currently selected channel type.
- **FR-020**: When the selected channel changes, the template selection MUST be cleared and the template list MUST reload filtered to the new channel type.
- **FR-021**: Each template option MUST display the template name, channel type badge, category, and a content preview (truncated).
- **FR-022**: The template selector MUST include a "Create Template" action in the dropdown footer for when no suitable template exists.
- **FR-023**: For WhatsApp templates, the system MUST display a warning if the template's Meta approval status is not "APPROVED".

**Workflow Selection**

- **FR-024**: The workflow selector MUST use the searchable select component and display only active workflows.
- **FR-025**: Each workflow option MUST display the workflow name, description preview, and status badge.

**Wizard Step Reorganization**

- **FR-026**: The campaign wizard MUST be reorganized into 4 steps: (1) Campaign Setup, (2) Target Audience, (3) Variable Mapping, (4) Launch.
- **FR-027**: Step 1 (Campaign Setup) MUST contain: channel selection, template selection, workflow selection, campaign name, and campaign description.
- **FR-028**: Step 2 (Target Audience) MUST retain the existing audience source selection (CDP segments, file upload) without changes.
- **FR-029**: Step 3 (Variable Mapping) MUST retain the existing channel-to-variable mapping without changes.
- **FR-030**: Step 4 (Launch) MUST retain the existing launch mode options (Draft, Fire Now, Scheduled) without changes.
- **FR-031**: Step validation MUST require channel, template, and campaign name before the user can proceed from step 1. Workflow selection is optional.
- **FR-032**: The campaign data submitted to the backend MUST remain structurally identical to the current creation flow — no backend API changes required.

### Key Entities

- **SearchableSelectOption**: A generic option item with a value, label, and optional metadata for custom rendering. Supports disabled state per option.
- **Channel**: A configured communication channel (Email, SMS, WhatsApp) belonging to an organization, with type, name, icon, and active status.
- **Template**: A message template with name, content, channel type, category, variables list, status, and optional Meta approval status (for WhatsApp).
- **Workflow**: An automation workflow with name, description, status, and associated steps.
- **CampaignDraft**: The in-progress campaign data being assembled across wizard steps, including selected channel, template, workflow, audience, variable mappings, and schedule.

## Assumptions

- The searchable select component will be built from scratch using existing Radix UI primitives (Popover) and the existing SearchInput pattern, rather than introducing a third-party library like react-select.
- The backend APIs for loading templates, workflows, and channels remain unchanged. All filtering (by channel type, by active status) continues to be done client-side.
- The existing MobX stores (channelsStore, workflowStore) and services (TemplatesService) continue to be the data sources.
- Variable mapping (current step 3, new step 3) and audience selection (current step 2, new step 2) keep their existing UI and logic unchanged.
- The 4-step wizard stepper component already handles dynamic step counts and does not need modification beyond updating labels.
- Template search covers name, content, and category fields (matching current behavior).
- Workflow search covers name and description fields (matching current behavior).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Campaign creation time from wizard open to submission is equal to or faster than the current flow (no regression in user efficiency).
- **SC-002**: The searchable select component is used in at least 3 places in the campaign wizard (channel, template, workflow), proving reusability.
- **SC-003**: Users can find and select a template from a list of 50+ templates in under 10 seconds using the search functionality.
- **SC-004**: Changing the selected channel automatically clears the template selection and refreshes the filtered list within 1 second.
- **SC-005**: The searchable select component renders its dropdown within 200ms of activation, even with 100+ options.
- **SC-006**: All existing campaign creation functionality is preserved — campaigns created via the new wizard produce identical data payloads to the current wizard.
- **SC-007**: The searchable select component is fully keyboard-navigable (tab to focus, enter to open, arrows to navigate, enter to select, escape to close).
- **SC-008**: The wizard step count is reduced from 4 steps (with channel selection buried in step 3) to 4 coherent steps with channel selection prominently in step 1.
