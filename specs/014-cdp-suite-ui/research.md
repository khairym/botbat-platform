# Research: CDP Suite UI

**Feature**: 014-cdp-suite-ui
**Date**: 2026-02-08

## Research Summary

All technical decisions have been resolved through codebase analysis. This is a **full-stack feature**: frontend in botbat-console (using its existing shadcn/ui component library) plus targeted backend additions in botbat-apis for labels and consent management (currently missing endpoints).

---

## Decision 1: Target Application

**Decision**: Build in **botbat-console** (the actively maintained app)

**Rationale**:
- botbat-console is the production application being actively maintained
- Already has working CDP pages for profiles, segments, and profile details
- Has established patterns: React Router v6, MobX stores, CDPService class, custom UI components, i18next
- The existing CDP service layer (`cdp.service.ts`) is already wired to the backend API

**Alternatives considered**:
- console-v2: Not the active target — botbat-console is the maintained application
- New standalone app: Rejected — would duplicate auth, org context, design system

---

## Decision 2: Routing Strategy

**Decision**: Add new CDP pages under existing `/customers/*` route group, with implementations in `pages/cdp/`

**Rationale**:
- botbat-console already uses `/customers/people`, `/customers/segments` etc. as routes
- Implementation components live in `pages/cdp/` (e.g., `pages/cdp/people/index.tsx` contains `PeopleManagement`)
- Wrapper pages in `pages/customers/` handle PageHeader + ProtectedRoute
- New entity pages follow the same two-layer pattern
- React Router v6 routes are defined in `router/routes.ts` with lazy loading

**Alternatives considered**:
- Completely new `/cdp/*` route group: Rejected — would fragment navigation from existing customers section
- Flat top-level routes: Rejected — already established under `/customers/`

---

## Decision 3: Shared Condition Builder Component

**Decision**: Extract a **reusable ConditionBuilder** component from the existing SegmentBuilder for use by segments, rules, and goals

**Rationale**:
- The existing `components/cdp/SegmentBuilder/` already has `QueryBuilderWrapper.tsx` using react-querybuilder
- `utils/unomiTransform.ts` already handles bidirectional Unomi condition transformation
- Segments, rules, and goals all use the same Unomi `booleanCondition` + `profilePropertyCondition` pattern
- Extract the condition building logic into a shared `ConditionBuilder` component; SegmentBuilder wraps it with segment-specific UI (name, description, preview)

**Alternatives considered**:
- Separate builders per entity: Rejected — duplicate code, inconsistent UX
- Keep embedded in SegmentBuilder only: Rejected — rules and goals need the same capability

---

## Decision 4: Service Layer Extension

**Decision**: Extend the existing `CDPService` class in `services/cdp.service.ts` with methods for all missing entity types

**Rationale**:
- `CDPService` is a singleton class already handling profiles, segments, events, properties
- The Axios client (`core/axios.ts`) auto-injects auth token and `x-organization-id` header
- New methods follow the exact same pattern: `async methodName(params): Promise<Response>`
- No new service files or Axios instances needed

**Missing service methods to add**:

| Entity | Methods |
|--------|---------|
| Rules | `getRules()`, `createRule(data)`, `deleteRule(id)`, `queryRules(params)` |
| Goals | `createGoal(data)`, `getGoal(id)`, `deleteGoal(id)`, `queryGoals(params)`, `getGoalReport(id)` |
| Definitions | `getActions()`, `getAction(id)`, `createAction(data)`, `deleteAction(id)`, `getConditions()`, `getCondition(id)`, `createCondition(data)`, `deleteCondition(id)` |
| Sessions | `getSessions()`, `getSession(id)`, `getProfileSessions(profileId)`, `getSessionEvents(sessionId)` |
| Personas | `getPersonas()`, `getPersona(id)`, `createPersona(data)`, `updatePersona(id, data)`, `deletePersona(id)` |
| Lists | `getLists()`, `getList(id)`, `createList(data)`, `deleteList(id)` |

---

## Decision 5: State Management Approach

**Decision**: Use **local React state** in components (existing pattern), no new MobX stores for CDP data

**Rationale**:
- Existing CDP pages (`PeopleManagement`, `SegmentsManagement`) manage all server data with `useState` + `useEffect` + service calls
- No CDP-specific MobX store exists — data is fetched on mount and managed locally
- MobX stores in botbat-console are used for cross-cutting concerns (account, global UI, campaigns), not page-specific data
- Adding a CDP MobX store would deviate from the established pattern without clear benefit

**Alternatives considered**:
- New MobX CDP store: Rejected — existing pages don't use one, would be inconsistent
- React Context for CDP state: Rejected — useState + service pattern is well-established

---

## Decision 6: Data Transformation Layer

**Decision**: Transform Unomi data shapes in the **service layer** (`cdp.service.ts`), expose TypeScript interfaces to components

