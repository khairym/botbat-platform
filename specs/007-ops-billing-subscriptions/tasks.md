# Tasks: Ops Billing & Subscription Management

**Input**: Design documents from `/specs/007-ops-billing-subscriptions/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/billing-api.yaml

**Tests**: Not explicitly requested in specification. Test tasks omitted.

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Based on plan.md structure:
- API routes: `botbat-ops/src/app/api/admin/`
- Pages: `botbat-ops/src/app/`
- Components: `botbat-ops/src/components/billing/`
- Services: `botbat-ops/src/services/`
- Types: `botbat-ops/src/types/`
- Lib: `botbat-ops/src/lib/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization, dependencies, and core infrastructure

- [x] T001 Install Stripe SDK dependency: `npm install stripe@^14.0.0` in botbat-ops/
- [x] T002 [P] Create Stripe client configuration in botbat-ops/src/lib/stripe.ts
- [x] T003 [P] Create billing types and interfaces in botbat-ops/src/types/billing.ts
- [x] T004 [P] Create Zod validation schemas for billing entities in botbat-ops/src/lib/validations/billing.ts
- [x] T005 Add environment variables for Stripe (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET) to .env.example

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database schema, core services, and infrastructure that ALL user stories depend on

**CRITICAL**: No user story work can begin until this phase is complete

- [x] T006 Create database migration script for billing tables in botbat-ops/migrations/007_billing_subscriptions.sql (adds isHidden, syncStatus to Plan; supportAccessLevel to Organization; creates BillingAuditLog table)
- [ ] T007 Run database migration and verify schema changes
- [x] T008 [P] Create BillingAuditLog service for audit trail in botbat-ops/src/services/billing-audit.service.ts
- [x] T009 [P] Create Stripe sync utilities (product/price creation, subscription management) in botbat-ops/src/services/stripe-sync.service.ts
- [x] T010 [P] Create Stripe webhook handler route in botbat-ops/src/app/api/webhooks/stripe/route.ts (handles subscription.created/updated/deleted, invoice.paid/payment_failed)
- [x] T011 Create core billing service with shared operations in botbat-ops/src/services/billing.service.ts

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - View Organization Billing Status (Priority: P1) MVP

**Goal**: Administrators can view complete billing status (plan, subscription, support level) on organization details page

**Independent Test**: Navigate to any organization's details page and verify all billing information displays correctly

### Implementation for User Story 1

- [x] T012 [US1] Create GET /api/admin/organizations/[id]/billing endpoint in botbat-ops/src/app/api/admin/organizations/[id]/billing/route.ts
- [x] T013 [P] [US1] Create BillingStatusBadge component in botbat-ops/src/components/billing/BillingStatusBadge.tsx (shows subscription status with appropriate colors)
- [x] T014 [P] [US1] Create SubscriptionCard component in botbat-ops/src/components/billing/SubscriptionCard.tsx (displays plan name, billing dates, trial info)
- [x] T015 [P] [US1] Create SupportAccessBadge component in botbat-ops/src/components/billing/SupportAccessBadge.tsx (shows BASIC/PRIORITY/ENTERPRISE level)
- [x] T016 [US1] Create OrganizationBillingSection component in botbat-ops/src/components/billing/OrganizationBillingSection.tsx (combines all billing display components)
- [x] T017 [US1] Integrate OrganizationBillingSection into organization details page in botbat-ops/src/app/organizations/[id]/page.tsx
- [x] T018 [US1] Add TanStack Query hook for organization billing data in botbat-ops/src/hooks/useBilling.ts

**Checkpoint**: User Story 1 complete - billing status visible on organization details

---

## Phase 4: User Story 2 - Create Subscription for Organization (Priority: P1)

**Goal**: Administrators can create subscriptions with plan selection and optional free trial

**Independent Test**: Create subscription for organization without existing subscription, verify in admin panel and Stripe dashboard

### Implementation for User Story 2

