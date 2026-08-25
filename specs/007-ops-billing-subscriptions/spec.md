# Feature Specification: Ops Billing & Subscription Management

**Feature Branch**: `007-ops-billing-subscriptions`  
**Created**: 2026-02-05  
**Status**: Draft  
**Input**: User description: "In botbat-ops we need to manage plans on both our db and Stripe as well. Also we can create a subscription based on a hidden plan and enable a free trial for the subscription as per Stripe in a number of days. In the organization details page I can see the current plan and organization support access and its lifecycle, changing the status and creating a custom plan and creating a subscription for the organization within the botbat-ops admin panel."

## Overview

This feature enables botbat-ops administrators to manage billing plans and subscriptions for organizations. Plans are synchronized between the internal database and Stripe. Administrators can create custom/hidden plans, assign subscriptions with optional free trials, and manage the complete billing lifecycle from the organization details page.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View Organization Billing Status (Priority: P1)

As an ops administrator, I need to view the current billing status of an organization so I can understand their plan, subscription state, and support access level at a glance.

**Why this priority**: This is foundational - administrators must see current state before making any billing changes. Provides immediate value for customer support scenarios.

**Independent Test**: Can be fully tested by navigating to any organization's details page and verifying all billing information is displayed correctly.

**Acceptance Scenarios**:

1. **Given** I am on the organization details page, **When** the page loads, **Then** I see the current plan name, subscription status (active, trialing, past_due, canceled, etc.), billing cycle dates, and support access level.
2. **Given** an organization has an active subscription, **When** I view their details, **Then** I see the next billing date and current period end date.
3. **Given** an organization is on a free trial, **When** I view their details, **Then** I see the trial end date and days remaining prominently displayed.
4. **Given** an organization has no subscription, **When** I view their details, **Then** I see a clear indicator that no active subscription exists with an option to create one.

---

### User Story 2 - Create Subscription for Organization (Priority: P1)

As an ops administrator, I need to create a subscription for an organization, selecting from available plans (including hidden plans) and optionally enabling a free trial period.

**Why this priority**: Core functionality that enables monetization and customer onboarding. Required for business operations.

**Independent Test**: Can be tested by creating a subscription for an organization without an existing subscription and verifying it appears in both the admin panel and Stripe dashboard.

**Acceptance Scenarios**:

1. **Given** I am on an organization's details page with no active subscription, **When** I click "Create Subscription", **Then** I see a form to select a plan and configure trial options.
2. **Given** I am creating a subscription, **When** I select a plan (including hidden plans), **Then** I see the plan details (price, billing interval, features).
3. **Given** I am creating a subscription, **When** I enable free trial and specify days (e.g., 14 days), **Then** the subscription is created with a trial period matching Stripe's trial configuration.
4. **Given** I submit the subscription form, **When** the subscription is created successfully, **Then** I see a confirmation message and the organization's billing status updates immediately.
5. **Given** the organization already has an active subscription, **When** I try to create another subscription, **Then** I am prevented with a clear message explaining they must cancel or modify the existing one.

---

### User Story 3 - Manage Plans (View, Create, Edit) (Priority: P1)

As an ops administrator, I need to manage billing plans in the system, including creating custom plans that may be hidden from public view but available for specific organizations.

**Why this priority**: Plans are the foundation of the billing system. Without plan management, subscriptions cannot be created.

**Independent Test**: Can be tested by creating a new plan and verifying it syncs to Stripe and appears in the plan selection when creating subscriptions.

**Acceptance Scenarios**:

1. **Given** I navigate to the plans management section, **When** the page loads, **Then** I see a list of all plans with their name, price, billing interval, visibility status, and Stripe sync status.
2. **Given** I click "Create Plan", **When** I fill in plan details (name, price, interval, features, visibility), **Then** the plan is created in both the database and Stripe.
3. **Given** I create a plan marked as "hidden", **When** I view public-facing plan lists, **Then** the hidden plan does not appear, but it is available when creating subscriptions in the admin panel.
4. **Given** I edit an existing plan's metadata (name, features), **When** I save changes, **Then** the changes sync to Stripe and reflect in the admin panel.
5. **Given** a plan has active subscriptions, **When** I try to delete it, **Then** I am prevented with a warning showing how many organizations use this plan.

---

### User Story 4 - Manage Subscription Lifecycle (Priority: P2)

As an ops administrator, I need to manage the lifecycle of an organization's subscription, including canceling, pausing, or changing plans.

**Why this priority**: Essential for customer service operations but depends on subscription creation being functional first.

**Independent Test**: Can be tested by modifying an existing subscription's status and verifying changes reflect in both the admin panel and Stripe.

**Acceptance Scenarios**:

1. **Given** an organization has an active subscription, **When** I click "Cancel Subscription", **Then** I can choose to cancel immediately or at period end, and the status updates accordingly.
2. **Given** an organization has an active subscription, **When** I click "Change Plan", **Then** I can select a different plan and the subscription is updated with prorated billing handled by Stripe.
3. **Given** an organization's subscription is past due, **When** I view their details, **Then** I see a warning indicator and options to resolve the payment issue or manually extend access.
4. **Given** I cancel a subscription set to end at period end, **When** I view the organization before the period ends, **Then** I see the scheduled cancellation date and an option to reactivate.

---

### User Story 5 - View and Manage Support Access (Priority: P2)

As an ops administrator, I need to view and manage an organization's support access level, which may differ from their plan's default support tier.

**Why this priority**: Important for customer relationship management but not critical for basic billing operations.

**Independent Test**: Can be tested by viewing and modifying an organization's support access level independently of their subscription.

