# Feature Specification: Custom Hidden Plans

**Feature Branch**: `003-hidden-plans`  
**Created**: 2026-02-02  
**Status**: Draft  
**Input**: User description: "Add custom hidden plans that are not displayed in the public plan selector, but once assigned to an organization, the plan becomes visible only for that org in their subscription view"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin Creates Hidden Plan (Priority: P1)

As a platform administrator, I need to create subscription plans that are not visible in the public plan selector so that I can offer custom pricing arrangements to specific enterprise clients without exposing these special rates to all users.

**Why this priority**: This is the foundation of the feature. Without the ability to create hidden plans, the entire feature cannot function. Enterprise sales often require custom pricing that shouldn't be publicly visible.

**Independent Test**: Can be fully tested by creating a plan marked as hidden and verifying it does not appear in the public plan listing, delivering immediate value for enterprise deal customization.

**Acceptance Scenarios**:

1. **Given** an administrator is creating a new plan, **When** they mark the plan as "hidden", **Then** the plan is saved with hidden visibility status
2. **Given** an existing public plan, **When** an administrator changes it to hidden, **Then** the plan no longer appears in public plan listings
3. **Given** a hidden plan exists, **When** any user views the public plan selector, **Then** the hidden plan is not displayed

---

### User Story 2 - Admin Assigns Hidden Plan to Organization (Priority: P1)

As a platform administrator, I need to assign a hidden plan to a specific organization so that the organization can subscribe to their custom negotiated pricing.

**Why this priority**: Equal priority to creating hidden plans because assignment is required for the plans to be usable. Without this, hidden plans would have no practical purpose.

**Independent Test**: Can be tested by assigning a hidden plan to an organization and verifying that organization can see and subscribe to it.

**Acceptance Scenarios**:

1. **Given** a hidden plan exists, **When** an administrator assigns it to an organization, **Then** the assignment is recorded and the organization gains access to view the plan
2. **Given** a hidden plan is assigned to Organization A, **When** Organization B views available plans, **Then** Organization B does not see the hidden plan
3. **Given** a hidden plan is assigned to multiple organizations, **When** each organization views available plans, **Then** each organization sees only the hidden plans assigned to them

---

### User Story 3 - Organization Views Their Assigned Hidden Plan (Priority: P2)

As an organization administrator, I need to see hidden plans that have been assigned to my organization so that I can review the custom pricing offered to us and make subscription decisions.

**Why this priority**: This completes the user-facing flow. Once plans are created and assigned, organizations need to see and use them.

**Independent Test**: Can be tested by logging in as an organization admin whose org has an assigned hidden plan and verifying the plan appears in their plan selector.

**Acceptance Scenarios**:

1. **Given** a hidden plan is assigned to my organization, **When** I view the plan selector, **Then** I see the hidden plan alongside any public plans
2. **Given** my organization has an active subscription to a hidden plan, **When** I view my current subscription, **Then** I see the hidden plan details
3. **Given** a hidden plan was previously assigned but later unassigned, **When** I view the plan selector, **Then** I no longer see that hidden plan (but active subscriptions remain valid)

---

### User Story 4 - Organization Subscribes to Hidden Plan (Priority: P2)

As an organization administrator, I need to subscribe to a hidden plan that has been assigned to my organization so that I can take advantage of the custom pricing negotiated for my company.

**Why this priority**: Subscription is the ultimate goal of plan visibility. Once an org can see their hidden plan, they need to subscribe to it.

**Independent Test**: Can be tested by completing a subscription checkout flow for a hidden plan and verifying the subscription is created successfully.

**Acceptance Scenarios**:

1. **Given** a hidden plan is assigned to my organization, **When** I select it and complete the subscription process, **Then** my organization is subscribed to the hidden plan
2. **Given** I am subscribed to a hidden plan, **When** I view my billing dashboard, **Then** I see the hidden plan as my current subscription with its custom pricing
3. **Given** another organization without access to this hidden plan, **When** they attempt to subscribe via direct URL manipulation, **Then** they receive an unauthorized error

---

