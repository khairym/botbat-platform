# Tasks: Custom Hidden Plans

**Input**: Design documents from `/specs/003-hidden-plans/`
**Prerequisites**: spec.md (user stories with priorities)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Database schema changes and foundational types

- [x] T001 Add `isHidden` boolean field to Plan model in `botbat-apis/prisma/schema.prisma`
- [x] T002 Create PlanAssignment model in `botbat-apis/prisma/schema.prisma` with planId, organizationId, assignedAt, assignedBy fields
- [x] T003 Generate Prisma migration for hidden plans schema changes
- [x] T004 [P] Create hidden plan types in `botbat-apis/src/modules/billing/types/hidden-plan.types.ts`
- [x] T005 [P] Create PlanAssignment DTO in `botbat-apis/src/modules/billing/dto/plan-assignment.dto.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T006 Create PlanAssignmentService skeleton in `botbat-apis/src/modules/billing/services/plan-assignment.service.ts`
- [x] T007 Register PlanAssignmentService in `botbat-apis/src/modules/billing/billing.module.ts`
- [x] T008 Add PlanAssignmentService export to `botbat-apis/src/modules/billing/services/index.ts`
- [x] T009 Create PlanAssignmentController skeleton in `botbat-apis/src/modules/billing/controllers/plan-assignment.controller.ts`
- [x] T010 Register PlanAssignmentController in `botbat-apis/src/modules/billing/billing.module.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Admin Creates Hidden Plan (Priority: P1) 🎯 MVP

**Goal**: Allow administrators to create and manage plans with hidden visibility status

**Independent Test**: Create a plan marked as hidden and verify it does not appear in public plan listings

### Implementation for User Story 1

- [x] T011 [US1] Extend CreatePlanDto to include optional `isHidden` boolean in `botbat-apis/src/modules/billing/dto/plan.dto.ts`
- [x] T012 [US1] Extend UpdatePlanDto to include optional `isHidden` boolean in `botbat-apis/src/modules/billing/dto/plan.dto.ts`
- [x] T013 [US1] Update PlanService.createPlan() to handle isHidden field in `botbat-apis/src/modules/billing/services/plan.service.ts`
- [x] T014 [US1] Update PlanService.updatePlan() to handle isHidden field in `botbat-apis/src/modules/billing/services/plan.service.ts`
- [x] T015 [US1] Create PlanService.getPublicPlans() method that excludes hidden plans in `botbat-apis/src/modules/billing/services/plan.service.ts`
- [x] T016 [US1] Update BillingController plan listing endpoint to use getPublicPlans() for public access in `botbat-apis/src/modules/billing/controllers/billing.controller.ts`
- [x] T017 [US1] Add admin endpoint to get all plans including hidden in `botbat-apis/src/modules/billing/controllers/billing.controller.ts`
- [x] T018 [US1] Add unit tests for hidden plan creation in `botbat-apis/src/modules/billing/services/__tests__/plan.service.spec.ts`

**Checkpoint**: Hidden plans can be created and are excluded from public listings

---

## Phase 4: User Story 2 - Admin Assigns Hidden Plan to Organization (Priority: P1)

**Goal**: Enable administrators to assign hidden plans to specific organizations

**Independent Test**: Assign a hidden plan to an organization and verify the assignment is recorded

### Implementation for User Story 2

- [x] T019 [US2] Implement PlanAssignmentService.assignPlanToOrganization() in `botbat-apis/src/modules/billing/services/plan-assignment.service.ts`
- [x] T020 [US2] Implement PlanAssignmentService.getAssignmentsForPlan() in `botbat-apis/src/modules/billing/services/plan-assignment.service.ts`
- [x] T021 [US2] Implement PlanAssignmentService.getAssignmentsForOrganization() in `botbat-apis/src/modules/billing/services/plan-assignment.service.ts`
- [x] T022 [US2] Implement PlanAssignmentService.isOrganizationAssignedToPlan() in `botbat-apis/src/modules/billing/services/plan-assignment.service.ts`
- [x] T023 [US2] Add POST /plans/:planId/assignments endpoint in `botbat-apis/src/modules/billing/controllers/plan-assignment.controller.ts`
- [x] T024 [US2] Add GET /plans/:planId/assignments endpoint in `botbat-apis/src/modules/billing/controllers/plan-assignment.controller.ts`
- [x] T025 [US2] Add admin guard to plan assignment endpoints for authorization
- [x] T026 [US2] Add unit tests for plan assignment in `botbat-apis/src/modules/billing/services/__tests__/plan-assignment.service.spec.ts`

**Checkpoint**: Admins can assign hidden plans to organizations

---

## Phase 5: User Story 3 - Organization Views Their Assigned Hidden Plan (Priority: P2)

**Goal**: Organizations can see hidden plans assigned to them alongside public plans

**Independent Test**: Log in as org admin with assigned hidden plan and verify it appears in plan selector

### Implementation for User Story 3

- [x] T027 [US3] Create PlanService.getPlansForOrganization() that returns public + assigned hidden plans in `botbat-apis/src/modules/billing/services/plan.service.ts`
- [x] T028 [US3] Inject PlanAssignmentService into PlanService in `botbat-apis/src/modules/billing/services/plan.service.ts`
- [x] T029 [US3] Add GET /organizations/:orgId/available-plans endpoint in `botbat-apis/src/modules/billing/controllers/billing.controller.ts`
- [x] T030 [US3] Add organization membership guard to verify caller belongs to org
- [x] T031 [US3] Update getAllPlans currency conversion to work with getPlansForOrganization in `botbat-apis/src/modules/billing/services/plan.service.ts`
- [x] T032 [US3] Add unit tests for organization plan visibility in `botbat-apis/src/modules/billing/services/__tests__/plan.service.spec.ts`

