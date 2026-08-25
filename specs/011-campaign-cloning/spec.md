# Feature Specification: Campaign Cloning

**Feature Branch**: `011-campaign-cloning`  
**Created**: 2026-02-07  
**Status**: Draft  
**Input**: User description: "Campaign Cloning - One-click duplicate of an existing campaign (settings, template, audience, mappings). Huge time saver for recurring promotions — currently there is no way to reuse a campaign config."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Clone a Campaign from the Detail Page (Priority: P1)

A marketing manager has a successful campaign and wants to run a similar one for a new promotion. They navigate to the campaign detail page and click a "Clone" action. The system creates a new campaign in DRAFT status with all settings copied from the original (name, description, template, workflow, channels, audience source, and variable mappings). The cloned campaign opens in the edit wizard so the manager can tweak any details before launching.

**Why this priority**: This is the core value proposition — saving time by reusing an existing campaign configuration. Without this, the feature has no purpose.

**Independent Test**: Can be fully tested by cloning any campaign (regardless of status) and verifying the new draft opens with all settings pre-populated in the edit wizard.

**Acceptance Scenarios**:

1. **Given** a campaign exists in any status (DRAFT, ACTIVE, COMPLETED, PAUSED, STOPPED, FAILED, SCHEDULED), **When** the user clicks "Clone" from the campaign detail page, **Then** a new campaign is created in DRAFT status with the original's settings copied, and the user is redirected to the edit wizard for the new campaign.
2. **Given** the user clones a campaign, **When** the cloned campaign is created, **Then** the campaign name is set to "[Original Name] (Copy)" to distinguish it from the original.
3. **Given** the user clones a campaign, **When** the cloned campaign is created, **Then** all of the following are copied: template selection, workflow selection, channel selections, audience source type (CDP segment ID or file upload key), channel variable mappings, and description.
4. **Given** the user clones a campaign, **When** the cloned campaign is created, **Then** the schedule is NOT copied (the clone starts with no schedule, defaulting to Draft launch mode) so the user must explicitly choose when to send.
5. **Given** the user clones a campaign, **When** the cloned campaign is created, **Then** all progress and delivery data from the original is NOT carried over — the clone starts fresh with zero sent/delivered/failed counts.

---

### User Story 2 - Clone a Campaign from the Campaign List (Priority: P2)

A marketing manager is browsing the campaign list and spots a campaign they want to reuse. They click the "Clone" option from the campaign's action dropdown menu without needing to open the detail page first. The system creates a DRAFT clone and redirects to the edit wizard.

**Why this priority**: Adds convenience by providing a shortcut from the list view, reducing navigation steps. Builds on the same clone logic from P1 but surfaces it in a second location.

**Independent Test**: Can be tested by clicking "Clone" from any campaign row's action dropdown in the list view and verifying the redirect to the edit wizard with pre-populated data.

**Acceptance Scenarios**:

1. **Given** the user is on the campaign list page, **When** they open the actions dropdown for any campaign, **Then** a "Clone" option is visible regardless of campaign status.
2. **Given** the user clicks "Clone" from the list actions, **When** the clone is created, **Then** the behavior is identical to cloning from the detail page (same data is copied, same naming convention, same redirect to edit wizard).

---

### User Story 3 - Clone Validation and Error Handling (Priority: P2)

When cloning a campaign, the system validates that the referenced template and channels still exist and are active. If a template has been deleted or a channel has been deactivated since the original campaign was created, the user is informed and the clone is still created but with the invalid references cleared, so they can select replacements in the edit wizard.

**Why this priority**: Prevents broken clones when underlying resources have changed. Essential for a reliable user experience but secondary to the core clone flow.

**Independent Test**: Can be tested by cloning a campaign whose template or channel has been deleted/deactivated and verifying the clone is created with appropriate warnings.

**Acceptance Scenarios**:

1. **Given** a campaign references a template that still exists, **When** the user clones it, **Then** the template is copied to the clone without any warning.
2. **Given** a campaign references a template that has been deleted, **When** the user clones it, **Then** the clone is created with the template field empty, and a notification informs the user: "The original template is no longer available. Please select a new template."
3. **Given** a campaign references a channel that has been deactivated, **When** the user clones it, **Then** the clone is created without that channel, and a notification informs the user which channel was removed.
4. **Given** the clone creation fails due to a server error, **When** the error occurs, **Then** the user sees an error message and remains on their current page (no partial clone is left behind).

---

### User Story 4 - Clone Confirmation (Priority: P3)

