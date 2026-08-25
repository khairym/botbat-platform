# Feature Specification: CDP Suite UI

**Feature Branch**: `014-cdp-suite-ui`
**Created**: 2026-02-08
**Status**: Draft
**Input**: User description: "Complete CDP Suite UI - Professional interface for managing customer data profiles, events, actions, segments, rules, and all Apache Unomi entities with full CRUD operations"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Profile Management Dashboard (Priority: P1)

A marketing manager needs to view, search, filter, and manage customer profiles within their organization. They open the CDP module and see a dashboard with key metrics (total profiles, active profiles, recent additions). They can search by name, email, or custom attributes, view detailed profile pages showing all properties, event history, session timeline, segment memberships, and consent status. They can create new profiles manually, edit existing ones, merge duplicate profiles, and bulk-import profiles from CSV/Excel files.

**Why this priority**: Profiles are the core entity of any CDP. Without a solid profile management UI, no other CDP feature delivers value. This is the foundational building block.

**Independent Test**: Can be fully tested by creating a profile, searching for it, editing its properties, viewing its event history, and exporting a filtered list. Delivers immediate value for customer data visibility.

**Acceptance Scenarios**:

1. **Given** a user is on the CDP Profiles page, **When** they search for "john@example.com", **Then** matching profiles are displayed with key attributes (name, email, last seen, segment count)
2. **Given** a user views a profile detail page, **When** the page loads, **Then** they see all profile properties grouped by category (identity, contact, demographic, behavioral, custom), plus tabs for events, sessions, segments, and consent
3. **Given** a user clicks "Create Profile", **When** they fill in required fields and submit, **Then** the profile is created in the system scoped to their organization
4. **Given** a user selects multiple profiles, **When** they choose "Merge", **Then** they see a side-by-side comparison to select which values to keep, and the merge is executed
5. **Given** a user clicks "Import", **When** they upload a CSV file with column mapping, **Then** profiles are created/updated in bulk with a progress indicator and summary report
6. **Given** a user applies filters (segment, date range, custom attribute), **When** results load, **Then** only matching profiles appear with pagination and the ability to export the filtered set

---

### User Story 2 - Segment Builder & Management (Priority: P1)

A marketing analyst needs to create dynamic customer segments based on profile attributes, behavioral events, and custom conditions. They access a visual segment builder with drag-and-drop condition groups (AND/OR logic), preview matching profiles in real-time before saving, and monitor segment membership over time. They can duplicate existing segments, toggle activation, and view which campaigns or rules reference a segment.

**Why this priority**: Segments drive targeting for campaigns, personalization, and automation rules. A powerful segment builder is the second most critical CDP capability after profiles.

**Independent Test**: Can be tested by creating a segment with multiple conditions, previewing matching profiles, saving it, then verifying the segment appears in the list with correct member count.

**Acceptance Scenarios**:

1. **Given** a user opens the Segment Builder, **When** they add conditions using profile properties, **Then** each condition shows the property name, operator, and value with type-appropriate inputs (text, number, date picker, dropdown for enums)
2. **Given** a user has built conditions, **When** they click "Preview", **Then** they see the count of matching profiles and a sample list of matches
3. **Given** a user saves a segment, **When** they return to the segments list, **Then** the new segment appears with its name, member count, status (active/inactive), and creation date
4. **Given** a user wants to duplicate a segment, **When** they select "Duplicate", **Then** a copy is created with "Copy of [name]" that they can modify independently
5. **Given** a user toggles a segment's status, **When** they disable it, **Then** the segment stops evaluating new profiles until re-enabled

---

### User Story 3 - Event Explorer & Tracking (Priority: P2)

A data analyst needs to explore customer events to understand user behavior patterns. They access an Event Explorer that shows a searchable, filterable timeline of events across all profiles or for a specific profile. They can filter by event type, date range, source, and custom properties. They can view event details including all properties, the associated profile, and session context. An event type registry shows all known event types with their frequency and last occurrence.