**Checkpoint**: Organizations can see their assigned hidden plans

---

## Phase 6: User Story 4 - Organization Subscribes to Hidden Plan (Priority: P2)

**Goal**: Organizations can subscribe to hidden plans they have access to

**Independent Test**: Complete subscription checkout for a hidden plan and verify subscription is created

### Implementation for User Story 4

- [x] T033 [US4] Create SubscriptionService.validatePlanAccess() to check org can access plan in `botbat-apis/src/modules/billing/services/subscription.service.ts`
- [x] T034 [US4] Inject PlanAssignmentService into SubscriptionService in `botbat-apis/src/modules/billing/services/subscription.service.ts`
- [x] T035 [US4] Update SubscriptionService.createSubscription() to validate plan access in `botbat-apis/src/modules/billing/services/subscription.service.ts`
- [x] T036 [US4] Update subscription checkout flow to include plan access validation in `botbat-apis/src/modules/billing/controllers/billing.controller.ts`
- [x] T037 [US4] Return 403 Forbidden when org tries to subscribe to unassigned hidden plan
- [x] T038 [US4] Add unit tests for hidden plan subscription validation in `botbat-apis/src/modules/billing/services/__tests__/subscription.service.spec.ts`

**Checkpoint**: Organizations can subscribe to hidden plans with proper access control

---

## Phase 7: User Story 5 - Admin Manages Hidden Plan Assignments (Priority: P3)

**Goal**: Administrators can view, add, and remove organization assignments for hidden plans

**Independent Test**: View assignment list, add/remove organizations from a hidden plan

### Implementation for User Story 5

- [x] T039 [US5] Implement PlanAssignmentService.removeAssignment() in `botbat-apis/src/modules/billing/services/plan-assignment.service.ts`
- [x] T040 [US5] Add DELETE /plans/:planId/assignments/:orgId endpoint in `botbat-apis/src/modules/billing/controllers/plan-assignment.controller.ts`
- [x] T041 [US5] Implement PlanAssignmentService.getAssignmentHistory() with assignedBy info in `botbat-apis/src/modules/billing/services/plan-assignment.service.ts`
- [x] T042 [US5] Add GET /organizations/:orgId/plan-assignments endpoint in `botbat-apis/src/modules/billing/controllers/plan-assignment.controller.ts`
- [x] T043 [US5] Add unit tests for assignment management in `botbat-apis/src/modules/billing/services/__tests__/plan-assignment.service.spec.ts`

**Checkpoint**: Full CRUD for plan assignments complete

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Integration, edge cases, and refinements

- [ ] T044 Handle edge case: active subscription when assignment revoked (subscription continues)
- [ ] T045 Handle edge case: hidden plan soft-delete (existing subscriptions continue)
- [ ] T046 Include assigned hidden plans in upgrade/downgrade plan options in `botbat-apis/src/modules/billing/services/downgrade-validation.service.ts`
- [ ] T047 Add audit logging for plan assignment changes
- [ ] T048 Run all billing module tests and fix any regressions
- [ ] T049 Manual validation of hidden plan flow end-to-end

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - US1 and US2 are both P1 and can run in parallel
  - US3 and US4 are P2 and can run after US1/US2 (need hidden plans to exist)
  - US5 is P3 and can run after US2 (needs assignment infrastructure)
- **Polish (Phase 8)**: Depends on all user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational - No dependencies on other stories
- **User Story 3 (P2)**: Depends on US1 (hidden plans exist) and US2 (assignments exist)
- **User Story 4 (P2)**: Depends on US1, US2, and US3 (visibility must work before subscription)
- **User Story 5 (P3)**: Depends on US2 (assignment infrastructure)

### Parallel Opportunities

Within each phase, tasks marked [P] can run in parallel:
- T004 and T005 (Setup types and DTOs)
- US1 and US2 can be worked on in parallel by different developers
- Within US2: T019-T022 are service methods that can be developed in parallel

---

## Parallel Example: Phase 1 Setup

```bash
# Launch parallel setup tasks:
Task: "Create hidden plan types in botbat-apis/src/modules/billing/types/hidden-plan.types.ts"
Task: "Create PlanAssignment DTO in botbat-apis/src/modules/billing/dto/plan-assignment.dto.ts"
```

## Parallel Example: User Stories 1 & 2

```bash
# With two developers, both P1 stories can start simultaneously after Foundation:
Developer A: User Story 1 (T011-T018) - Hidden plan creation
Developer B: User Story 2 (T019-T026) - Plan assignments
```

---

## Implementation Strategy

### MVP First (User Stories 1 & 2)

1. Complete Phase 1: Setup (schema + types)
2. Complete Phase 2: Foundational (service/controller skeletons)
3. Complete Phase 3: User Story 1 - Create hidden plans
4. Complete Phase 4: User Story 2 - Assign to organizations
5. **STOP and VALIDATE**: Test creating hidden plan and assigning to org
6. Deploy/demo if ready - basic hidden plan functionality works

### Incremental Delivery

1. Setup + Foundational → Foundation ready
2. Add User Story 1 → Hidden plans exist, excluded from public listings (MVP Part 1)
3. Add User Story 2 → Plans can be assigned to orgs (MVP Part 2)
4. Add User Story 3 → Orgs can see assigned plans → Deploy/Demo
5. Add User Story 4 → Orgs can subscribe → Deploy/Demo
6. Add User Story 5 → Full admin management → Deploy/Demo

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- The Plan model already has `isActive` for soft-delete; `isHidden` is a separate visibility concern
- PlanAssignment is a new junction table between Plan and Organization
- Active subscriptions are NOT affected when assignments are revoked (per edge case requirements)
