# Tasks: CDP Suite UI

**Input**: Design documents from `/specs/014-cdp-suite-ui/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cdp-frontend-api-contracts.md, quickstart.md

**Tests**: Not explicitly requested in feature specification. Tests are omitted.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. Backend tasks (labels, consent) are in their respective user story phases.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Frontend**: `botbat-console/src/`
- **Backend**: `botbat-apis/src/modules/cdp/`
- **Translations**: `botbat-console/public/locales/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create missing shadcn/ui components, shared CDP components, and extend the service layer with all new entity methods before any page work begins.

- [x] T001 [P] Create shadcn Tabs component in `botbat-console/src/components/ui/tabs.tsx` — ALREADY EXISTS (Radix UI Tabs with full implementation)
- [x] T002 [P] Create shadcn Switch component — ALREADY EXISTS in `AdvancedComponents.tsx` (exported via index.ts)
- [x] T003 [P] Create shadcn Dialog component in `botbat-console/src/components/ui/dialog.tsx` — ALREADY EXISTS (Radix UI Dialog with full implementation)
- [x] T004 [P] Create ColorPicker component in `botbat-console/src/components/ui/color-picker.tsx` — CREATED (preset swatches + hex input)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Extend CDPService with all missing entity methods and add shared components that multiple user stories depend on. MUST complete before any user story page work.

**CRITICAL**: No user story work can begin until this phase is complete.

### Service Layer Extension

- [x] T005 Extend CDPService with Rules methods in `botbat-console/src/services/cdp.service.ts`: `getRules()`, `createRule(data)`, `deleteRule(id)`, `queryRules(params)` — follow existing profile/segment method patterns, call `/api/v1/rules` endpoints per contracts doc section 4
- [x] T006 [P] Extend CDPService with Definitions methods in `botbat-console/src/services/cdp.service.ts`: `getActions()`, `getAction(id)`, `createAction(data)`, `deleteAction(id)`, `getConditions()`, `getCondition(id)`, `createCondition(data)`, `deleteCondition(id)` — call `/api/v1/definitions/*` endpoints per contracts doc section 5
- [x] T007 [P] Extend CDPService with Goals methods in `botbat-console/src/services/cdp.service.ts`: `createGoal(data)`, `getGoal(id)`, `deleteGoal(id)`, `queryGoals(params)`, `getGoalReport(id)` — call `/api/v1/goals/*` endpoints per contracts doc section 6
- [x] T008 [P] Extend CDPService with Sessions methods in `botbat-console/src/services/cdp.service.ts`: `getSessions()`, `getSession(id)`, `getProfileSessions(profileId)`, `getSessionEvents(sessionId)` — call `/api/v1/session/*` endpoints per contracts doc section 8
- [x] T009 [P] Extend CDPService with Personas methods in `botbat-console/src/services/cdp.service.ts`: `getPersonas()`, `getPersona(id)`, `createPersona(data)`, `updatePersona(id, data)`, `deletePersona(id)` — call `/api/v1/Personas/*` endpoints per contracts doc section 9
- [x] T010 [P] Extend CDPService with Lists methods in `botbat-console/src/services/cdp.service.ts`: `getLists()`, `getList(id)`, `createList(data)`, `deleteList(id)` — call `/api/v1/lists/*` endpoints per contracts doc section 10
- [x] T011 [P] Extend CDPService with Labels methods in `botbat-console/src/services/cdp.service.ts`: `getLabels()`, `createLabel(data)`, `updateLabel(id, data)`, `deleteLabel(id)`, `applyLabelToProfiles(id, profileIds)`, `removeLabelFromProfiles(id, profileIds)`, `getLabelProfiles(id, params)` — call `/api/v1/labels/*` endpoints per contracts doc section 12
- [x] T012 [P] Extend CDPService with Consent methods in `botbat-console/src/services/cdp.service.ts`: `getConsentStats()`, `getProfileConsent(profileId)`, `updateProfileConsent(profileId, data)`, `getConsentHistory(profileId)`, `exportConsent(params)` — call `/api/v1/consent/*` endpoints per contracts doc section 13
- [x] T013 [P] Extend CDPService with Dashboard methods in `botbat-console/src/services/cdp.service.ts`: `getDashboardStats()` — aggregates from existing endpoints: profiles count, segments count, events search (24h), rules list count, goals count, lists count

### Shared Components