**Why this priority**: Events are the behavioral data layer of the CDP. Understanding what customers do enables better segmentation and personalization. Currently the event UI uses mock data.

**Independent Test**: Can be tested by viewing the event stream, filtering by event type, clicking into event details, and verifying the event type registry displays all tracked types.

**Acceptance Scenarios**:

1. **Given** a user opens the Event Explorer, **When** the page loads, **Then** they see a chronological list of recent events with type, profile, timestamp, and source
2. **Given** a user filters events by type "page_view" and date range "last 7 days", **When** results load, **Then** only matching events appear with accurate count
3. **Given** a user clicks on an event, **When** the detail panel opens, **Then** they see all event properties, the linked profile, session ID, and scope
4. **Given** a user opens the Event Type Registry, **When** it loads, **Then** they see all known event types with count, last occurrence, and description

---

### User Story 4 - Rules & Automation Engine UI (Priority: P2)

A marketing operations manager needs to create automation rules that trigger actions based on events or conditions. They access a Rules dashboard showing all active/inactive rules with their trigger conditions and actions. They can create new rules using a visual editor that lets them define: (1) trigger conditions (event-based or condition-based), (2) one or more actions to execute (update profile, send to segment, trigger webhook), and (3) priority and execution order. They can test rules against sample profiles before activation.

**Why this priority**: Rules are the automation backbone of the CDP, connecting events to actions. The backend fully supports rules but zero UI exists today.

**Independent Test**: Can be tested by creating a rule with a trigger condition and action, saving it, then verifying it appears in the rules list with correct status and metadata.

**Acceptance Scenarios**:

1. **Given** a user opens the Rules page, **When** it loads, **Then** they see a list of all rules with name, status, priority, trigger summary, and action summary
2. **Given** a user creates a new rule, **When** they define a condition "event type = purchase" and action "add to segment VIP", **Then** the rule is saved and appears in the list
3. **Given** a user wants to test a rule, **When** they click "Test" and select a sample profile, **Then** they see whether the rule would trigger and what actions would execute
4. **Given** a user edits rule priority, **When** they change it, **Then** the execution order updates accordingly
5. **Given** a user deactivates a rule, **When** they toggle it off, **Then** the rule stops executing until re-enabled

---

### User Story 5 - Definitions Manager (Actions & Conditions) (Priority: P2)

A technical marketing user needs to manage the action types and condition types available in the CDP. They access a Definitions page with two tabs: Actions and Conditions. Each tab shows a searchable list of definitions with name, description, tags, and system tags. They can view definition details, create custom definitions, and understand which rules use each definition.

**Why this priority**: Definitions (actions and conditions) are the building blocks for rules and segments. Managing them requires visibility into what's available and how they're used. Backend exists, no UI.

**Independent Test**: Can be tested by viewing all action/condition definitions, searching by name or tag, and viewing the detail page of a specific definition.

**Acceptance Scenarios**:

1. **Given** a user opens the Definitions page, **When** they select the "Actions" tab, **Then** they see all action definitions with name, description, plugin, and tags
2. **Given** a user opens the "Conditions" tab, **When** they search for "profile", **Then** only condition definitions matching "profile" are displayed
3. **Given** a user clicks on a definition, **When** the detail view opens, **Then** they see the full definition including parameters, tags, system tags, and which rules reference it
4. **Given** a user creates a custom action definition, **When** they fill in the required metadata and save, **Then** the new definition appears in the list and is available for rule creation

---

### User Story 6 - Goals & Campaign Tracking (Priority: P3)

A campaign manager needs to define goals with start/end conditions and track their completion rates. They access a Goals page to create goals tied to campaigns, set entry conditions (e.g., "user views product page") and target conditions (e.g., "user completes purchase"), define date ranges, and view goal reports showing conversion funnels with rates and trends.

**Why this priority**: Goals provide measurable business outcomes for CDP activities. While valuable, they depend on profiles, segments, events, and rules being functional first.