- [ ] T019 [US2] Create POST /api/admin/organizations/[id]/subscription endpoint in botbat-ops/src/app/api/admin/organizations/[id]/subscription/route.ts (creates Stripe customer if needed, creates subscription)
- [ ] T020 [P] [US2] Create PlanSelector component in botbat-ops/src/components/billing/PlanSelector.tsx (dropdown/cards showing all plans including hidden)
- [ ] T021 [P] [US2] Create TrialConfigInput component in botbat-ops/src/components/billing/TrialConfigInput.tsx (trial days input with Stripe max validation)
- [ ] T022 [US2] Create SubscriptionForm component in botbat-ops/src/components/billing/SubscriptionForm.tsx (combines plan selector and trial config)
- [ ] T023 [US2] Create CreateSubscriptionDialog component in botbat-ops/src/components/billing/CreateSubscriptionDialog.tsx (modal for subscription creation flow)
- [ ] T024 [US2] Add "Create Subscription" button and dialog trigger to OrganizationBillingSection (only shows when no active subscription)
- [ ] T025 [US2] Add mutation hook for subscription creation in botbat-ops/src/hooks/useBilling.ts

**Checkpoint**: User Story 2 complete - can create subscriptions with trials

---

## Phase 5: User Story 3 - Manage Plans (View, Create, Edit) (Priority: P1)

**Goal**: Full plan CRUD with Stripe sync, including hidden plan support

**Independent Test**: Create new plan, verify syncs to Stripe, appears in subscription creation

### Implementation for User Story 3

- [ ] T026 [US3] Create GET /api/admin/plans endpoint (list with include_hidden param) in botbat-ops/src/app/api/admin/plans/route.ts
- [ ] T027 [US3] Create POST /api/admin/plans endpoint (create + Stripe sync) in botbat-ops/src/app/api/admin/plans/route.ts
- [ ] T028 [US3] Create GET /api/admin/plans/[id] endpoint in botbat-ops/src/app/api/admin/plans/[id]/route.ts
- [ ] T029 [US3] Create PATCH /api/admin/plans/[id] endpoint in botbat-ops/src/app/api/admin/plans/[id]/route.ts
- [ ] T030 [US3] Create DELETE /api/admin/plans/[id] endpoint (archive, prevent if active subscriptions) in botbat-ops/src/app/api/admin/plans/[id]/route.ts
- [ ] T031 [US3] Create PATCH /api/admin/plans/[id]/visibility endpoint in botbat-ops/src/app/api/admin/plans/[id]/visibility/route.ts
- [ ] T032 [P] [US3] Create PlanCard component in botbat-ops/src/components/billing/PlanCard.tsx (displays plan details with sync status badge)
- [ ] T033 [P] [US3] Create PlanForm component in botbat-ops/src/components/billing/PlanForm.tsx (create/edit form with all fields)
- [ ] T034 [US3] Create plans list page in botbat-ops/src/app/plans/page.tsx (table with all plans, visibility toggle, sync status)
- [ ] T035 [US3] Create plan creation page in botbat-ops/src/app/plans/new/page.tsx
- [ ] T036 [US3] Create plan edit page in botbat-ops/src/app/plans/[id]/page.tsx
- [ ] T037 [US3] Add navigation link to Plans in admin sidebar
- [ ] T038 [US3] Add TanStack Query hooks for plans CRUD in botbat-ops/src/hooks/usePlans.ts

**Checkpoint**: User Story 3 complete - full plan management with Stripe sync

---

## Phase 6: User Story 4 - Manage Subscription Lifecycle (Priority: P2)

**Goal**: Cancel, change plan, and manage subscription states

**Independent Test**: Modify existing subscription status, verify changes in admin panel and Stripe

### Implementation for User Story 4