**Acceptance Scenarios**:

1. **Given** I am on the organization details page, **When** I view the support section, **Then** I see their current support access level (e.g., Basic, Priority, Enterprise).
2. **Given** an organization has standard support from their plan, **When** I upgrade their support access manually, **Then** the change is recorded and visible in the organization details.
3. **Given** I change support access level, **When** I save the change, **Then** the modification is logged with timestamp and admin who made the change.

---

### User Story 6 - Sync Plans with Stripe (Priority: P3)

As an ops administrator, I need to ensure plans in our database stay synchronized with Stripe, with visibility into sync status and ability to manually trigger sync.

**Why this priority**: Important for data integrity but the system should handle this automatically in most cases.

**Independent Test**: Can be tested by creating a plan in Stripe directly and verifying it can be imported/synced to the local database.

**Acceptance Scenarios**:

1. **Given** I view the plans list, **When** a plan is out of sync with Stripe, **Then** I see a warning indicator showing the discrepancy.
2. **Given** a plan is out of sync, **When** I click "Sync with Stripe", **Then** the plan data is reconciled and the sync status updates.
3. **Given** I create a plan locally, **When** the plan is saved, **Then** it is automatically created in Stripe and the Stripe product/price IDs are stored.

---

### Edge Cases

- What happens when Stripe API is temporarily unavailable during subscription creation?
  - System should queue the operation and retry, showing a pending status to the admin.
- How does the system handle when an organization's payment method fails during subscription creation?
  - Subscription is created in "incomplete" status with clear messaging to the admin about next steps.
- What happens when trying to assign a hidden plan to an organization that already has a public plan?
  - Normal plan change flow applies - admin can switch between any plans regardless of visibility.
- How does the system handle currency differences between plans?
  - Plans should specify their currency; subscriptions inherit the plan's currency.
- What happens when a free trial is set for longer than Stripe's maximum allowed trial period?
  - System validates against Stripe's limits and shows an error if exceeded.

## Requirements *(mandatory)*

### Functional Requirements

**Plan Management**
- **FR-001**: System MUST allow administrators to create new billing plans with name, description, price, billing interval (monthly/yearly), and feature list.
- **FR-002**: System MUST support marking plans as "hidden" (not visible to public but available for admin assignment).
- **FR-003**: System MUST sync plan data bidirectionally with Stripe (create, update, archive).
- **FR-004**: System MUST prevent deletion of plans that have active subscriptions.
- **FR-005**: System MUST display Stripe sync status for each plan (synced, pending, error).

**Subscription Management**
- **FR-006**: System MUST allow administrators to create subscriptions for organizations, selecting from all plans (including hidden).
- **FR-007**: System MUST support enabling free trials with configurable duration in days when creating subscriptions.
- **FR-008**: System MUST allow administrators to cancel subscriptions (immediately or at period end).
- **FR-009**: System MUST allow administrators to change an organization's plan (upgrade/downgrade).
- **FR-010**: System MUST display subscription status aligned with Stripe statuses (active, trialing, past_due, canceled, incomplete, etc.).

**Organization Billing View**
- **FR-011**: System MUST display current plan name and details on the organization details page.
- **FR-012**: System MUST display subscription lifecycle information (start date, current period, next billing date, trial end date if applicable).
- **FR-013**: System MUST display support access level for the organization.
- **FR-014**: System MUST allow administrators to modify support access level independent of the subscription plan.
- **FR-015**: System MUST log all billing-related changes with timestamp and administrator identity.

**Data Integrity**
- **FR-016**: System MUST store Stripe customer ID, subscription ID, and price ID references for each organization's subscription.
- **FR-017**: System MUST handle Stripe webhook events to keep subscription status synchronized.
- **FR-018**: System MUST validate free trial duration against Stripe's allowed limits before creating subscription.

### Key Entities

- **Plan**: Represents a billing plan with name, description, price, interval, features, visibility (public/hidden), and Stripe product/price IDs. Plans define what organizations can subscribe to.

- **Subscription**: Represents an organization's active billing relationship. Links an organization to a plan with status, trial information, billing cycle dates, and Stripe subscription ID.

- **Organization**: Extended with billing-related fields including Stripe customer ID, current subscription reference, and support access level.

- **BillingAuditLog**: Records all billing-related changes including plan changes, subscription modifications, and support access updates with timestamp and admin identity.

## Assumptions

- Stripe is the payment processor and source of truth for payment states.
- Organizations have a 1:1 relationship with subscriptions (one active subscription per organization).
- Support access levels are: Basic, Priority, Enterprise (can be extended).
- Free trial duration is specified in days and follows Stripe's trial implementation.
- Plan prices are in a single currency per plan (currency specified at plan creation).
- Administrators accessing botbat-ops have appropriate permissions to manage billing.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Administrators can view complete billing status for any organization within 2 seconds of page load.
- **SC-002**: Subscription creation (including Stripe sync) completes within 5 seconds in 95% of cases.
- **SC-003**: Plan changes sync to Stripe within 10 seconds of saving in the admin panel.
- **SC-004**: 100% of billing operations are logged in the audit trail with admin identity.
- **SC-005**: Hidden plans are never visible in customer-facing interfaces while remaining fully functional for admin assignment.
- **SC-006**: Free trial subscriptions correctly reflect trial end date and transition to paid status as configured.
- **SC-007**: Subscription status in admin panel matches Stripe status within 1 minute of any change (via webhooks).
- **SC-008**: Administrators can complete the full subscription creation flow (select plan, configure trial, confirm) in under 1 minute.