**Independent Test**: Can be tested by creating a goal with entry and target conditions, then viewing the goal report showing conversion metrics.

**Acceptance Scenarios**:

1. **Given** a user opens the Goals page, **When** it loads, **Then** they see all goals with name, campaign, status, date range, and conversion rate
2. **Given** a user creates a new goal, **When** they define entry/target conditions and date range, **Then** the goal is saved and tracking begins
3. **Given** a user views a goal report, **When** the report loads, **Then** they see conversion funnel, rate over time, and count of profiles at each stage

---

### User Story 7 - Profile Properties Manager (Priority: P3)

A data governance lead needs to manage the schema of profile properties — viewing all existing properties (system and custom), creating new custom properties with proper types and metadata, configuring merge strategies for when profiles are combined, and organizing properties with tags. They need to see which properties are system-defined vs custom, and understand property value types and ranges.

**Why this priority**: Property management ensures data quality and consistency. It's important for governance but most users interact with properties indirectly through profiles and segments.

**Independent Test**: Can be tested by viewing all properties, creating a new custom property with a specific value type, and verifying it appears in the property list and is available in segment builder conditions.

**Acceptance Scenarios**:

1. **Given** a user opens the Properties page, **When** it loads, **Then** they see all properties grouped by category with name, type, scope, and system/custom indicator
2. **Given** a user creates a new custom property, **When** they specify name, value type, merge strategy, and tags, **Then** the property is created and immediately available for use
3. **Given** a user views a property detail, **When** it loads, **Then** they see the full metadata including value type, ranges, merge strategy, automatic mappings, and which segments use it

---

### User Story 8 - Sessions & Personas Explorer (Priority: P3)

A support agent or analyst needs to view customer sessions (browsing sessions with event timelines) and personas (archetypes for testing). They access a Sessions tab within profile details showing all sessions with timestamps, event counts, and durations. Separately, a Personas page allows creating and managing test personas that can be used to preview segment membership and rule execution without affecting real data.

**Why this priority**: Sessions provide detailed behavioral context. Personas are useful for testing. Both have backend support but no UI.

**Independent Test**: Can be tested by viewing a profile's sessions, drilling into a session to see its event timeline, and creating a test persona.

**Acceptance Scenarios**:

1. **Given** a user views a profile's Sessions tab, **When** it loads, **Then** they see all sessions with start time, duration, event count, and scope
2. **Given** a user clicks on a session, **When** the detail view opens, **Then** they see a chronological timeline of all events in that session
3. **Given** a user opens the Personas page, **When** they create a new persona with specific properties, **Then** the persona is saved and can be used for segment/rule testing

---

### User Story 9 - Lists & Static Grouping (Priority: P3)

A marketing coordinator needs to create and manage static lists of profiles for targeted operations (e.g., event attendee lists, manual exclusion lists). They access a Lists page to create named lists, add/remove profiles manually or via search results, and use lists as conditions in segments or rules.

**Why this priority**: Lists complement dynamic segments with manual curation. Backend fully supports lists but no UI exists.

**Independent Test**: Can be tested by creating a list, adding profiles to it, and verifying the list appears with correct member count.

**Acceptance Scenarios**:

1. **Given** a user opens the Lists page, **When** it loads, **Then** they see all lists with name, description, type, and member count
2. **Given** a user creates a new list, **When** they name it and add profiles, **Then** the list is saved with the associated profiles
3. **Given** a user views a list detail, **When** they search for profiles to add, **Then** they can add/remove profiles and the count updates

---

### User Story 10 - Labels Management (Priority: P2)

A marketing coordinator needs to tag customer profiles with labels for flexible, cross-cutting categorization (e.g., "VIP", "At Risk", "Trade Show 2026 Lead"). They access a Labels page to create named labels with optional colors and descriptions, then apply labels to individual profiles or in bulk from the profiles list. Labels are usable as filter criteria in profile search and as conditions in segment builder.