- [ ] T014 Extract shared ConditionBuilder component from existing SegmentBuilder into `botbat-console/src/components/cdp/ConditionBuilder/index.tsx` — reuse `QueryBuilderWrapper.tsx` logic and `utils/unomiTransform.ts` for bidirectional Unomi condition transformation. SegmentBuilder should import from this shared component. Used by segments, rules, and goals.
- [ ] T015 [P] Create MetadataDisplay component in `botbat-console/src/components/cdp/MetadataDisplay/index.tsx` — renders Unomi entity metadata (name, description, tags, system tags, enabled state, readOnly indicator) using shadcn Badge and Card components. Used by rules, definitions, goals detail views.
- [ ] T016 [P] Create EntityDependencyWarning component in `botbat-console/src/components/cdp/EntityDependencyWarning/index.tsx` — shows "Used by X rules, Y segments" warning before entity deletion with a list of dependent entities. Uses shadcn Card + Badge. Used by segment delete, rule delete, property delete, definition delete.
- [ ] T017 [P] Create ConsentManager component in `botbat-console/src/components/cdp/ConsentManager/index.tsx` — per-profile consent management showing channel consent status (email, SMS, WhatsApp, push) with toggle controls using shadcn Switch component. Used by profile detail consent tab and consent page.
- [ ] T018 [P] Create EventTimeline component in `botbat-console/src/components/cdp/EventTimeline/index.tsx` — reusable chronological event list with type badges, timestamps, and expandable property details using shadcn Card and Badge. Used by profile detail events tab and session detail view.

### Navigation & Routing

- [ ] T019 Add all new CDP routes to `botbat-console/src/router/routes.ts` — add routes for `/customers/dashboard`, `/customers/rules`, `/customers/rules/:id`, `/customers/definitions`, `/customers/goals`, `/customers/goals/:id`, `/customers/properties`, `/customers/personas`, `/customers/lists` with lazy imports and `permission: { action: "read", subject: "cdp" }` following the existing pattern
- [ ] T020 Update sidebar navigation in botbat-console layout component to add new CDP pages under "Customers" section: Dashboard, Rules, Definitions, Goals, Properties, Personas, Lists — ordered as defined in research.md Decision 7. Use Lucide icons consistent with existing sidebar items.

### Translations

- [ ] T021 [P] Add English translation keys to `botbat-console/public/locales/en/customers.json` for all new pages: dashboard, rules, definitions, goals, properties, personas, lists, labels (replace stub), consent (replace stub) — include title, description, table headers, form labels, error messages, empty states for each page
- [ ] T022 [P] Add Arabic translation keys to `botbat-console/public/locales/ar/customers.json` matching all keys added in T021

**Checkpoint**: Foundation ready — CDPService has all methods, shared components exist, routes and nav are configured, translations are in place. User story page implementation can now begin.

---

## Phase 3: User Story 1 — Profile Management Dashboard (Priority: P1) MVP

**Goal**: Complete profile CRUD with search, filtering, import, merge, export, and detail view with all tabs (properties, events, sessions, segments, labels, consent).

**Independent Test**: Create a profile, search for it, edit properties, view event history, view sessions tab, apply a label, check consent tab, export a filtered list.

### Implementation

- [ ] T023 [US1] Migrate PeopleManagement in `botbat-console/src/pages/cdp/people/index.tsx` to use shadcn Table component (TableHead, TableBody, TableRow, TableCell) instead of raw HTML `<table>` — preserve all existing functionality (search, filter, pagination, create, edit, delete)
- [ ] T024 [US1] Create ProfileImport component in `botbat-console/src/components/cdp/ProfileImport/index.tsx` — CSV upload wizard with: file selection, column-to-property mapping UI, validation preview, batched profile creation via CDPService with progress indicator, and summary report (success count, error count, error details). Use shadcn Card, Button, Input, and Dialog.
- [ ] T025 [US1] Add profile merge functionality to PeopleManagement in `botbat-console/src/pages/cdp/people/index.tsx` — multi-select profiles, "Merge" action in toolbar, side-by-side comparison modal using shadcn Dialog showing field values from each profile, user picks which values to keep, executes merge via CDPService
- [ ] T026 [US1] Add profile export functionality to PeopleManagement in `botbat-console/src/pages/cdp/people/index.tsx` — "Export" button that exports currently filtered/searched profile list as CSV or JSON via CDPService `exportProfiles()` method
- [ ] T027 [US1] Enhance ProfileDetails in `botbat-console/src/pages/cdp/profile/[id].tsx` — add shadcn Tabs component with tabs: Properties (existing, enhance grouping by category), Events (use EventTimeline component from T018), Sessions (use CDPService `getProfileSessions()`, show session list with drill-in to session events), Segments (show segment memberships), Labels (show/add/remove labels using CDPService label methods), Consent (use ConsentManager component from T017)