**Rationale**:
- The existing `cdp.service.ts` already normalizes profile data (e.g., mapping `itemId` → `id` via `normalizeProfile`)
- Components in `pages/cdp/people/index.tsx` call `normalizeProfile()` on API responses
- New entity methods should follow the same pattern — normalize in service, return clean types
- TypeScript interfaces defined inline in `cdp.service.ts` (existing pattern)

**Alternatives considered**:
- Transform in components: Current pattern mixes this — standardize in service layer
- No transformation: Rejected — Unomi's `itemId`/`itemType`/`scope`/`version` envelope is verbose

---

## Decision 7: Navigation & Sidebar Updates

**Decision**: Add new CDP entity pages to the existing sidebar navigation under the "Customers" section

**Rationale**:
- The sidebar already has a "Customers" section with People, Segments, Events, Labels, Consent
- New entities (Rules, Definitions, Goals, Properties, Personas, Lists) are added to this section
- A "CDP Dashboard" link is added as the first item for overview access
- Sessions are accessed from within Profile detail page (not top-level nav)
- Sidebar navigation is defined in the layout component and uses CASL permission checks

**Navigation hierarchy**:
```
Customers (sidebar section)
├── Dashboard         # /customers/dashboard (new)
├── People            # /customers/people (existing)
├── Segments          # /customers/segments (existing)
├── Events            # /customers/events (upgrade from stub)
├── Rules             # /customers/rules (new)
├── Definitions       # /customers/definitions (new)
├── Goals             # /customers/goals (new)
├── Properties        # /customers/properties (new)
├── Personas          # /customers/personas (new)
└── Lists             # /customers/lists (new)
```

---

## Decision 8: Profile Import Strategy

**Decision**: Client-side CSV parsing with batched server-side creation

**Rationale**:
- Profile creation uses `POST /profiles` (one at a time)
- For bulk import, parse CSV client-side and batch `POST /profiles` requests
- Show progress as percentage of completed requests
- Limit batch concurrency to avoid overwhelming the backend
- Error rows are collected and shown in a summary report

**Alternatives considered**:
- Server-side file upload: Rejected — no backend endpoint exists for file upload
- Streaming import: Rejected — over-engineered for the current need

---

## Decision 9: Rule Dry-Run Testing

**Decision**: Client-side condition evaluation against a selected profile, with disclaimer about action execution

**Rationale**:
- Unomi does not provide a native "dry-run" endpoint for rules
- The condition builder can evaluate whether a profile's properties match the rule's condition
- Action execution (webhooks, segment updates) cannot be simulated
- Display: "This profile WOULD/WOULD NOT trigger this rule" with matched condition details
- Note: "Actions shown are what would execute. Actual execution depends on Unomi runtime."

**Alternatives considered**:
- Server-side dry-run endpoint: Rejected — would require backend development (out of scope)
- Skip testing entirely: Rejected — testing builds confidence before activating rules

---

## Decision 10: i18n Strategy

**Decision**: Add translation keys to the existing `customers` namespace JSON files

**Rationale**:
- botbat-console has a fully configured i18next setup with `en` and `ar` locales
- CDP translations already exist in `public/locales/en/customers.json`
- New pages add keys under the `customers` namespace: `customers.rules.title`, `customers.definitions.actions`, etc.
- Follow the existing pattern: `const { t } = useTranslation('customers')`

**Alternatives considered**:
- New `cdp` namespace: Rejected — existing CDP pages use the `customers` namespace
- Hardcoded strings: Rejected — botbat-console already has full i18n support

---

## Decision 11: UI Component Library

**Decision**: Use the **existing shadcn/ui components** in botbat-console for all CDP pages; create any missing shadcn components as needed