- [ ] T039 [US4] Create POST /api/admin/subscriptions/[id]/cancel endpoint in botbat-ops/src/app/api/admin/subscriptions/[id]/cancel/route.ts (immediate or at period end)
- [ ] T040 [US4] Create POST /api/admin/subscriptions/[id]/change-plan endpoint in botbat-ops/src/app/api/admin/subscriptions/[id]/change-plan/route.ts
- [ ] T041 [US4] Create POST /api/admin/subscriptions/[id]/extend-trial endpoint in botbat-ops/src/app/api/admin/subscriptions/[id]/extend-trial/route.ts
- [ ] T042 [US4] Create GET /api/admin/subscriptions endpoint (list with filters) in botbat-ops/src/app/api/admin/subscriptions/route.ts
- [ ] T043 [US4] Create GET /api/admin/subscriptions/[id] endpoint in botbat-ops/src/app/api/admin/subscriptions/[id]/route.ts
- [ ] T044 [P] [US4] Create CancelSubscriptionDialog component in botbat-ops/src/components/billing/CancelSubscriptionDialog.tsx (immediate vs period end choice)
- [ ] T045 [P] [US4] Create ChangePlanDialog component in botbat-ops/src/components/billing/ChangePlanDialog.tsx (plan selector with proration info)
- [ ] T046 [P] [US4] Create ExtendTrialDialog component in botbat-ops/src/components/billing/ExtendTrialDialog.tsx (date picker for new trial end)
- [ ] T047 [US4] Add subscription action buttons to SubscriptionCard (cancel, change plan, extend trial based on status)
- [ ] T048 [US4] Add mutation hooks for subscription lifecycle in botbat-ops/src/hooks/useBilling.ts

**Checkpoint**: User Story 4 complete - full subscription lifecycle management

---

## Phase 7: User Story 5 - View and Manage Support Access (Priority: P2)

**Goal**: View and modify organization support access level independent of subscription

**Independent Test**: Change support access level, verify logged in audit trail

### Implementation for User Story 5

- [ ] T049 [US5] Create PATCH /api/admin/organizations/[id]/support-access endpoint in botbat-ops/src/app/api/admin/organizations/[id]/support-access/route.ts
- [ ] T050 [US5] Create SupportAccessForm component in botbat-ops/src/components/billing/SupportAccessForm.tsx (dropdown with BASIC/PRIORITY/ENTERPRISE)
- [ ] T051 [US5] Add support access section to OrganizationBillingSection with edit capability
- [ ] T052 [US5] Add mutation hook for support access update in botbat-ops/src/hooks/useBilling.ts

**Checkpoint**: User Story 5 complete - support access management working

---

## Phase 8: User Story 6 - Sync Plans with Stripe (Priority: P3)

**Goal**: Manual sync capability with visibility into sync status

**Independent Test**: Create plan in Stripe directly, verify can import/sync to local database

### Implementation for User Story 6

- [ ] T053 [US6] Create POST /api/admin/plans/[id]/sync endpoint in botbat-ops/src/app/api/admin/plans/[id]/sync/route.ts
- [ ] T054 [US6] Create POST /api/admin/plans/sync endpoint (bulk sync) in botbat-ops/src/app/api/admin/plans/sync/route.ts
- [ ] T055 [US6] Create POST /api/sync/stripe/subscriptions endpoint in botbat-ops/src/app/api/sync/stripe/subscriptions/route.ts (reconcile subscription states)
- [ ] T056 [P] [US6] Create SyncStatusIndicator component in botbat-ops/src/components/billing/SyncStatusIndicator.tsx (shows synced/pending/error with last sync time)
- [ ] T057 [US6] Add sync button and status indicator to plan cards and plan edit page
- [ ] T058 [US6] Add bulk sync action to plans list page header
- [ ] T059 [US6] Add mutation hooks for sync operations in botbat-ops/src/hooks/usePlans.ts

**Checkpoint**: User Story 6 complete - Stripe sync visibility and manual triggers

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Audit logging UI, error handling, and final polish