**Checkpoint**: Profile management is fully functional — search, filter, CRUD, import, merge, export, and rich detail view with all tabs.

---

## Phase 4: User Story 2 — Segment Builder & Management (Priority: P1)

**Goal**: Visual segment builder with AND/OR conditions, real-time preview, segment list with member counts, duplication, and activation toggle.

**Independent Test**: Create a segment with multiple conditions, preview matching profiles, save it, verify it appears in the list with correct member count. Toggle activation. Duplicate it.

### Implementation

- [ ] T028 [US2] Enhance SegmentsManagement in `botbat-console/src/pages/cdp/segments/index.tsx` — ensure it uses shadcn Table for the segments list, add member count column (via CDPService `getSegmentCount()`), add activation toggle using shadcn Switch, add duplicate action, add delete with EntityDependencyWarning (check if rules reference the segment)
- [ ] T029 [US2] Refactor SegmentBuilder in `botbat-console/src/components/cdp/SegmentBuilder/` to use the shared ConditionBuilder from T014 — SegmentBuilder wraps ConditionBuilder with segment-specific UI (name, description, scope) and adds preview functionality (matching profile count + sample list via CDPService segment preview endpoints)

**Checkpoint**: Segment management is fully functional — create, edit, preview, duplicate, toggle, delete with dependency warnings.

---

## Phase 5: User Story 12 — CDP Overview Dashboard (Priority: P2)

**Goal**: High-level CDP overview with metric cards, activity trend chart, and quick-navigation cards to all sub-features.

**Independent Test**: Navigate to `/customers/dashboard`, verify all metric cards show real data (total profiles, segments, events 24h, active rules), verify trend chart renders, verify navigation cards link correctly.

### Implementation

- [ ] T030 [US12] Create CDPDashboard implementation in `botbat-console/src/pages/cdp/dashboard/index.tsx` — use CDPService `getDashboardStats()` to fetch aggregated metrics. Render: (1) stats-card components for total profiles, total segments, events in 24h, active rules, total goals, total lists; (2) event volume trend chart using an existing chart pattern if available or a simple bar/line chart; (3) navigation cards for each CDP sub-feature (People, Segments, Events, Rules, Definitions, Goals, Properties, Personas, Lists, Labels, Consent) with icons and descriptions. Handle loading/error states with shadcn skeleton/error-state components.
- [ ] T031 [US12] Create dashboard wrapper page in `botbat-console/src/pages/customers/dashboard/index.tsx` — thin wrapper with PageHeader (title: "CDP Dashboard", icon: LayoutDashboard) + ProtectedRoute wrapping CDPDashboard component

**Checkpoint**: Dashboard shows real metrics and links to all sub-features.

---

## Phase 6: User Story 3 — Event Explorer & Tracking (Priority: P2)

**Goal**: The events page is already fully implemented. Only minor enhancements needed.

**Independent Test**: Navigate to `/customers/events`, verify real event data loads, filter by type and date, view event details, check event type registry.

### Implementation

- [ ] T032 [US3] Review and enhance EventExplorer in `botbat-console/src/pages/cdp/events/index.tsx` — migrate any raw HTML tables to shadcn Table component. Verify all existing functionality works (search, filter by type/date/category/source, statistics dashboard, event timeline, pagination). Add event type registry view showing all types with frequency and last occurrence (may already be partially implemented). No major rebuild needed per research.md Decision 15.

**Checkpoint**: Events page uses shadcn components and all features work with real Unomi data.

---

## Phase 7: User Story 10 — Labels Management (Priority: P2)

**Goal**: Full-stack label management — backend API + frontend UI for creating labels, applying to profiles, filtering by label.

**Independent Test**: Create a label with name/color, apply it to a profile, filter profiles by that label, delete the label.

### Backend Implementation