**Why this priority**: Labels fill a gap between static lists and dynamic segments — they provide lightweight, human-driven tagging that marketing teams use daily. The frontend stub already exists; this requires backend endpoints + wiring the UI.

**Independent Test**: Can be tested by creating a label, applying it to a profile, then filtering profiles by that label.

**Acceptance Scenarios**:

1. **Given** a user opens the Labels page, **When** it loads, **Then** they see all labels with name, color, description, and usage count (number of profiles tagged)
2. **Given** a user creates a new label, **When** they provide a name and optional color/description, **Then** the label is saved and available for tagging
3. **Given** a user views a profile, **When** they click "Add Label", **Then** they can select from existing labels and the label is applied to the profile
4. **Given** a user searches profiles, **When** they filter by label "VIP", **Then** only profiles with the "VIP" label are shown

---

### User Story 11 - Consent Management (Priority: P2)

A compliance officer needs to manage customer consent preferences across communication channels (email, SMS, WhatsApp, push notifications). They access a Consent page to view aggregate consent statistics (opt-in rates per channel), search for specific consent records, and view/update individual profile consent status. Per-profile consent details are also accessible from the profile detail page.

**Why this priority**: Consent management is essential for regulatory compliance (GDPR, CAN-SPAM). The frontend stub exists; this requires backend endpoints + wiring the UI.

**Independent Test**: Can be tested by viewing consent statistics, updating a profile's consent for a channel, and verifying the change is reflected.

**Acceptance Scenarios**:

1. **Given** a user opens the Consent page, **When** it loads, **Then** they see aggregate consent statistics: opt-in count per channel, overall opt-in rate, recent consent changes
2. **Given** a user searches for a profile's consent, **When** they find it, **Then** they see the consent status per channel (granted/denied/revoked) with timestamps
3. **Given** a user updates consent for a profile, **When** they change email consent from "granted" to "revoked", **Then** the change is saved with a timestamp and audit trail
4. **Given** a user views a profile detail, **When** they open the Consent tab, **Then** they see all consent records for that profile with history

---

### User Story 12 - CDP Overview Dashboard (Priority: P2)

An operations director needs a high-level overview of their CDP data health and activity. They access a CDP Dashboard showing: total profiles, segment distribution, recent event volume, active rules count, and data quality indicators. Key metrics are visualized with charts showing trends over time, and quick-action cards let them navigate to any CDP entity.

**Why this priority**: A dashboard provides at-a-glance situational awareness across the entire CDP. It's the landing page for the CDP module and drives navigation to all sub-features.

**Independent Test**: Can be tested by viewing the dashboard, verifying all metric cards show real data, and confirming navigation cards link to the correct sub-pages.

**Acceptance Scenarios**:

1. **Given** a user opens the CDP module, **When** the dashboard loads, **Then** they see metric cards for total profiles, total segments, recent events (24h), and active rules
2. **Given** the dashboard is loaded, **When** they view the activity chart, **Then** they see event volume trend for the selected time range
3. **Given** a user clicks a navigation card (e.g., "Segments"), **When** clicked, **Then** they navigate to the Segments management page

---

### Edge Cases