**Rationale**:
- botbat-console already has a **full shadcn/ui setup**: 39 components in `components/ui/`, Radix UI primitives, CVA (class-variance-authority), `cn()` utility in `lib/utils.ts`, `components.json` config
- Existing components include: Table (TableHead, TableBody, TableRow, TableCell), Card, Button, Badge, Input, Modal, Pagination, SearchInput, skeleton, stats-card, select, dropdown-menu, separator, scroll-area, date-time-picker, empty-state, error-state, loading-state
- Some older CDP pages use raw `<table>` HTML — these should be migrated to the shadcn `Table` component for consistency
- Missing components to create: `tabs.tsx` (for Definitions page, Profile detail tabs), `switch.tsx` (for enable/disable toggles), `dialog.tsx` (if Modal.tsx doesn't cover all confirmation needs)

**Alternatives considered**:
- Raw HTML with Tailwind: Rejected — shadcn components already exist and provide consistent styling + accessibility
- Ant Design components: Some exist in `AdvancedComponents.tsx` but are deprecated; do not introduce more

---

## Decision 12: Form Implementation

**Decision**: Use controlled inputs with React state + shadcn Input/Select components

**Rationale**:
- Existing CDP forms use `useState` + controlled inputs
- Create/edit modals use local form state objects: `const [formData, setFormData] = useState({...})`
- Validation is inline: check required fields before enabling submit button
- The shadcn Input component replaces raw HTML inputs for consistent styling

**Alternatives considered**:
- React Hook Form + Zod: Rejected — not in botbat-console's established patterns
- Formik: Rejected — not in botbat-console's stack

---

## Decision 13: Labels Backend Architecture

**Decision**: Create a new `cdp-labels` module in botbat-apis that stores labels as **Unomi profile property tags** (using the existing `properties.tags` array on profiles) with a separate labels registry stored via Unomi scoped properties

**Rationale**:
- Unomi profiles already have a `properties.tags` field (string array) that botbat-console reads
- A "label" is essentially a managed tag — the labels registry defines available tags with metadata (name, color, description)
- The registry is stored as a scoped Unomi property type or in PostgreSQL (for metadata like color that Unomi doesn't support natively)
- Applying a label = adding to `properties.tags` via `PUT /profiles/:id`
- This approach is lightweight and leverages existing Unomi capabilities

**Backend endpoints to create**:
- `GET /api/v1/labels` — List all labels for the organization
- `POST /api/v1/labels` — Create a new label
- `PUT /api/v1/labels/:id` — Update label metadata (name, color, description)
- `DELETE /api/v1/labels/:id` — Delete a label (and optionally remove from all profiles)
- `POST /api/v1/labels/:id/profiles` — Apply label to profiles (batch)
- `DELETE /api/v1/labels/:id/profiles` — Remove label from profiles (batch)
- `GET /api/v1/labels/:id/profiles` — Get profiles with this label

**Storage approach**: Labels metadata (id, name, color, description, orgId) stored in PostgreSQL via Prisma. Label-to-profile association stored in Unomi `properties.tags`.

**Alternatives considered**:
- Pure Unomi storage: Rejected — Unomi doesn't support color/description metadata on tags
- Pure PostgreSQL: Rejected — profile tags should be searchable via Unomi conditions
- Hybrid (chosen): Registry in PostgreSQL, tag application in Unomi

---

## Decision 14: Consent Backend Architecture

**Decision**: Create a new `cdp-consent` module in botbat-apis that manages consent records using Unomi's built-in `consents` field on profiles, extended with a PostgreSQL audit log

**Rationale**:
- Unomi profiles already have a `consents` field: `Record<string, ConsentValue>` where each consent has `scope`, `typeIdentifier`, `status` (GRANTED/DENIED/REVOKED), `statusDate`, `revokeDate`
- The PersonasDto in botbat-apis already references `consents?: Record<string, any>`
- Updating consent = updating `profile.consents` via `PUT /profiles/:id`
- Audit trail (who changed what when) needs PostgreSQL since Unomi only stores current state
- Aggregate statistics computed by querying profiles with consent conditions

**Backend endpoints to create**:
- `GET /api/v1/consent/stats` — Aggregate consent statistics per channel for the organization
- `GET /api/v1/consent/profiles/:profileId` — Get consent records for a specific profile
- `PUT /api/v1/consent/profiles/:profileId` — Update consent for a profile (creates audit entry)
- `GET /api/v1/consent/history/:profileId` — Get consent change history (from PostgreSQL audit log)
- `POST /api/v1/consent/export` — Export consent records (for compliance reporting)

**Storage approach**: Current consent state in Unomi `profile.consents`. Consent change audit log in PostgreSQL via Prisma.

**Alternatives considered**:
- Pure Unomi: Rejected — no audit trail capability for compliance
- Pure PostgreSQL: Rejected — consent should influence Unomi segments and rules
- Hybrid (chosen): Current state in Unomi, audit trail in PostgreSQL

---

## Decision 15: Events Page Status

**Decision**: The existing Events page is **already fully implemented** — no rebuild needed

**Rationale**:
- `pages/cdp/events/index.tsx` is a comprehensive implementation (not a stub) with:
  - Event search via `POST /events/search`
  - Event type fetching via `GET /events/types/all`
  - Pagination (20 items per page)
  - Advanced filtering (by type, user ID, date range, category, source)
  - Statistics dashboard (total events, events today, unique users, avg events/user)
  - Event timeline visualization
- Only minor enhancements may be needed (e.g., migrating to shadcn Table component)

---

## Decision 16: Attributes Page Wiring

**Decision**: The existing Attributes page has **complete UI with mock data** — wire it to the real profile properties API

**Rationale**:
- `pages/cdp/attributes/index.tsx` has full CRUD UI for 8 mock attributes
- It supports search, category filtering, data type icons, usage counts
- The backend endpoint exists: `GET/POST /Profiles-properties/properties`
- Simply replace mock data with API calls to the existing profile properties endpoints
- No UI redesign needed — just swap data source