- [ ] T033 [P] [US10] Create Prisma schema for Label model — add to `botbat-apis/prisma/schema.prisma`: `Label` model with fields `id` (UUID), `name` (String), `color` (String), `description` (String?), `organizationId` (String), `createdAt` (DateTime), `updatedAt` (DateTime) with `@@unique([organizationId, name])` constraint. Run `npx prisma migrate dev`.
- [ ] T034 [US10] Create Labels DTO in `botbat-apis/src/modules/cdp/cdp-labels/labels.dto.ts` — `CreateLabelDto` (name: string required, color: string required, description?: string), `UpdateLabelDto` (name?: string, color?: string, description?: string), `ApplyLabelDto` (profileIds: string[] required) with class-validator decorators
- [ ] T035 [US10] Create Labels Service in `botbat-apis/src/modules/cdp/cdp-labels/labels.service.ts` — inject PrismaService and existing Unomi HTTP client. Implement: `findAll(orgId)` → query PostgreSQL labels table; `create(orgId, dto)` → insert into PostgreSQL; `update(id, orgId, dto)` → update PostgreSQL; `delete(id, orgId, removeFromProfiles?)` → delete from PostgreSQL + optionally remove tag from all Unomi profiles; `applyToProfiles(labelId, orgId, profileIds)` → get label name, add to each profile's `properties.tags` via Unomi PUT; `removeFromProfiles(labelId, orgId, profileIds)` → remove from `properties.tags`; `getProfilesByLabel(labelId, orgId, offset, limit)` → search Unomi profiles where `properties.tags` contains label name. Compute `profileCount` by querying Unomi.
- [ ] T036 [US10] Create Labels Controller in `botbat-apis/src/modules/cdp/cdp-labels/labels.controller.ts` — 7 endpoints per contracts doc section 12: `GET /labels`, `POST /labels`, `PUT /labels/:id`, `DELETE /labels/:id`, `POST /labels/:id/profiles`, `DELETE /labels/:id/profiles`, `GET /labels/:id/profiles`. Apply `@UseGuards(OrganizationScopeGuard)` and `@UseInterceptors(ScopeInjectionInterceptor)`. Use `@Body(ValidationPipe)` for DTOs.
- [ ] T037 [US10] Register Labels module in `botbat-apis/src/modules/cdp/cdp.module.ts` — add `LabelsController` to controllers array and `LabelsService` to providers array

### Frontend Implementation

- [ ] T038 [US10] Create LabelsManagement implementation in `botbat-console/src/pages/cdp/labels/index.tsx` — replace "coming soon" stub. Build: (1) labels list table using shadcn Table showing name (with color dot), description, profile count, created date, actions (edit, delete); (2) create label modal with name input, ColorPicker component, description textarea; (3) edit label modal; (4) delete with confirmation dialog. Use CDPService label methods from T011. Handle loading/error/empty states.
- [ ] T039 [US10] Update labels wrapper page in `botbat-console/src/pages/customers/labels/index.tsx` — ensure it uses PageHeader + ProtectedRoute pattern wrapping LabelsManagement (may already exist as a stub wrapper, update to import real implementation)

**Checkpoint**: Labels fully working end-to-end — create in UI, stored in PostgreSQL, applied to Unomi profiles, filterable.

---

## Phase 8: User Story 11 — Consent Management (Priority: P2)

**Goal**: Full-stack consent management — backend API + frontend UI for aggregate stats, per-profile consent, and audit trail.

**Independent Test**: View consent statistics page, find a profile, update email consent from granted to revoked, verify audit trail shows the change.

### Backend Implementation

- [ ] T040 [P] [US11] Create Prisma schema for ConsentAuditEntry model — add to `botbat-apis/prisma/schema.prisma`: `ConsentAuditEntry` model with fields `id` (UUID), `profileId` (String), `channel` (String), `previousStatus` (String), `newStatus` (String), `changedBy` (String), `changedAt` (DateTime), `organizationId` (String). Run `npx prisma migrate dev`.
- [ ] T041 [US11] Create Consent DTO in `botbat-apis/src/modules/cdp/cdp-consent/consent.dto.ts` — `UpdateConsentDto` (channel: ConsentChannel enum, status: ConsentStatus enum), `ConsentExportDto` (channels?: string[], status?: string, dateRange?: { from: string, to: string }) with class-validator decorators
- [ ] T042 [US11] Create Consent Service in `botbat-apis/src/modules/cdp/cdp-consent/consent.service.ts` — inject PrismaService and existing Unomi HTTP client. Implement: `getStats(orgId)` → query Unomi profiles with consent conditions to compute per-channel opt-in/denied/revoked counts; `getProfileConsent(profileId, orgId)` → fetch profile from Unomi, extract `consents` field, transform to ConsentRecord array; `updateProfileConsent(profileId, orgId, dto, changedBy)` → update Unomi `profile.consents` via PUT + create ConsentAuditEntry in PostgreSQL; `getHistory(profileId, orgId)` → query PostgreSQL ConsentAuditEntry table ordered by changedAt desc; `exportConsent(orgId, dto)` → query profiles matching consent criteria, return as CSV data
- [ ] T043 [US11] Create Consent Controller in `botbat-apis/src/modules/cdp/cdp-consent/consent.controller.ts` — 5 endpoints per contracts doc section 13: `GET /consent/stats`, `GET /consent/profiles/:profileId`, `PUT /consent/profiles/:profileId`, `GET /consent/history/:profileId`, `POST /consent/export`. Apply `@UseGuards(OrganizationScopeGuard)` and `@UseInterceptors(ScopeInjectionInterceptor)`.
- [ ] T044 [US11] Register Consent module in `botbat-apis/src/modules/cdp/cdp.module.ts` — add `ConsentController` to controllers array and `ConsentService` to providers array