Before creating the clone, the system shows a brief confirmation indicating what will be cloned. This helps the user verify they selected the right campaign, especially from the list view where campaigns may look similar.

**Why this priority**: Nice-to-have polish that prevents accidental clones and builds user confidence, but the feature works without it.

**Independent Test**: Can be tested by clicking "Clone" and verifying a confirmation dialog appears with the campaign name before the clone is created.

**Acceptance Scenarios**:

1. **Given** the user clicks "Clone" on any campaign, **When** the confirmation dialog appears, **Then** it shows the original campaign name and a message like "Create a copy of this campaign? The clone will be saved as a draft."
2. **Given** the confirmation dialog is shown, **When** the user confirms, **Then** the clone is created and the user is redirected to the edit wizard.
3. **Given** the confirmation dialog is shown, **When** the user cancels, **Then** no clone is created and the user remains on their current page.

---

### Edge Cases

- What happens when the user clones a campaign and the name "[Original Name] (Copy)" already exists? The system appends a number: "[Original Name] (Copy 2)", "(Copy 3)", etc.
- What happens when the user clones a campaign with a file-upload audience whose uploaded file has expired or been deleted? The clone is created with the audience source set to FILE_UPLOAD but with no file selected, and the user is prompted to upload a new file in the edit wizard.
- What happens when the user clones a campaign with a CDP segment that no longer exists? The clone is created with the audience source set to CDP but with no segment selected, and the user is notified.
- What happens when the user rapidly clicks "Clone" multiple times? Only one clone is created; the button is disabled after the first click until the operation completes.
- What happens when cloning a campaign with many channel mappings and variables? All mappings are copied exactly, preserving every variable-to-column assignment.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow cloning any campaign regardless of its current status (DRAFT, SCHEDULED, ACTIVE, PAUSED, COMPLETED, FAILED, STOPPED).
- **FR-002**: System MUST create the cloned campaign in DRAFT status with zero progress data.
- **FR-003**: System MUST copy the following from the original: name (with suffix), description, template ID, workflow ID, channel selections, audience source configuration (CDP segment ID or file upload key), and all channel variable mappings.
- **FR-004**: System MUST NOT copy the schedule, progress data, delivery statistics, or status from the original campaign.
- **FR-005**: System MUST generate a unique name for the clone using the pattern "[Original Name] (Copy)" with numeric disambiguation if needed.
- **FR-006**: System MUST redirect the user to the campaign edit wizard after successful cloning, with all copied data pre-populated.
- **FR-007**: System MUST provide the clone action in both the campaign detail page and the campaign list actions dropdown.
- **FR-008**: System MUST validate that referenced resources (template, channels, workflow) still exist before finalizing the clone. Invalid references are cleared with user notification.
- **FR-009**: System MUST prevent duplicate clone creation from rapid repeated clicks by disabling the action after the first click.
- **FR-010**: System MUST show a confirmation dialog before creating the clone, displaying the original campaign name.
- **FR-011**: System MUST display appropriate error messages if the clone operation fails, without leaving partial data.

### Key Entities

- **Campaign (Clone)**: A new campaign entity created by copying configuration from a source campaign. Shares the same schema as a regular campaign but always starts in DRAFT status with no schedule and no delivery history. Linked to the same organization as the source.
- **Source Campaign**: The original campaign being cloned. Remains unchanged by the clone operation. Can be in any lifecycle status.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can create a clone of any existing campaign in under 5 seconds (from click to edit wizard loaded).
- **SC-002**: 100% of campaign configuration fields (template, workflow, channels, audience, mappings, name, description) are accurately copied to the clone.
- **SC-003**: Cloned campaigns require zero re-entry of previously configured data when the original resources are still valid.
- **SC-004**: Campaign creation time for repeat/similar campaigns is reduced by at least 80% compared to creating from scratch.
- **SC-005**: Users can distinguish cloned campaigns from originals by their "(Copy)" name suffix.
- **SC-006**: Invalid resource references (deleted templates, deactivated channels) are detected and communicated to the user with clear guidance on resolution.

## Assumptions

- The existing campaign edit wizard already supports pre-populating all form fields from a `formData` object (confirmed: `CreateCampaignPage` accepts an `editMode` prop with `formData`).
- The backend API either already has a clone endpoint or can create campaigns with full field population via the existing create endpoint.
- File upload keys for audience data may expire; the clone will reference the original key but the user may need to re-upload if the file is no longer available.
- Campaign cloning is available to any user who has permission to create campaigns — no additional permissions are required.
- The clone operation is synchronous and lightweight (no background processing needed) since it only copies metadata, not delivery data.
