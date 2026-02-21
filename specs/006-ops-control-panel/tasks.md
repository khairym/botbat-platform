# Tasks: Botbat Ops Control Panel

**Input**: Design documents from `/specs/006-ops-control-panel/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Context**: This is a verification and completion feature - botbat-ops already has substantial implementation. Tasks focus on auditing existing code, fixing issues, and filling gaps to ensure all functional requirements are met.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Project root**: `botbat-ops/`
- **Pages**: `botbat-ops/src/app/`
- **API routes**: `botbat-ops/src/app/api/admin/`
- **Components**: `botbat-ops/src/components/`
- **Library**: `botbat-ops/src/lib/`
- **Types**: `botbat-ops/src/types/`

---

## Phase 1: Setup & Audit

**Purpose**: Verify existing implementation and identify gaps

- [ ] T001 Run TypeScript type check and fix all errors in botbat-ops/
- [ ] T002 Run ESLint and fix all linting errors in botbat-ops/
- [ ] T003 [P] Audit botbat-ops/src/types/index.ts for completeness against data-model.md
- [ ] T004 [P] Audit botbat-ops/src/lib/api.ts for all required API functions per contracts
- [ ] T005 [P] Audit botbat-ops/src/components/layout/sidebar.tsx for complete navigation

---

## Phase 2: Foundational (Shared Infrastructure)

**Purpose**: Core infrastructure that MUST be complete before user story verification

**⚠️ CRITICAL**: Fix any foundational issues before proceeding

- [ ] T006 Verify botbat-ops/src/lib/db.ts database connection pool is working
- [ ] T007 Verify botbat-ops/src/lib/auth.ts Keycloak integration is functional
- [ ] T008 [P] Ensure APIResponse<T> and PaginatedResponse<T> types in botbat-ops/src/types/index.ts match contracts
- [ ] T009 [P] Verify botbat-ops/src/lib/utils.ts has all required formatters (formatDate, formatDateTime, formatCurrency)
- [ ] T010 [P] Ensure all UI components in botbat-ops/src/components/ui/ export correctly from index.ts
- [ ] T011 Verify botbat-ops/src/app/layout.tsx and providers.tsx are properly configured

**Checkpoint**: Foundation verified - user story verification can begin

---

## Phase 3: User Story 1 - Dashboard Overview & Platform Health (Priority: P1) 🎯 MVP

**Goal**: Central dashboard displays all platform metrics, alerts, activity log, and quick actions

**Independent Test**: Login as operator, verify dashboard shows accurate stats for organizations, subscriptions, registrations, users, revenue, alerts, and activity

### API Routes for US1

- [ ] T012 [US1] Verify GET /api/admin/stats returns complete DashboardStats in botbat-ops/src/app/api/admin/stats/route.ts
- [ ] T013 [P] [US1] Verify GET /api/admin/alerts returns alerts with type filter in botbat-ops/src/app/api/admin/alerts/route.ts
- [ ] T014 [P] [US1] Verify GET /api/admin/activity returns paginated activity log in botbat-ops/src/app/api/admin/activity/route.ts

### Dashboard Page for US1

- [ ] T015 [US1] Verify organization stats widget displays total, active, suspended, newThisMonth in botbat-ops/src/app/page.tsx
- [ ] T016 [US1] Verify subscription metrics widget displays total, active, trial, pastDue, canceled in botbat-ops/src/app/page.tsx
- [ ] T017 [US1] Verify pending registrations count is prominently displayed in botbat-ops/src/app/page.tsx
- [ ] T018 [US1] Verify user metrics (total, activeToday) are displayed in botbat-ops/src/app/page.tsx
- [ ] T019 [US1] Verify revenue metrics (thisMonth, lastMonth, growth%) are displayed in botbat-ops/src/app/page.tsx
- [ ] T020 [US1] Verify alerts section shows recent alerts sorted by severity in botbat-ops/src/app/page.tsx
- [ ] T021 [US1] Verify activity log widget shows actor, event, timestamp in botbat-ops/src/app/page.tsx
- [ ] T022 [US1] Verify quick action buttons navigate to registrations, overdue payments, suspended orgs in botbat-ops/src/app/page.tsx

**Checkpoint**: Dashboard fully functional with all metrics - FR-001 through FR-007 verified

---

## Phase 4: User Story 2 - Organization Management (Priority: P1)

**Goal**: View, search, filter, and manage all organizations

**Independent Test**: Search for organizations by name/email/ID, filter by status, view organization details with all associated data

### API Routes for US2

- [ ] T023 [US2] Verify GET /api/admin/organizations returns paginated list with search in botbat-ops/src/app/api/admin/organizations/route.ts
- [ ] T024 [P] [US2] Verify organization detail endpoint returns full profile in botbat-ops/src/app/api/admin/organizations/[id]/route.ts
- [ ] T025 [P] [US2] Verify GET /api/organizations/[id]/billing returns billing info in botbat-ops/src/app/api/organizations/[id]/billing/route.ts
- [ ] T026 [P] [US2] Verify GET /api/organizations/[id]/usage returns usage metrics in botbat-ops/src/app/api/organizations/[id]/usage/route.ts

### Organization Pages for US2

- [ ] T027 [US2] Verify organizations list page with pagination in botbat-ops/src/app/organizations/page.tsx
- [ ] T028 [US2] Verify organization search by name, email, or ID in botbat-ops/src/app/organizations/page.tsx
- [ ] T029 [US2] Verify organization status filter (Active, Inactive, Suspended) in botbat-ops/src/app/organizations/page.tsx
- [ ] T030 [US2] Verify organization detail page shows full profile in botbat-ops/src/app/organizations/[id]/page.tsx
- [ ] T031 [US2] Verify organization detail shows channels, workflows, campaigns, memberships counts in botbat-ops/src/app/organizations/[id]/page.tsx
- [ ] T032 [US2] Verify billing and usage information accessible from organization detail

**Checkpoint**: Organization management fully functional - FR-008 through FR-012 verified

---

## Phase 5: User Story 3 - Subscription & Billing Management (Priority: P1)

**Goal**: View subscriptions, billing details, invoices, and payment status

**Independent Test**: View subscription list, filter by status, view subscription detail with plan and payment history, access invoices

### API Routes for US3

- [ ] T033 [US3] Verify GET /api/admin/subscriptions returns paginated list with status filter
- [ ] T034 [P] [US3] Verify subscription detail endpoint exists and returns full data
- [ ] T035 [P] [US3] Verify subscription invoices endpoint returns invoice list

### Subscription Pages for US3

- [ ] T036 [US3] Verify subscriptions list page with pagination in botbat-ops/src/app/subscriptions/page.tsx
- [ ] T037 [US3] Verify subscription status filter (Active, Trial, Past Due, Unpaid, Canceled, Paused) in botbat-ops/src/app/subscriptions/page.tsx
- [ ] T038 [US3] Verify subscription detail page shows plan, billing cycle, trial dates in botbat-ops/src/app/subscriptions/[id]/page.tsx
- [ ] T039 [US3] Verify payment failure info (count, lastAttempt, graceStatus) displayed in botbat-ops/src/app/subscriptions/[id]/page.tsx
- [ ] T040 [US3] Verify invoice list with date, amount, status in botbat-ops/src/app/subscriptions/[id]/page.tsx or billing page
- [ ] T041 [US3] Verify billing page shows current plan, payment method summary in botbat-ops/src/app/subscriptions/billing/page.tsx

**Checkpoint**: Subscription & billing management fully functional - FR-013 through FR-018 verified

---

## Phase 6: User Story 4 - Sender Registration Workflow (Priority: P1)

**Goal**: Review, approve, and reject sender registrations for compliance

**Independent Test**: View pending registrations, filter by status and channel type, complete approval/rejection workflow

### API Routes for US4

- [ ] T042 [US4] Verify GET /api/admin/registrations returns paginated list with filters
- [ ] T043 [P] [US4] Verify registration detail endpoint returns full data including documents
- [ ] T044 [P] [US4] Verify POST /api/admin/registrations/[id]/approve updates status and sets timestamp
- [ ] T045 [P] [US4] Verify POST /api/admin/registrations/[id]/reject accepts reason and updates status

### Registration Pages for US4

- [ ] T046 [US4] Verify registrations list page with pagination in botbat-ops/src/app/registrations/page.tsx
- [ ] T047 [US4] Verify registration status filter (Pending, Under Review, Approved, Rejected, Active) in botbat-ops/src/app/registrations/page.tsx
- [ ] T048 [US4] Verify registration channel type filter (WhatsApp, SMS, Email) in botbat-ops/src/app/registrations/page.tsx
- [ ] T049 [US4] Verify registration detail shows documents, sender ID, provider details in botbat-ops/src/app/registrations/[id]/page.tsx
- [ ] T050 [US4] Verify approve button updates status to Approved with timestamp in botbat-ops/src/app/registrations/[id]/page.tsx
- [ ] T051 [US4] Verify reject button requires reason and updates status to Rejected in botbat-ops/src/app/registrations/[id]/page.tsx

**Checkpoint**: Registration workflow fully functional - FR-019 through FR-023 verified

---

## Phase 7: User Story 5 - User Administration (Priority: P2)

**Goal**: Search users, view memberships, enable/disable accounts

**Independent Test**: Search users by email, view user details with organization memberships, disable and re-enable a user account

### API Routes for US5

- [ ] T052 [US5] Verify GET /api/admin/users returns paginated list with search in botbat-ops/src/app/api/admin/users/route.ts
- [ ] T053 [P] [US5] Verify user detail endpoint returns profile and memberships
- [ ] T054 [P] [US5] Verify POST /api/admin/users/[id]/disable requires reason and disables account
- [ ] T055 [P] [US5] Verify POST /api/admin/users/[id]/enable re-enables account

### User Pages for US5

- [ ] T056 [US5] Verify users list page with pagination in botbat-ops/src/app/users/page.tsx
- [ ] T057 [US5] Verify user search by email or username in botbat-ops/src/app/users/page.tsx
- [ ] T058 [US5] Verify user detail shows profile info and all organization memberships in botbat-ops/src/app/users/[id]/page.tsx
- [ ] T059 [US5] Verify disable button requires reason and immediately disables account in botbat-ops/src/app/users/[id]/page.tsx
- [ ] T060 [US5] Verify enable button re-enables disabled account in botbat-ops/src/app/users/[id]/page.tsx
- [ ] T061 [US5] Verify admin users page shows only users with admin roles in botbat-ops/src/app/users/admin/page.tsx
- [ ] T062 [US5] Verify roles page shows available roles and permissions in botbat-ops/src/app/users/roles/page.tsx

**Checkpoint**: User administration fully functional - FR-024 through FR-028 verified

---

## Phase 8: User Story 6 - Customer Support Ticket Management (Priority: P2)

**Goal**: View, respond to, and manage customer support tickets

**Independent Test**: View ticket list, filter by status/priority, send response, add internal note, update status, view statistics

### API Routes for US6

- [ ] T063 [US6] Verify GET /api/admin/support-tickets returns paginated list with filters in botbat-ops/src/app/api/admin/support-tickets/route.ts
- [ ] T064 [P] [US6] Verify GET /api/admin/support-tickets/stats returns ticket statistics
- [ ] T065 [P] [US6] Verify ticket detail endpoint returns full ticket with messages, notes
- [ ] T066 [P] [US6] Verify PATCH /api/admin/support-tickets/[id] updates status, priority, assignment
- [ ] T067 [P] [US6] Verify POST /api/admin/support-tickets/[id]/messages adds agent response
- [ ] T068 [P] [US6] Verify POST /api/admin/support-tickets/[id]/notes adds internal note
- [ ] T069 [P] [US6] Verify GET /api/admin/support-tickets/[id]/history returns audit trail
- [ ] T070 [P] [US6] Verify POST /api/admin/support-tickets/[id]/close and /reopen work correctly

### Ticket Pages for US6

- [ ] T071 [US6] Verify tickets list page with pagination in botbat-ops/src/app/customer-tickets/page.tsx
- [ ] T072 [US6] Verify ticket status filter (Open, In Progress, Waiting on Customer, Resolved, Closed) in botbat-ops/src/app/customer-tickets/page.tsx
- [ ] T073 [US6] Verify ticket priority filter (Low, Medium, High, Urgent) in botbat-ops/src/app/customer-tickets/page.tsx
- [ ] T074 [US6] Verify ticket detail shows description, message history, notes, audit trail in botbat-ops/src/app/customer-tickets/[id]/page.tsx
- [ ] T075 [US6] Verify send response form works and records message in botbat-ops/src/app/customer-tickets/[id]/page.tsx
- [ ] T076 [US6] Verify add internal note form works and is visible only to operators in botbat-ops/src/app/customer-tickets/[id]/page.tsx
- [ ] T077 [US6] Verify status/priority changes are recorded in audit history in botbat-ops/src/app/customer-tickets/[id]/page.tsx
- [ ] T078 [US6] Verify ticket assignment can be changed in botbat-ops/src/app/customer-tickets/[id]/page.tsx
- [ ] T079 [US6] Verify ticket statistics display on list page or dashboard

**Checkpoint**: Support ticket management fully functional - FR-029 through FR-034 verified

---

## Phase 9: User Story 7 - Activity Logging & Audit Trail (Priority: P3)

**Goal**: View complete audit trail with filtering by date, actor, and event type

**Independent Test**: View activity log, filter by date range, filter by actor, filter by event type

### API Routes for US7

- [ ] T080 [US7] Verify GET /api/admin/activity supports date range filter (startDate, endDate)
- [ ] T081 [P] [US7] Verify GET /api/admin/activity supports actor filter (actorId)
- [ ] T082 [P] [US7] Verify GET /api/admin/activity supports event type filter (event)

### Activity Log Enhancement for US7

- [ ] T083 [US7] Verify activity log page has date range filter controls
- [ ] T084 [US7] Verify activity log page has actor filter dropdown
- [ ] T085 [US7] Verify activity log page has event type filter dropdown
- [ ] T086 [US7] Verify organization-specific activity can be viewed from organization detail page

**Checkpoint**: Activity logging fully functional - FR-035 through FR-036 verified

---

## Phase 10: User Story 8 - Platform Alerts & Notifications (Priority: P3)

**Goal**: View and filter platform alerts, navigate to action pages

**Independent Test**: View alerts on dashboard, filter by type, click alert to navigate to relevant page

### Alert Functionality for US8

- [ ] T087 [US8] Verify alerts API returns alerts with type (warning, error, info)
- [ ] T088 [US8] Verify alerts can be filtered by type on dashboard
- [ ] T089 [US8] Verify alert click navigates to relevant management page (via actionUrl)
- [ ] T090 [US8] Verify payment failure alerts are generated when thresholds exceeded

**Checkpoint**: Alerts fully functional - FR-037 through FR-038 verified

---

## Phase 11: Polish & Cross-Cutting Concerns

**Purpose**: Navigation, UX consistency, and final verification

### Navigation & UX

- [ ] T091 Verify sidebar navigation includes all sections (Dashboard, Organizations, Subscriptions, Registrations, Users, Support, Settings) in botbat-ops/src/components/layout/sidebar.tsx
- [ ] T092 [P] Verify responsive layout works on tablet and mobile viewport sizes
- [ ] T093 [P] Verify consistent dark theme across all pages
- [ ] T094 [P] Verify all list views have working pagination

### Edge Cases

- [ ] T095 [P] Verify empty state displays when organization has no subscriptions
- [ ] T096 [P] Verify user with multiple organizations shows all memberships
- [ ] T097 [P] Verify empty state displays when filter returns no results with option to clear filters
- [ ] T098 [P] Verify operator cannot disable their own account (show error message)

### Final Verification

- [ ] T099 Run full TypeScript type check (npm run type-check) and ensure zero errors
- [ ] T100 Run quickstart.md validation - verify development server starts correctly
- [ ] T101 Manual walkthrough of all 8 user stories to verify acceptance scenarios

**Checkpoint**: All 42 functional requirements verified, 11 success criteria met

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup & Audit)**: No dependencies - start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 - BLOCKS all user stories
- **Phases 3-10 (User Stories)**: All depend on Phase 2 completion
  - P1 stories (US1-US4) should be completed first
  - P2 stories (US5-US6) can follow
  - P3 stories (US7-US8) can be done last
- **Phase 11 (Polish)**: Depends on all user stories being complete

### User Story Dependencies

- **US1 (Dashboard)**: Independent - uses data aggregated from all entities
- **US2 (Organizations)**: Independent - core entity management
- **US3 (Subscriptions)**: May reference organizations but independently testable
- **US4 (Registrations)**: May reference organizations but independently testable
- **US5 (Users)**: Independent - user management via Keycloak
- **US6 (Support Tickets)**: May reference organizations but independently testable
- **US7 (Activity Log)**: Independent - reads from ActivityLog table
- **US8 (Alerts)**: Independent - reads from Alert table

### Parallel Opportunities

**Within Phase 1 (Setup):**
```
T003, T004, T005 can run in parallel (auditing different files)
```

**Within Phase 2 (Foundational):**
```
T008, T009, T010 can run in parallel (different files)
```

**Within Each User Story Phase:**
```
API route verifications marked [P] can run in parallel
```

**Across User Stories (with multiple developers):**
```
After Phase 2 completes:
- Developer A: US1 (Dashboard) → US5 (Users)
- Developer B: US2 (Organizations) → US6 (Support)
- Developer C: US3 (Subscriptions) → US7 (Activity)
- Developer D: US4 (Registrations) → US8 (Alerts)
```

---

## Implementation Strategy

### MVP First (P1 User Stories Only)

1. Complete Phase 1: Setup & Audit
2. Complete Phase 2: Foundational
3. Complete Phase 3: US1 - Dashboard (MVP entry point)
4. **VALIDATE**: Dashboard shows all metrics correctly
5. Complete Phases 4-6: US2-US4 (remaining P1 stories)
6. **DEPLOY**: Core ops functionality ready

### Full Delivery

1. After MVP (P1 stories):
2. Complete Phase 7-8: US5-US6 (P2 stories)
3. Complete Phase 9-10: US7-US8 (P3 stories)
4. Complete Phase 11: Polish
5. **FINAL VALIDATION**: All 101 tasks complete

### Task Count by Phase

| Phase | User Story | Priority | Task Count |
|-------|------------|----------|------------|
| 1 | Setup & Audit | - | 5 |
| 2 | Foundational | - | 6 |
| 3 | US1 - Dashboard | P1 | 11 |
| 4 | US2 - Organizations | P1 | 10 |
| 5 | US3 - Subscriptions | P1 | 9 |
| 6 | US4 - Registrations | P1 | 10 |
| 7 | US5 - Users | P2 | 11 |
| 8 | US6 - Support Tickets | P2 | 17 |
| 9 | US7 - Activity Logging | P3 | 7 |
| 10 | US8 - Alerts | P3 | 4 |
| 11 | Polish | - | 11 |
| **Total** | | | **101** |

---

## Notes

- [P] tasks = different files, no dependencies within that section
- [Story] label maps task to specific user story for traceability
- Most tasks are verification/audit tasks since botbat-ops exists
- Fix tasks should be created as sub-tasks when issues are found during verification
- Each user story checkpoint confirms FR requirements are met
- Final Phase 11 confirms all success criteria (SC-001 through SC-011) are achieved