### Frontend Implementation

- [ ] T045 [US11] Create ConsentManagement implementation in `botbat-console/src/pages/cdp/opt-in-out/index.tsx` — replace "coming soon" stub. Build: (1) aggregate stats section using shadcn stats-card showing opt-in rate per channel (email, SMS, WhatsApp, push) from CDPService `getConsentStats()`; (2) profile consent search — search input to find a profile, then show per-channel consent status using ConsentManager component from T017; (3) consent change history table using shadcn Table for the searched profile. Handle loading/error/empty states.
- [ ] T046 [US11] Update consent wrapper page in `botbat-console/src/pages/customers/consent/index.tsx` — ensure it uses PageHeader + ProtectedRoute pattern wrapping ConsentManagement (may already exist as a stub wrapper, update to import real implementation from `pages/cdp/opt-in-out`)

**Checkpoint**: Consent fully working end-to-end — stats displayed, per-profile consent updatable, audit trail in PostgreSQL.

---

## Phase 9: User Story 4 — Rules & Automation Engine UI (Priority: P2)

**Goal**: Rules dashboard with list, visual rule editor (condition + actions), priority management, and dry-run testing.

**Independent Test**: Create a rule with a trigger condition and action, save it, verify it appears in the rules list with correct status. Test dry-run against a sample profile. Toggle rule status.

### Implementation

- [ ] T047 [US4] Create RulesManagement implementation in `botbat-console/src/pages/cdp/rules/index.tsx` — rules list using shadcn Table with columns: name, status (active/inactive badge), priority, trigger condition summary, action summary, actions (edit, toggle, delete). Add "Create Rule" button. Use CDPService `getRules()` and `queryRules()`. Add search, pagination. Delete uses EntityDependencyWarning. Status toggle uses shadcn Switch.
- [ ] T048 [US4] Create RuleEditor component in `botbat-console/src/components/cdp/RuleEditor/index.tsx` — visual editor with: (1) metadata section (name, description, priority, tags) using shadcn Input and Card; (2) trigger condition section using shared ConditionBuilder from T014; (3) actions section — list of actions, each with action type dropdown (populated from CDPService `getActions()`) and parameter inputs; (4) execution options (raiseEventOnlyOnce flags) using shadcn Switch; (5) save/cancel buttons
- [ ] T049 [US4] Create RuleEditor page in `botbat-console/src/pages/cdp/rules/[id].tsx` — create/edit rule page that renders RuleEditor component. On create: empty state. On edit: load rule via CDPService `getRules()` and populate editor. Save calls CDPService `createRule()`.
- [ ] T050 [US4] Add rule dry-run test feature in `botbat-console/src/pages/cdp/rules/[id].tsx` — "Test Rule" button that opens a modal: select a profile (search via CDPService), evaluate the rule's condition against the profile's properties client-side (using condition evaluation logic), display "Would trigger / Would not trigger" result with matched condition details and list of actions that would execute. Display disclaimer per research.md Decision 9.
- [ ] T051 [US4] Create rules wrapper page in `botbat-console/src/pages/customers/rules/index.tsx` — thin wrapper with PageHeader (title: "Rules", icon: Zap) + ProtectedRoute wrapping RulesManagement

**Checkpoint**: Rules management fully functional — list, create/edit with visual builder, dry-run testing, toggle, delete with warnings.

---

## Phase 10: User Story 5 — Definitions Manager (Priority: P2)

**Goal**: Tabbed view of action and condition definitions with search, tag filtering, and detail view.

**Independent Test**: View all action definitions, switch to conditions tab, search by name, view definition detail showing parameters and referencing rules.

### Implementation

