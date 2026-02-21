# Research: Campaign Cloning

**Feature**: 011-campaign-cloning  
**Date**: 2026-02-07

## Key Design Decisions

### Decision 1: Clone API Strategy

**Decision**: Add a dedicated `POST /campaigns/:id/clone` backend endpoint that returns the newly created campaign.

**Rationale**: A dedicated clone endpoint keeps the logic server-side (name disambiguation, resource validation, atomic creation) rather than having the frontend manually fetch + re-create. The backend can validate template/channel/workflow existence in one transaction and return the clean clone.

**Alternatives considered**:
- *Frontend-only clone (GET original → transform → POST create)*: Rejected — race conditions on name uniqueness, no atomic validation, duplicates frontend logic that belongs on the server.
- *Reuse existing create endpoint with a `cloneFrom` field*: Viable but couples the create flow to clone-specific logic (name suffixing, resource validation). Dedicated endpoint is cleaner.

### Decision 2: Post-Clone Navigation

**Decision**: After the clone API returns the new campaign ID, navigate to `/campaigns/{newId}/edit`. The existing `EditCampaignPage` will load the clone's data and render `CreateCampaignPage` with `editMode` prop, pre-populating all fields.

**Rationale**: Reuses the existing edit infrastructure (data loading, form population, wizard steps) with zero new page code. The edit page already handles transforming API campaign data into `CreateCampaignState` format.

**Alternatives considered**:
- *Navigate to create page with pre-filled state via location state*: Rejected — fragile (state lost on refresh), requires serializing large objects in navigation state.
- *Custom clone wizard page*: Over-engineered — the edit wizard already does exactly what we need.

### Decision 3: Clone Action Placement

**Decision**: Add "Clone" as a `DropdownMenuItem` in both:
1. Campaign detail page — in the existing actions `<Dropdown>` (available for all statuses)
2. Campaign list page — in the existing `<DropdownMenu>` per row (available for all statuses)

**Rationale**: Matches existing patterns for Edit, Delete, Start, etc. Available for all statuses since cloning reads data without modifying the original.

### Decision 4: Confirmation Dialog Pattern

**Decision**: Use the existing `ConfirmationModal` component with `type="info"` before cloning.

**Rationale**: Consistent with the existing delete/stop confirmation patterns. Prevents accidental clones and gives the user a moment to verify they selected the right campaign.

### Decision 5: Name Disambiguation

**Decision**: Server-side name generation using `"[Original Name] (Copy)"` with numeric suffix `(Copy 2)`, `(Copy 3)` if duplicates exist. Checked against the same organization's campaigns.

**Rationale**: Server-side ensures atomicity — no TOCTOU race between checking and creating. The user can always rename in the edit wizard.

### Decision 6: Invalid Resource Handling

**Decision**: The clone endpoint validates template, workflow, and channels. Invalid references are cleared (set to empty/null) in the clone. The API response includes a `warnings` array listing what was cleared. The frontend displays these warnings as toast notifications.

**Rationale**: Creating the clone even with missing references is better UX than blocking the clone entirely — the user can fix missing selections in the edit wizard.

### Decision 7: Audience Data Handling

**Decision**: Copy the audience `source` type and reference (CDP segment ID or file upload key) as-is. If the referenced data no longer exists (expired file, deleted segment), the edit wizard will show it as empty and prompt the user to re-select.

**Rationale**: The clone only copies metadata references, not the actual audience data. Validation of whether the file/segment still exists happens naturally when the edit wizard loads.

### Decision 8: Permission Model

**Decision**: Clone action requires the same `create` permission on `campaign` subject that creating a new campaign requires. No new permission needed.

**Rationale**: Cloning is functionally creating a new campaign. The existing permission model already covers this.