- [ ] T060 [P] Create BillingAuditLog component in botbat-ops/src/components/billing/BillingAuditLog.tsx (table showing audit entries)
- [ ] T061 Create GET /api/billing/audit-logs endpoint in botbat-ops/src/app/api/billing/audit-logs/route.ts
- [ ] T062 Add audit log section to OrganizationBillingSection (shows billing history for that org)
- [ ] T063 Add error boundary and loading states to all billing components
- [ ] T064 Verify all billing operations create audit log entries
- [ ] T065 Run quickstart.md validation scenarios manually
- [ ] T066 Verify webhook processing for all Stripe event types

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup - BLOCKS all user stories
- **User Stories (Phase 3-8)**: All depend on Foundational completion
  - US1 (View Billing): No story dependencies
  - US2 (Create Subscription): No story dependencies (can use mock plan data)
  - US3 (Manage Plans): No story dependencies
  - US4 (Subscription Lifecycle): Depends on US2 for subscription to manage
  - US5 (Support Access): No story dependencies
  - US6 (Stripe Sync): Depends on US3 for plans to sync
- **Polish (Phase 9)**: Depends on all user stories

### User Story Dependencies

```
Phase 2 (Foundational)
        │
        ├──► US1 (View Billing) ──────────────────┐
        │                                          │
        ├──► US2 (Create Subscription) ──► US4 (Lifecycle)
        │                                          │
        ├──► US3 (Manage Plans) ──────► US6 (Sync)│
        │                                          │
        └──► US5 (Support Access) ────────────────┤
                                                   │
                                                   ▼
                                          Phase 9 (Polish)
```

### Parallel Opportunities

- **Within Setup**: T002, T003, T004 can run in parallel
- **Within Foundational**: T008, T009, T010 can run in parallel
- **User Stories**: US1, US2, US3, US5 can all start in parallel after Foundational
- **Within Each Story**: Component tasks marked [P] can run in parallel

---

## Parallel Example: Phase 5 (User Story 3)

```bash
# After API endpoints created (T026-T031), launch UI components in parallel:
Task: "Create PlanCard component in botbat-ops/src/components/billing/PlanCard.tsx"
Task: "Create PlanForm component in botbat-ops/src/components/billing/PlanForm.tsx"

# These can run at the same time since they're independent files
```

---

## Implementation Strategy

### MVP First (User Stories 1, 2, 3 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL)
3. Complete Phase 3: US1 - View Billing Status
4. Complete Phase 4: US2 - Create Subscription
5. Complete Phase 5: US3 - Manage Plans
6. **STOP and VALIDATE**: All P1 stories complete, core billing functional
7. Deploy/demo MVP

### Incremental Delivery

| Increment | Stories | Value Delivered |
|-----------|---------|-----------------|
| MVP | US1, US2, US3 | View billing, create subscriptions, manage plans |
| +Lifecycle | US4 | Cancel/change subscriptions |
| +Support | US5 | Support access management |
| +Sync | US6 | Manual Stripe sync capability |
| +Polish | - | Audit UI, error handling |

### Parallel Team Strategy

With 2 developers after Foundational:
- Developer A: US1 (View) → US4 (Lifecycle)
- Developer B: US3 (Plans) → US2 (Create) → US6 (Sync)
- Either: US5 (Support Access) when available

---

## Task Summary

| Phase | Task Count | Parallelizable |
|-------|------------|----------------|
| Setup | 5 | 3 |
| Foundational | 6 | 3 |
| US1 - View Billing | 7 | 3 |
| US2 - Create Subscription | 7 | 2 |
| US3 - Manage Plans | 13 | 2 |
| US4 - Subscription Lifecycle | 10 | 3 |
| US5 - Support Access | 4 | 0 |
| US6 - Stripe Sync | 7 | 1 |
| Polish | 7 | 1 |
| **Total** | **66** | **18** |

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Webhook handler (T010) is critical for real-time Stripe sync
- All API routes require Keycloak authentication (existing middleware)
- Audit logging must be called in every mutating operation
- Price changes in Stripe require new Price objects (prices are immutable)