- [ ] T052 [US5] Create DefinitionsManager implementation in `botbat-console/src/pages/cdp/definitions/index.tsx` — use shadcn Tabs with two tabs: "Actions" and "Conditions". Each tab: (1) search input + tag filter dropdown; (2) shadcn Table listing definitions with name, description, plugin/evaluator, tags (as Badge components), system tags; (3) click row to expand/show detail panel with parameters list, and "Used by" rules section (query rules that reference this definition). Use CDPService `getActions()`, `getConditions()`. Support creating custom definitions via modal with name, description, parameters, executor/evaluator fields.
- [ ] T053 [US5] Create definitions wrapper page in `botbat-console/src/pages/customers/definitions/index.tsx` — thin wrapper with PageHeader (title: "Definitions", icon: BookOpen) + ProtectedRoute wrapping DefinitionsManager

**Checkpoint**: Definitions manager shows all actions/conditions with search, tags, details, and rule references.

---

## Phase 11: User Story 6 — Goals & Campaign Tracking (Priority: P3)

**Goal**: Goals management with entry/target conditions, date ranges, and conversion reports.

**Independent Test**: Create a goal with entry and target conditions, save it, view goal report showing conversion metrics.

### Implementation

- [ ] T054 [US6] Create GoalsManagement implementation in `botbat-console/src/pages/cdp/goals/index.tsx` — goals list using shadcn Table with columns: name, campaign, status, date range, conversion rate (if available). Add "Create Goal" button opening a modal/form with: name, description, entry condition (using ConditionBuilder), target condition (using ConditionBuilder), date range (using date-time-picker), campaign association. Use CDPService goals methods.
- [ ] T055 [US6] Create GoalDetail page in `botbat-console/src/pages/cdp/goals/[id].tsx` — goal detail/report view showing: goal metadata (MetadataDisplay), entry/target conditions displayed read-only, conversion funnel visualization (entry count → target count → rate), and period data chart if available. Use CDPService `getGoalReport()`.
- [ ] T056 [US6] Create goals wrapper page in `botbat-console/src/pages/customers/goals/index.tsx` — thin wrapper with PageHeader (title: "Goals", icon: Target) + ProtectedRoute wrapping GoalsManagement

**Checkpoint**: Goals management fully functional — create, view, report with conversion metrics.

---

## Phase 12: User Story 7 — Profile Properties Manager (Priority: P3)

**Goal**: View all profile properties, create custom ones, wire existing attributes page mock data to real API.

**Independent Test**: View all properties grouped by category, create a new custom property with value type and merge strategy, verify it appears in the list and is available in segment builder conditions.

### Implementation

- [ ] T057 [US7] Wire attributes page to real API in `botbat-console/src/pages/cdp/attributes/index.tsx` — replace mock data with CDPService calls to profile properties endpoints (`GET /api/v1/Profiles-properties/properties`). Preserve existing UI (search, category filtering, data type icons, usage counts). Add "Create Property" functionality using a modal with: name, value type (string/integer/date/boolean dropdown), merge strategy dropdown, tags input, optional ranges. Use CDPService `createProfileProperty()`. Ensure shadcn components are used for table and forms.
- [ ] T058 [US7] Create properties wrapper page in `botbat-console/src/pages/customers/properties/index.tsx` — thin wrapper with PageHeader (title: "Properties", icon: Settings) + ProtectedRoute wrapping the attributes/properties implementation. Note: this wrapper routes to the existing `pages/cdp/attributes/index.tsx` component (properties = attributes in this context).

**Checkpoint**: Properties page shows real data from API, supports creating custom properties.

---

## Phase 13: User Story 8 — Sessions & Personas Explorer (Priority: P3)

**Goal**: Sessions tab in profile detail (already handled in US1 T027) plus standalone personas management page.

**Independent Test**: View a profile's sessions tab, drill into a session to see its events. Create a test persona with specific properties, verify it's saved.

### Implementation

- [ ] T059 [US8] Create PersonasManagement implementation in `botbat-console/src/pages/cdp/personas/index.tsx` — personas list using shadcn Table with columns: name (from properties.firstName + lastName), email, segment count, actions (edit, delete). Add "Create Persona" button opening a modal with property inputs (firstName, lastName, email, plus custom key-value pairs). Edit modal pre-populates from existing persona. Use CDPService personas methods. Add search functionality.
- [ ] T060 [US8] Create personas wrapper page in `botbat-console/src/pages/customers/personas/index.tsx` — thin wrapper with PageHeader (title: "Personas", icon: UserCog) + ProtectedRoute wrapping PersonasManagement

**Checkpoint**: Personas page fully functional. Sessions tab already implemented in US1 (T027).

