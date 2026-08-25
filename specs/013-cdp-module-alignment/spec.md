# Feature Specification: CDP Module Frontend Alignment

**Feature Branch**: `013-cdp-module-alignment`  
**Created**: 2026-02-07  
**Status**: Draft  
**Input**: User description: "can we make sure that the CDP module in the frontend is functioning properly and aligned"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - CDP Profile Management Works End-to-End (Priority: P1)

A business user navigates to the Customers > People section to search, view, create, update, and delete customer profiles. All operations interact with the live backend API instead of mock data. Profile details (attributes, labels, consents, events) render correctly from real data.

**Why this priority**: Profile management is the core of the CDP module. Without functioning profiles, segments, events, labels, and consent features have no foundation to operate on.

**Independent Test**: Can be fully tested by creating a profile, searching for it, viewing its details, updating an attribute, and deleting it — all returning real API responses.

**Acceptance Scenarios**:

1. **Given** the user is on the People page, **When** profiles load, **Then** real profile data from the API is displayed (no mock data badges or hardcoded entries).
2. **Given** the user clicks a profile row, **When** the profile detail page loads, **Then** all tabs (Overview, Attributes, Labels, Consents, Events) display data fetched from the backend.
3. **Given** the user creates a new profile, **When** the form is submitted, **Then** the profile is persisted via the API and appears in the profile list.
4. **Given** the user updates a profile attribute, **When** saving, **Then** the change is persisted and reflected on refresh.
5. **Given** the user deletes a profile, **When** confirming deletion, **Then** the profile is removed from the backend and no longer appears in the list.

---

### User Story 2 - Segment Builder and Management Functions Correctly (Priority: P1)

A marketing user creates, edits, previews, and manages customer segments using the segment builder. The segment builder renders with proper field selectors, operators, and condition groups. Segment CRUD operations connect to the live API.

**Why this priority**: Segmentation is the second pillar of CDP, directly used for campaign targeting. A broken segment builder blocks marketing operations.

**Independent Test**: Can be fully tested by creating a segment with conditions, previewing matched profiles, saving it, editing conditions, and verifying the updated profile count.

**Acceptance Scenarios**:

1. **Given** the user opens the segment builder, **When** adding a condition, **Then** field selectors, operators, and value inputs render correctly for the selected property type.
2. **Given** the user defines segment conditions, **When** clicking Preview, **Then** a count and sample of matching profiles is returned from the API.
3. **Given** the user saves a segment, **When** returning to the segments list, **Then** the new segment appears with its profile count.
4. **Given** the user edits an existing segment, **When** modifying conditions and saving, **Then** the segment is updated in the backend.
5. **Given** the user toggles a segment's active status, **When** the toggle completes, **Then** the segment status is updated in the backend and reflected in the UI.
6. **Given** the user triggers segment recalculation, **When** recalculation finishes, **Then** the profile count is updated.

---

### User Story 3 - Events, Labels, and Consent Pages Use Live Data (Priority: P2)

A business user navigates to the Events, Labels, and Consent pages and sees real data from the backend API. All CRUD operations on labels and consent records persist correctly.

**Why this priority**: These pages currently use hardcoded mock data with setTimeout delays, making them non-functional for real use. Connecting them to live APIs completes the CDP feature set.

**Independent Test**: Can be fully tested by navigating to each page, verifying real data loads, creating/editing a label, and toggling a consent preference.

**Acceptance Scenarios**:

1. **Given** the user navigates to the Events page, **When** the page loads, **Then** real event data is displayed with correct stats, filters, and timeline.
2. **Given** the user navigates to the Labels page, **When** the page loads, **Then** real labels from the API are shown, and creating/editing/deleting a label persists to the backend.
3. **Given** the user navigates to the Consent page, **When** the page loads, **Then** real consent records and statistics are displayed from the API.
4. **Given** the user updates a consent preference, **When** the toggle is changed, **Then** the consent status is persisted to the backend.

---

### User Story 4 - API Endpoint Alignment Between Frontends (Priority: P2)

Both botbat-console and console-v2 use consistent, correct API endpoint paths when communicating with the backend. Mismatched endpoint patterns (e.g., `/profiles` vs `/cdp/profiles` vs `/api/v1/profiles`) are reconciled so both frontends call the same backend routes.

**Why this priority**: Inconsistent endpoint paths between the two frontends can cause one frontend to work while the other silently fails, leading to data inconsistencies and confusion during the migration period.