### User Story 5 - Admin Manages Hidden Plan Assignments (Priority: P3)

As a platform administrator, I need to view and manage which organizations have access to each hidden plan so that I can maintain accurate records and adjust access as business relationships change.

**Why this priority**: Administrative oversight is important but secondary to core functionality. This enables ongoing management after initial setup.

**Independent Test**: Can be tested by viewing the assignment list for a hidden plan and adding/removing organizations.

**Acceptance Scenarios**:

1. **Given** a hidden plan with multiple organization assignments, **When** an administrator views the plan details, **Then** they see a list of all organizations with access
2. **Given** an organization's assignment needs to be revoked, **When** an administrator removes the assignment, **Then** the organization loses visibility of the plan (active subscriptions continue until cancelled)
3. **Given** a new enterprise deal is signed, **When** an administrator adds the organization to a hidden plan, **Then** the organization immediately gains access to view and subscribe

---

### Edge Cases

- What happens when an organization with an active hidden plan subscription has their assignment revoked?
  - The subscription remains active until its natural end or cancellation; they just can't resubscribe
- What happens when a hidden plan is deleted?
  - Existing subscriptions continue; the plan is soft-deleted and no longer assignable
- What happens when an organization is assigned to a hidden plan they're already subscribed to via a public plan?
  - Both plans are visible; the organization can switch if they choose
- How does plan visibility work during a plan upgrade/downgrade flow?
  - Only plans the organization has access to (public + assigned hidden) appear as options
- What happens when trying to assign a public plan as "hidden" to an organization?
  - This is unnecessary but harmless; the plan remains visible to everyone regardless

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST support marking plans as "hidden" during plan creation and editing
- **FR-002**: System MUST exclude hidden plans from the public plan selector for all users by default
- **FR-003**: System MUST allow administrators to assign hidden plans to specific organizations
- **FR-004**: System MUST allow assigning a single hidden plan to multiple organizations
- **FR-005**: System MUST display hidden plans in the plan selector only to organizations they are assigned to
- **FR-006**: System MUST allow organizations with assigned hidden plans to subscribe to those plans
- **FR-007**: System MUST prevent organizations from subscribing to hidden plans they are not assigned to
- **FR-008**: System MUST maintain existing subscriptions when a hidden plan assignment is revoked
- **FR-009**: System MUST allow administrators to view all organizations assigned to a hidden plan
- **FR-010**: System MUST allow administrators to remove organization assignments from hidden plans
- **FR-011**: System MUST include assigned hidden plans when displaying upgrade/downgrade options to an organization
- **FR-012**: System MUST show hidden plan details in the billing dashboard for organizations subscribed to them

### Key Entities

- **Plan**: Extended with visibility attribute (public/hidden) that controls default display behavior
- **Plan Assignment**: Represents the relationship between a hidden plan and an organization that has been granted access. Key attributes include the plan reference, organization reference, assignment date, and who assigned it
- **Organization**: Existing entity that can receive plan assignments and have subscriptions to hidden plans

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Hidden plans are invisible to 100% of unauthorized users in public plan listings
- **SC-002**: Organizations with assigned hidden plans can view them within 1 second of the page loading
- **SC-003**: Administrators can assign a hidden plan to an organization in under 30 seconds
- **SC-004**: 100% of subscription attempts to unassigned hidden plans are blocked with appropriate error messaging
- **SC-005**: Active subscriptions continue uninterrupted when plan assignments are revoked
- **SC-006**: Administrators can view all organization assignments for a hidden plan on a single screen

## Assumptions

- Platform administrators have a separate admin interface with elevated permissions to manage plans and assignments
- The existing plan model can be extended with a visibility/hidden flag without breaking existing functionality
- Organizations are uniquely identifiable and already exist as entities in the system
- The current subscription flow can be modified to check plan visibility/assignment before allowing subscription
- Hidden plans follow the same pricing structure (monthly/yearly) as public plans
- There is no limit to the number of hidden plans that can be created or assigned
- Hidden plan assignments are immediate and do not require organization acceptance
- Audit logging for assignment changes follows existing patterns for sensitive administrative actions