---

## Phase 14: User Story 9 — Lists & Static Grouping (Priority: P3)

**Goal**: Create and manage static lists of profiles for targeted operations.

**Independent Test**: Create a list, add profiles to it by search, verify list shows correct member count, remove a profile.

### Implementation

- [ ] T061 [US9] Create ListsManagement implementation in `botbat-console/src/pages/cdp/lists/index.tsx` — lists table using shadcn Table with columns: name, description, type, member count, actions (view, delete). Add "Create List" button opening a modal with name, description inputs. List detail view: show associated profiles with search-to-add functionality (search profiles via CDPService, add to list). Remove profiles from list. Use CDPService lists methods.
- [ ] T062 [US9] Create lists wrapper page in `botbat-console/src/pages/customers/lists/index.tsx` — thin wrapper with PageHeader (title: "Lists", icon: ListChecks) + ProtectedRoute wrapping ListsManagement

**Checkpoint**: Lists management fully functional — create, add/remove profiles, view members.

---

## Phase 15: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories — error handling, consistency, and final validation.

- [ ] T063 [P] Add Unomi connectivity error handling pattern to all new CDP pages — when API calls fail with 500 (Unomi unreachable), display shadcn error-state component with "CDP service is temporarily unavailable" message and a "Retry" button. Apply to: RulesManagement, DefinitionsManager, GoalsManagement, CDPDashboard, LabelsManagement, ConsentManagement, PersonasManagement, ListsManagement, and PropertiesManager.
- [ ] T064 [P] Ensure all new CDP pages have proper loading states using shadcn skeleton component — table skeleton for list pages, card skeleton for dashboard, form skeleton for editors. Apply consistently across all pages created in phases 3-14.
- [ ] T065 [P] Verify CASL permission checks on all new CDP routes — ensure non-CDP users cannot access `/customers/*` routes. Test by checking that ProtectedRoute with `action="read" subject="cdp"` is applied on all wrapper pages.
- [ ] T066 Verify organization data isolation — switch organizations in the UI and confirm all CDP data (profiles, segments, rules, labels, consent, etc.) changes to the new organization's scope. Verify `x-organization-id` header is sent on all new CDPService methods.
- [ ] T067 Run quickstart.md verification checklist — execute all 17 verification items from `specs/014-cdp-suite-ui/quickstart.md` to confirm end-to-end functionality of backend (labels API, consent API, consent stats) and frontend (all 13 CDP pages).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately. Creates shadcn components.
- **Foundational (Phase 2)**: Depends on Phase 1 completion (shared components need shadcn Tabs/Switch). BLOCKS all user stories.
- **US1 Profile Management (Phase 3)**: Depends on Phase 2. MVP — do this first.
- **US2 Segment Builder (Phase 4)**: Depends on Phase 2 + T014 (ConditionBuilder). Can run in parallel with US1.
- **US12 Dashboard (Phase 5)**: Depends on Phase 2. Can run in parallel with US1/US2.
- **US3 Events (Phase 6)**: Depends on Phase 2. Can run in parallel with any story.
- **US10 Labels (Phase 7)**: Depends on Phase 2 + backend work (T033-T037 must complete before T038-T039). Backend tasks can start in Phase 1 timeframe.
- **US11 Consent (Phase 8)**: Depends on Phase 2 + backend work (T040-T044 must complete before T045-T046). Backend tasks can start in Phase 1 timeframe.
- **US4 Rules (Phase 9)**: Depends on Phase 2 + T014 (ConditionBuilder) + T006 (Definitions service methods for action type dropdown in rule editor).
- **US5 Definitions (Phase 10)**: Depends on Phase 2. Can run in parallel with other stories.
- **US6 Goals (Phase 11)**: Depends on Phase 2 + T014 (ConditionBuilder).
- **US7 Properties (Phase 12)**: Depends on Phase 2. Can run in parallel with other stories.
- **US8 Sessions & Personas (Phase 13)**: Depends on Phase 2 + T027 (sessions tab in profile detail from US1).
- **US9 Lists (Phase 14)**: Depends on Phase 2. Can run in parallel with other stories.
- **Polish (Phase 15)**: Depends on all user stories being complete.

### User Story Dependencies