**Independent Test**: Can be tested by auditing all CDP service methods in both frontends and verifying each maps to a valid backend controller route.

**Acceptance Scenarios**:

1. **Given** both frontends define CDP service methods, **When** comparing endpoint paths, **Then** each method maps to a valid, existing backend controller route.
2. **Given** a profile operation is performed on botbat-console, **When** the same operation is performed on console-v2, **Then** both hit the same backend endpoint and produce the same result.
3. **Given** console-v2 hooks reference service methods, **When** each hook is invoked, **Then** no "method not found" or undefined errors occur (all referenced service methods exist).

---

### User Story 5 - Profile Data Model Consistency (Priority: P2)

Profile data rendered in the UI matches the structure returned by the backend API. No field mapping mismatches (e.g., `itemId` vs `id`, `properties` vs `attributes`) cause missing or incorrectly displayed data.

**Why this priority**: Data model mismatches between the API response format and frontend type definitions cause silent rendering failures where fields appear blank or show incorrect values.

**Independent Test**: Can be tested by fetching a profile from the API, comparing the response shape to the frontend type definition, and verifying every field renders correctly in the UI.

**Acceptance Scenarios**:

1. **Given** the backend returns a profile with Unomi format (`itemId`, `properties`, `systemProperties`), **When** botbat-console receives it, **Then** the normalization layer correctly maps all fields to the UI model.
2. **Given** the backend returns a profile, **When** console-v2 receives it, **Then** the type definition matches the response shape without requiring runtime field renaming.
3. **Given** a profile has segments, labels, and consent data, **When** displayed in the profile detail view, **Then** all associated data renders correctly (no empty sections for data that exists).

---

### User Story 6 - Console-v2 Missing Service Methods Are Implemented (Priority: P3)

All hooks in console-v2 that reference CDP service methods (deleteProfile, mergeProfiles, addProfileTags, removeProfileTags, importProfiles, exportProfiles, getProfileEvents, refreshSegment, duplicateSegment, getSegmentMembers) have corresponding service method implementations that call valid backend endpoints.

**Why this priority**: These are advanced operations that enhance the CDP experience but are not blocking core functionality. They complete the feature parity between hook definitions and actual service implementations.

**Independent Test**: Can be tested by invoking each hook and verifying no runtime errors occur and the expected API calls are made.

**Acceptance Scenarios**:

1. **Given** console-v2 has a `useDeleteProfile` hook, **When** invoked, **Then** the corresponding `cdpService.deleteProfile()` method exists and calls `DELETE /api/v1/profiles/:id`.
2. **Given** console-v2 has a `useExportProfiles` hook, **When** invoked, **Then** the corresponding service method exists and calls the correct export endpoint.
3. **Given** console-v2 has a `useDuplicateSegment` hook, **When** invoked, **Then** the corresponding service method exists and performs the duplication correctly.
4. **Given** all hook-to-service mappings are complete, **When** building the project, **Then** no TypeScript compilation errors related to missing CDP service methods occur.

---

### Edge Cases

- What happens when the backend returns an empty profile list? The UI should display an appropriate empty state, not a loading spinner or error.
- What happens when a segment preview returns zero matching profiles? The UI should show a "no matches" message with suggestions to adjust conditions.
- What happens when the user attempts to delete a segment that is actively used by a campaign? The UI should warn the user about the dependency before allowing deletion.
- What happens when profile import fails midway through a batch? The UI should report partial success with details on which records failed and why.
- What happens when API endpoints return 404 for CDP operations? The UI should display a meaningful error message rather than a blank page or uncaught exception.
- What happens when the Unomi-format and normalized-format endpoints return different data for the same entity? A single source of truth must be established.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST replace all mock/hardcoded data in CDP pages (Events, Labels, Consent, Profile Details) with live API calls.
- **FR-002**: System MUST ensure the SegmentBuilder component renders correctly with functioning field selectors, operator selectors, condition combinators, and value inputs.
- **FR-003**: System MUST support full CRUD operations for profiles (create, read, update, delete) via the backend API from both frontends.
- **FR-004**: System MUST support full CRUD operations for segments (create, read, update, delete, preview, recalculate) via the backend API.
- **FR-005**: System MUST support full CRUD operations for labels via the backend API.
- **FR-006**: System MUST display and update consent records via the backend API (read records, read stats, update preferences, export).
- **FR-007**: System MUST display events with proper filtering (category, source, type, date range) using live backend data.
- **FR-008**: System MUST reconcile API endpoint paths so both botbat-console and console-v2 service layers map to valid backend controller routes.
- **FR-009**: System MUST implement all missing console-v2 CDP service methods that are referenced by existing hooks (deleteProfile, mergeProfiles, addProfileTags, removeProfileTags, importProfiles, exportProfiles, getProfileEvents, refreshSegment, duplicateSegment, getSegmentMembers, refreshSegmentCount).
- **FR-010**: System MUST normalize profile data between the Unomi response format (itemId, properties, systemProperties) and the frontend display model so all fields render correctly.
- **FR-011**: System MUST fix hook-to-service method signature mismatches in console-v2 (e.g., `previewSegment` parameter mismatch, `getSegments` parameter mismatch).
- **FR-012**: System MUST display appropriate loading states during API calls and meaningful error messages when API calls fail.
- **FR-013**: System MUST ensure the navigation sidebar correctly routes to all CDP pages (People, Segments, Events, Labels, Consent) and that legacy `/cdp` routes redirect properly.
- **FR-014**: System MUST ensure profile detail view tabs (Overview, Attributes, Labels, Consents, Events) all fetch and display real data.