- What happens when a user tries to delete a segment that is referenced by active rules? The system must warn and show dependent entities before allowing deletion.
- How does the system handle profiles with missing required fields during import? Invalid rows should be skipped with error details in the import report.
- What happens when two users edit the same segment simultaneously? The last save wins, with a notification if the segment was modified since it was loaded.
- How does the system behave when Unomi is unreachable? All CDP pages should show a clear connection error state with retry options rather than blank screens.
- What happens when a segment condition references a property that has been deleted? The segment builder should flag orphaned conditions with a warning.
- How does the rule test feature handle rules with side effects (e.g., sending webhooks)? Testing mode must execute in dry-run — showing what would happen without executing actions.
- What happens when bulk-importing 100,000+ profiles? The system should process imports asynchronously with a progress tracker and not block the UI.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a CDP navigation structure with dedicated pages for Profiles, Segments, Events, Rules, Definitions, Goals, Properties, Sessions, Personas, Lists, and a Dashboard
- **FR-002**: System MUST enforce organization-level data isolation — users can only see and manage CDP entities belonging to their organization
- **FR-003**: System MUST display profile data in a searchable, filterable table with pagination supporting at least 10,000 profiles
- **FR-004**: System MUST provide a profile detail view showing all properties, event history, session timeline, segment memberships, and consent records
- **FR-005**: System MUST allow creating, editing, and deleting profiles with validation on required fields
- **FR-006**: System MUST support bulk profile import from CSV/Excel with column mapping, validation, and progress reporting
- **FR-007**: System MUST support profile merging with a side-by-side comparison view for conflict resolution
- **FR-008**: System MUST provide a visual segment builder supporting AND/OR condition groups, all profile property types, and all operator types (string, numeric, date, boolean, array, existence)
- **FR-009**: System MUST show real-time segment preview with matching profile count and sample list before saving
- **FR-010**: System MUST support segment duplication, activation/deactivation toggle, and deletion with dependency warnings
- **FR-011**: System MUST display events in a searchable, filterable timeline with event type, profile, timestamp, source, and full property detail
- **FR-012**: System MUST provide an event type registry showing all tracked event types with frequency and last occurrence
- **FR-013**: System MUST provide a rules management interface with visual condition and action editors
- **FR-014**: System MUST support rule testing in dry-run mode against sample profiles without executing side effects
- **FR-015**: System MUST display action and condition definitions with search, tag filtering, and detail views showing parameters and rule references
- **FR-016**: System MUST allow creating and managing goals with entry/target conditions, date ranges, and conversion reporting
- **FR-017**: System MUST provide a profile properties management view showing all properties with type, category, merge strategy, and system/custom classification
- **FR-018**: System MUST allow creating custom profile properties with value type, merge strategy, tags, and optional ranges
- **FR-019**: System MUST display profile sessions with event timelines within the profile detail view
- **FR-020**: System MUST provide persona management for creating test profiles that can preview segment/rule behavior
- **FR-021**: System MUST provide list management with creation, profile association, and member count display
- **FR-022**: System MUST display a CDP overview dashboard with aggregate metrics, activity trends, and navigation to all sub-features
- **FR-023**: System MUST support profile export from any filtered view in standard formats (CSV, JSON)
- **FR-024**: System MUST handle Unomi connectivity failures gracefully with clear error states and retry mechanisms on all CDP pages
- **FR-025**: System MUST warn users before deleting entities that are referenced by other entities (e.g., segments used in rules)
- **FR-026**: System MUST provide a backend API for label CRUD operations (create, list, get, update, delete) scoped to the organization
- **FR-027**: System MUST allow applying and removing labels on individual profiles and in bulk
- **FR-028**: System MUST support label-based filtering in profile search and as segment builder conditions
- **FR-029**: System MUST provide a backend API for consent record management (list, get, update per profile per channel) scoped to the organization
- **FR-030**: System MUST display aggregate consent statistics (opt-in/out rates per channel) on the Consent page
- **FR-031**: System MUST record consent change history with timestamps for audit compliance
- **FR-032**: System MUST wire the existing Attributes page (currently mock data) to the real profile properties API
- **FR-033**: All new and existing CDP pages MUST use shadcn/ui components (Table, Card, Button, Badge, Input, Modal, Pagination, etc.) from the existing component library

### Key Entities