- **US1 (Profiles)**: Independent after foundational phase — MVP target
- **US2 (Segments)**: Independent after foundational (uses ConditionBuilder from T014)
- **US12 (Dashboard)**: Independent — aggregates data from existing endpoints
- **US3 (Events)**: Independent — enhancement of existing page only
- **US10 (Labels)**: Requires backend T033-T037 before frontend T038-T039
- **US11 (Consent)**: Requires backend T040-T044 before frontend T045-T046
- **US4 (Rules)**: Depends on ConditionBuilder (T014) and Definitions service (T006)
- **US5 (Definitions)**: Independent after foundational
- **US6 (Goals)**: Depends on ConditionBuilder (T014)
- **US7 (Properties)**: Independent after foundational
- **US8 (Personas)**: Sessions tab depends on US1 T027; personas page is independent
- **US9 (Lists)**: Independent after foundational

### Within Each User Story

- Backend tasks (if any) before frontend tasks
- Service methods (Phase 2) before page components
- Implementation page before wrapper page
- Core functionality before enhancements

### Parallel Opportunities per Phase

**Phase 1**: T001, T002, T003, T004 — all in parallel (different files)
**Phase 2**: T005-T013 service methods — all in parallel (same file but independent methods). T014-T018 shared components — all in parallel (different directories). T019-T022 routes/nav/i18n — T021+T022 in parallel.
**Phase 7 backend**: T033 (Prisma) → T034 (DTO) + T035 (Service) → T036 (Controller) → T037 (register)
**Phase 8 backend**: T040 (Prisma) → T041 (DTO) + T042 (Service) → T043 (Controller) → T044 (register)

---

## Parallel Example: Foundational Phase

```
# All service extensions can be written in parallel (independent methods in same file):
Task T005: Rules service methods
Task T006: Definitions service methods
Task T007: Goals service methods
Task T008: Sessions service methods
Task T009: Personas service methods
Task T010: Lists service methods
Task T011: Labels service methods
Task T012: Consent service methods
Task T013: Dashboard service methods

# All shared components in parallel (different directories):
Task T014: ConditionBuilder
Task T015: MetadataDisplay
Task T016: EntityDependencyWarning
Task T017: ConsentManager
Task T018: EventTimeline
```

## Parallel Example: After Foundational Phase

```
# Multiple user stories can be worked on simultaneously:
Developer A: US1 (Profiles) — T023, T024, T025, T026, T027
Developer B: US10 (Labels backend) — T033, T034, T035, T036, T037
Developer C: US12 (Dashboard) — T030, T031
Developer D: US3 (Events) — T032
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (shadcn components)
2. Complete Phase 2: Foundational (service methods, shared components, routes, nav, i18n)
3. Complete Phase 3: User Story 1 (Profile Management)
4. **STOP and VALIDATE**: Test profile CRUD, search, import, merge, export, detail tabs
5. Deploy/demo if ready — profiles are the core CDP entity

### Incremental Delivery

1. Setup + Foundational → Foundation ready
2. US1 (Profiles) → Test → Deploy (MVP!)
3. US2 (Segments) + US12 (Dashboard) → Test → Deploy
4. US10 (Labels backend + frontend) + US11 (Consent backend + frontend) → Test → Deploy
5. US3 (Events) + US4 (Rules) + US5 (Definitions) → Test → Deploy
6. US6 (Goals) + US7 (Properties) + US8 (Personas) + US9 (Lists) → Test → Deploy
7. Polish → Final validation → Release

### Parallel Team Strategy

With multiple developers:

1. **All together**: Setup (Phase 1) + Foundational (Phase 2)
2. **Split after foundational**:
   - Developer A: US1 (Profiles — MVP) + US7 (Properties) + US8 (Personas)
   - Developer B: US10 (Labels backend+frontend) + US11 (Consent backend+frontend)
   - Developer C: US4 (Rules) + US5 (Definitions) + US6 (Goals)
   - Developer D: US2 (Segments) + US12 (Dashboard) + US3 (Events) + US9 (Lists)
3. **All together**: Polish (Phase 15)

---

## Notes

- [P] tasks = different files, no dependencies — can be executed in parallel
- [Story] label maps task to specific user story for traceability
- Backend tasks for Labels (T033-T037) and Consent (T040-T044) can start as early as Phase 1 since they don't depend on frontend foundational work
- The events page (US3) requires minimal work — it's already implemented; just needs shadcn migration review
- The attributes/properties page (US7) has complete UI with mock data — main task is wiring to real API
- Profile detail tabs (US1 T027) is a large task encompassing sessions, labels, consent tabs — it depends on ConsentManager (T017) and EventTimeline (T018) from the foundational phase
- All wrapper pages follow the identical thin pattern: PageHeader + ProtectedRoute + imported implementation component