### Key Entities

- **Profile**: A customer record containing identifiers (email, phone, external ID), attributes/properties, segment memberships, event history, labels, and consent preferences. Represented differently between backends (Unomi format with `itemId`/`properties`/`systemProperties`) and console-v2 (normalized format with `id`/`attributes`/`identifiers`).
- **Segment**: A grouping of profiles based on dynamic conditions or static membership. Contains a name, description, type (dynamic/static), conditions (property + operator + value with combinators), profile count, and status (active/inactive).
- **Label**: A categorization tag applied to profiles with a name, color, description, and contact count.
- **Consent Record**: A record of a customer's permission preferences per channel (email, SMS, WhatsApp, push) and purpose (marketing, analytics, personalization), including status (granted/denied/pending/expired), source, and timestamps.
- **Event**: A tracked customer action with a type, properties, timestamp, source, and associated profile/session IDs.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All five CDP pages (People, Segments, Events, Labels, Consent) load and display data from the live backend API with zero instances of mock/hardcoded data visible to users.
- **SC-002**: Users can complete a full segment creation workflow (define conditions, preview, save) in under 3 minutes without encountering errors.
- **SC-003**: Profile CRUD operations (create, view, update, delete) succeed on both botbat-console and console-v2, producing consistent results against the same backend.
- **SC-004**: All console-v2 CDP hooks compile and execute without runtime errors from missing service methods or signature mismatches (zero TypeScript errors related to CDP service layer).
- **SC-005**: Profile detail view displays correct data in all tabs (Overview, Attributes, Labels, Consents, Events) for 100% of profiles that have associated data in the backend.
- **SC-006**: API endpoint paths in both frontend service layers map to valid backend routes with zero 404 errors during normal CDP operations.
- **SC-007**: Events, Labels, and Consent pages respond to user interactions (filtering, creating, editing, deleting) with visible results within 2 seconds under normal network conditions.

## Assumptions

- The backend CDP API (botbat-apis) is deployed and accessible; this feature focuses on frontend alignment, not backend API changes.
- The Apache Unomi integration in the backend is stable and the existing endpoint contracts will not change during this work.
- Both botbat-console and console-v2 will coexist during this feature; neither is being deprecated as part of this scope.
- Backend API endpoints for labels, consent, and events already exist and return data; the frontend simply needs to connect to them.
- The existing permission model (`{ action: "read", subject: "cdp" }`) is correct and does not need changes.
- Profile import/export functionality depends on existing backend endpoints (`POST /profiles/export`, `POST /profiles/import`); if these endpoints do not exist, the corresponding hooks will be marked as not yet available rather than implemented with stubs.

## Out of Scope

- Backend API changes or new endpoint creation (this feature aligns the frontend to existing backend capabilities).
- Migration of users from botbat-console to console-v2 (both must work independently).
- Performance optimization of CDP queries or database indexing.
- Adding new CDP features not already defined in the existing codebase (e.g., new segment condition types, new profile properties).
- Mobile responsiveness or accessibility improvements beyond current baseline.
- Internationalization changes (existing i18n keys are assumed sufficient).