- **Profile**: A customer record containing identity, contact, demographic, and behavioral properties. Core entity that all other entities relate to. Scoped to an organization.
- **Segment**: A dynamic group of profiles defined by conditions (AND/OR logic on profile properties). Can be active or inactive. Referenced by rules and goals.
- **Event**: A timestamped record of a customer action or system occurrence, linked to a profile and optionally a session. Has a type, source, target, and custom properties.
- **Rule**: An automation definition that triggers one or more actions when specified conditions are met. Has priority, status, and references action/condition definitions.
- **Action Definition**: A registered action type that can be executed by rules (e.g., update profile, add to segment, trigger webhook). Has parameters and tags.
- **Condition Definition**: A registered condition type that can evaluate profiles or events (e.g., profile property equals value, event type matches). Has parameters and tags.
- **Goal**: A measurable objective with entry and target conditions, date range, and conversion tracking. Tied to campaigns.
- **Profile Property**: A schema definition for a profile attribute, including value type, merge strategy, ranges, and tags. Can be system-defined or custom.
- **Session**: A browsing or interaction session for a profile, containing a sequence of events within a time window.
- **Persona**: A test profile archetype used for previewing segment membership and rule behavior without affecting real data.
- **List**: A static, manually curated group of profiles for targeted operations.
- **Label**: A named tag with optional color and description that can be applied to profiles for flexible categorization. Scoped to an organization.
- **Consent Record**: A per-profile, per-channel consent status (granted/denied/revoked) with timestamps and audit history. Channels include email, SMS, WhatsApp, and push notifications.
- **Scope**: An organizational boundary that isolates all CDP data per tenant.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can find any customer profile within 5 seconds using search or filters
- **SC-002**: Users can build and preview a multi-condition segment in under 2 minutes
- **SC-003**: All 13 CDP entity types (profiles, segments, events, rules, goals, definitions, properties, sessions, personas, lists, labels, consent, scopes) are manageable through the UI
- **SC-004**: Users can create an automation rule with trigger conditions and actions in under 3 minutes
- **SC-005**: The CDP dashboard loads all aggregate metrics within 3 seconds
- **SC-006**: Bulk profile import of 10,000 records completes with progress feedback and error reporting
- **SC-007**: 90% of users can navigate to any CDP sub-feature from the dashboard in under 2 clicks
- **SC-008**: Zero data leakage between organizations — entity views are always scoped to the authenticated user's organization
- **SC-009**: All CDP pages display meaningful error states when the data platform is unreachable, with retry options
- **SC-010**: Users can understand the relationship between entities (which rules use a segment, which segments reference a property) through cross-reference links

## Assumptions

- The existing backend API (botbat-apis CDP module) provides full CRUD for profiles, segments, events, rules, goals, definitions, properties, sessions, personas, lists, and scopes. New backend endpoints ARE needed for **labels** and **consent** management (currently missing).
- The target platform for the UI is **botbat-console** (React 18.2.0, TypeScript 5.3.3, React Router v6, MobX, Axios, shadcn/ui components, Tailwind CSS, i18next).
- botbat-console already has a full **shadcn/ui component library** (39 components: Button, Card, Badge, Input, Table, Modal, Pagination, SearchInput, skeleton, stats-card, etc.) using Radix UI primitives, CVA, and the cn() utility. All new pages use these existing components.
- Organization-level data isolation is already enforced at the backend via the `x-organization-id` header and scope injection. The Axios interceptor in botbat-console auto-injects this header on every request.
- The Events page is already fully implemented with Unomi integration (search, filtering, event types, statistics). It does NOT need to be rebuilt.
- The Attributes page has complete UI with mock data — it needs to be wired to the existing profile properties API (`/Profiles-properties/properties`).
- Profile merge functionality requires backend completion (currently partial). The UI will be built to the expected API contract, with graceful degradation if the endpoint isn't ready.
- Performance expectations assume Unomi is deployed with adequate resources for the organization's data volume. The UI uses server-side pagination and lazy loading.
- Internationalization (i18n) uses the existing react-i18next setup with the `customers` namespace.

## Out of Scope

- Real-time streaming of events via WebSockets (uses polling/refresh)
- Custom Unomi plugin development
- Data warehouse or external analytics integration
- Mobile-responsive layout (desktop-first for this iteration)
