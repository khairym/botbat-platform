# Feature Specification: Botbat Ops Control Panel

**Feature Branch**: `006-ops-control-panel`  
**Created**: 2026-02-04  
**Status**: Draft  
**Input**: User description: "Make sure that we have a functional Botbat Ops control panel for our platform, ensure you cover all aspects including billing, stats, organizations, subscriptions, registrations, users, and support"

## Overview

The Botbat Ops Control Panel is a comprehensive administrative dashboard for Botbat platform operators to manage the entire CPaaS (Communications Platform as a Service) ecosystem. This specification ensures all critical operational modules are fully functional and integrated, providing operators with complete visibility and control over organizations, subscriptions, billing, users, registrations, support tickets, and platform health.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Dashboard Overview & Platform Health (Priority: P1)

As a platform operator, I need a central dashboard that provides an at-a-glance view of platform health, key metrics, and actionable alerts so I can quickly identify and respond to issues.

**Why this priority**: The dashboard is the primary entry point for all operators and must surface critical information immediately to enable rapid response to platform issues.

**Independent Test**: Can be fully tested by logging in as an operator and verifying all dashboard widgets display accurate, real-time data from the platform.

**Acceptance Scenarios**:

1. **Given** an authenticated operator, **When** they access the dashboard, **Then** they see organization statistics (total, active, suspended, new this month)
2. **Given** an authenticated operator, **When** they view the dashboard, **Then** they see subscription metrics (total, active, trial, past due, canceled)
3. **Given** an authenticated operator, **When** they view the dashboard, **Then** they see pending registration counts requiring action
4. **Given** an authenticated operator, **When** they view the dashboard, **Then** they see user metrics (total users, active today)
5. **Given** an authenticated operator, **When** they view the dashboard, **Then** they see revenue metrics (this month, last month, growth percentage)
6. **Given** platform alerts exist, **When** the operator views the dashboard, **Then** they see recent alerts categorized by type (warning, error, info)
7. **Given** recent activity exists, **When** the operator views the dashboard, **Then** they see an activity log with actor, event, and timestamp
8. **Given** actionable items exist, **When** the operator views quick actions, **Then** they can navigate directly to pending registrations, overdue payments, or suspended organizations

---

### User Story 2 - Organization Management (Priority: P1)

As a platform operator, I need to view, search, and manage all organizations on the platform so I can support customers and maintain platform integrity.

**Why this priority**: Organizations are the core tenants of the platform; operators must be able to find and manage them efficiently.

**Independent Test**: Can be fully tested by searching for organizations, viewing details, and performing status changes.

**Acceptance Scenarios**:

1. **Given** multiple organizations exist, **When** the operator accesses the organizations list, **Then** they see a paginated list with name, status, plan, and creation date
2. **Given** the operator is on the organizations list, **When** they search by name, email, or ID, **Then** the list filters to matching organizations
3. **Given** the operator is on the organizations list, **When** they filter by status (Active, Inactive, Suspended), **Then** only organizations with that status are shown
4. **Given** an organization exists, **When** the operator views its details, **Then** they see full organization profile including contact info, settings, and resource counts
5. **Given** an organization detail view, **When** the operator views associated data, **Then** they see channels, workflows, campaigns, memberships, and subscriptions
6. **Given** an organization, **When** the operator needs to take action, **Then** they can update status, view billing, or access usage metrics

---

### User Story 3 - Subscription & Billing Management (Priority: P1)

As a platform operator, I need to manage subscriptions, view billing information, and track payment status to ensure revenue continuity and support billing inquiries.

**Why this priority**: Subscription and billing management directly impacts revenue and customer satisfaction; operators must resolve payment issues quickly.

**Independent Test**: Can be fully tested by viewing subscriptions, checking billing details, and reviewing invoices.

**Acceptance Scenarios**:

1. **Given** subscriptions exist, **When** the operator accesses subscriptions, **Then** they see a list with organization, plan, status, and billing period
2. **Given** the subscriptions list, **When** the operator filters by status (Active, Trial, Past Due, Unpaid, Canceled, Paused), **Then** only matching subscriptions appear
3. **Given** a subscription, **When** the operator views details, **Then** they see plan information, billing cycle, trial dates, and payment history
4. **Given** a subscription with payment issues, **When** the operator views it, **Then** they see payment failure count, last attempt date, and grace period status
5. **Given** an organization, **When** the operator accesses billing, **Then** they see current plan, payment method summary, and upcoming charges
6. **Given** invoices exist, **When** the operator views the invoice list, **Then** they see invoice date, amount, status (paid, pending, failed), and can access details
7. **Given** a past due subscription, **When** viewing alerts, **Then** the operator receives notification of overdue payments

---

### User Story 4 - Sender Registration Workflow (Priority: P1)

As a platform operator, I need to review and approve/reject sender registrations to ensure compliance and enable customers to use communication channels.

**Why this priority**: Sender registrations are a compliance requirement and blocking issue for customers; delays directly impact customer onboarding.

**Independent Test**: Can be fully tested by viewing pending registrations and completing approval/rejection workflow.

**Acceptance Scenarios**:

1. **Given** registrations exist, **When** the operator views the list, **Then** they see organization, channel type, status, and submission date
2. **Given** the registrations list, **When** the operator filters by status (Pending, Under Review, Approved, Rejected, Active), **Then** only matching registrations appear
3. **Given** the registrations list, **When** the operator filters by channel type (WhatsApp, SMS, Email), **Then** only matching channel registrations appear
4. **Given** a pending registration, **When** the operator views details, **Then** they see all submitted information including documents, sender ID, and provider details
5. **Given** a registration under review, **When** the operator approves it, **Then** the status updates to Approved with timestamp and the customer is notified
6. **Given** a registration under review, **When** the operator rejects it, **Then** they can provide a rejection reason and the customer is notified
7. **Given** pending registrations exist, **When** viewing the dashboard, **Then** the count is displayed prominently for quick action

---

### User Story 5 - User Administration (Priority: P2)

As a platform operator, I need to manage platform users, view their organization memberships, and handle account issues like disabling compromised accounts.

**Why this priority**: User management is essential for security and support but typically has lower volume than organization/subscription issues.

**Independent Test**: Can be fully tested by searching users, viewing details, and enabling/disabling accounts.

**Acceptance Scenarios**:

1. **Given** users exist, **When** the operator views the users list, **Then** they see email, name, status (enabled/disabled), and email verification status
2. **Given** the users list, **When** the operator searches by email or username, **Then** matching users are displayed
3. **Given** a user, **When** the operator views details, **Then** they see profile information and all organization memberships with roles
4. **Given** a user account, **When** the operator disables it, **Then** they must provide a reason and the account is immediately inaccessible
5. **Given** a disabled user account, **When** the operator re-enables it, **Then** the user regains access
6. **Given** admin users, **When** the operator views the admin list, **Then** they see only users with administrative roles
7. **Given** the roles management page, **When** the operator views it, **Then** they see available roles (owner, admin, agent, supervisor, marketer, member) and their permissions

---

### User Story 6 - Customer Support Ticket Management (Priority: P2)

As a platform operator, I need to view and respond to customer support tickets to resolve issues and maintain customer satisfaction.

**Why this priority**: Support ticket management ensures customer issues are tracked and resolved; essential for customer retention.

**Independent Test**: Can be fully tested by viewing tickets, sending responses, and updating ticket status.

**Acceptance Scenarios**:

1. **Given** support tickets exist, **When** the operator views the list, **Then** they see ticket number, subject, organization, status, priority, and age
2. **Given** the tickets list, **When** the operator filters by status (Open, In Progress, Waiting on Customer, Resolved, Closed), **Then** only matching tickets appear
3. **Given** the tickets list, **When** the operator filters by priority (Low, Medium, High, Urgent), **Then** only matching tickets appear
4. **Given** a ticket, **When** the operator views details, **Then** they see full description, message history, internal notes, and audit trail
5. **Given** an open ticket, **When** the operator sends a response, **Then** the message is delivered to the customer and recorded in history
6. **Given** a ticket, **When** the operator adds an internal note, **Then** it is visible only to other operators
7. **Given** a ticket, **When** the operator changes status or priority, **Then** the change is recorded in the audit history
8. **Given** a ticket, **When** the operator assigns it to another agent, **Then** the assignment is updated and recorded
9. **Given** ticket statistics, **When** the operator views the stats, **Then** they see counts by status, priority, and category

---

### User Story 7 - Activity Logging & Audit Trail (Priority: P3)

As a platform operator, I need to view a complete audit trail of administrative actions for compliance and troubleshooting.

**Why this priority**: Audit logging is important for compliance and debugging but is typically reviewed reactively.

**Independent Test**: Can be fully tested by performing actions and verifying they appear in the activity log with correct details.

**Acceptance Scenarios**:

1. **Given** administrative actions occur, **When** the operator views the activity log, **Then** they see actor, action, entity, and timestamp
2. **Given** the activity log, **When** the operator filters by date range, **Then** only actions within that period are shown
3. **Given** the activity log, **When** the operator filters by actor, **Then** only actions by that operator are shown
4. **Given** the activity log, **When** the operator filters by event type, **Then** only matching events are shown
5. **Given** a specific organization, **When** viewing its activity, **Then** all actions related to that organization are displayed

---

### User Story 8 - Platform Alerts & Notifications (Priority: P3)

As a platform operator, I need to receive alerts about critical platform events so I can respond proactively to issues.

**Why this priority**: Proactive alerting prevents issues from escalating but is supplementary to core management functions.

**Independent Test**: Can be fully tested by triggering alert conditions and verifying alerts appear correctly.

**Acceptance Scenarios**:

1. **Given** alert conditions occur, **When** the operator views alerts, **Then** they see alert type, title, message, and affected entity
2. **Given** alerts exist, **When** the operator filters by type (warning, error, info), **Then** only matching alerts are shown
3. **Given** an alert with action required, **When** the operator clicks it, **Then** they are navigated to the relevant management page
4. **Given** payment failures occur, **When** thresholds are exceeded, **Then** alerts are generated for operator attention

---

### Edge Cases

- What happens when an organization has no subscriptions? Display appropriate empty state with guidance.
- What happens when a user belongs to multiple organizations? Display all memberships with respective roles.
- How does the system handle concurrent edits to the same entity? Last write wins with optimistic locking notification.
- What happens when filtering returns no results? Display empty state with clear message and option to clear filters.
- How does the system handle very long activity logs? Pagination with date-based filtering for performance.
- What happens when an operator tries to disable their own account? Prevent self-disabling with appropriate error message.
- How does the system handle registration approval for invalid/expired documents? Allow rejection with specific reason.
- What happens when subscription payment retry exceeds maximum attempts? Mark as failed and generate high-priority alert.

## Requirements *(mandatory)*

### Functional Requirements

**Dashboard & Overview**
- **FR-001**: System MUST display real-time organization statistics on the dashboard
- **FR-002**: System MUST display subscription metrics with status breakdown
- **FR-003**: System MUST display pending registration count prominently
- **FR-004**: System MUST display revenue metrics with month-over-month comparison
- **FR-005**: System MUST display recent alerts sorted by severity and recency
- **FR-006**: System MUST display recent activity log with filtering capability
- **FR-007**: System MUST provide quick action navigation to common tasks

**Organization Management**
- **FR-008**: System MUST display paginated organization list with search
- **FR-009**: System MUST support filtering organizations by status
- **FR-010**: System MUST display organization details including profile and resource counts
- **FR-011**: System MUST display organization's associated channels, workflows, campaigns, and memberships
- **FR-012**: System MUST allow viewing organization billing and usage information

**Subscription & Billing**
- **FR-013**: System MUST display all subscriptions with filtering by status
- **FR-014**: System MUST display subscription details including plan, billing cycle, and payment status
- **FR-015**: System MUST track and display payment failure information
- **FR-016**: System MUST display invoice list with status and payment details
- **FR-017**: System MUST support viewing billing information per organization
- **FR-018**: System MUST display grace period status for past-due subscriptions

**Sender Registrations**
- **FR-019**: System MUST display all registrations with status and channel type filters
- **FR-020**: System MUST display registration details including submitted documents
- **FR-021**: System MUST support registration approval workflow
- **FR-022**: System MUST support registration rejection with reason
- **FR-023**: System MUST record approval/rejection timestamps

**User Management**
- **FR-024**: System MUST display user list with search capability
- **FR-025**: System MUST display user details including organization memberships
- **FR-026**: System MUST support enabling/disabling user accounts with reason
- **FR-027**: System MUST display admin users separately
- **FR-028**: System MUST display available roles and their permissions

**Customer Support**
- **FR-029**: System MUST display support tickets with status, priority, and category filters
- **FR-030**: System MUST support ticket message thread management
- **FR-031**: System MUST support internal notes visible only to operators
- **FR-032**: System MUST track ticket status changes in audit history
- **FR-033**: System MUST support ticket assignment to operators
- **FR-034**: System MUST display ticket statistics by status and category

**Activity & Alerts**
- **FR-035**: System MUST log all administrative actions with actor and timestamp
- **FR-036**: System MUST support activity log filtering by date, actor, and event type
- **FR-037**: System MUST generate alerts for critical platform events
- **FR-038**: System MUST categorize alerts by type (warning, error, info)

**Navigation & UX**
- **FR-039**: System MUST provide consistent navigation sidebar with all sections
- **FR-040**: System MUST support responsive layout for various screen sizes
- **FR-041**: System MUST maintain consistent dark theme across all pages
- **FR-042**: System MUST provide pagination for all list views

### Key Entities

- **Organization**: Tenant entity representing a customer business with profile, settings, and resource quotas
- **Subscription**: Billing relationship linking an organization to a plan with payment status tracking
- **Plan**: Service tier defining features, pricing, and billing cycle
- **Invoice**: Billing document recording charges, due dates, and payment status
- **SenderRegistration**: Compliance record for channel sender approval workflow
- **User**: Individual account with authentication credentials and profile
- **Membership**: Association between user and organization with role assignment
- **SupportTicket**: Customer issue record with message thread and status workflow
- **ActivityLog**: Audit record of administrative actions
- **Alert**: System notification for critical events requiring attention

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Operators can access complete organization information within 3 clicks from dashboard
- **SC-002**: Organization search returns results within 2 seconds for databases with 10,000+ organizations
- **SC-003**: Dashboard loads all metrics within 3 seconds on standard connections
- **SC-004**: 100% of administrative actions are captured in the activity log
- **SC-005**: Operators can complete registration approval/rejection workflow within 1 minute
- **SC-006**: Support ticket response can be sent within 30 seconds of viewing ticket
- **SC-007**: All list views support pagination handling 1000+ records without performance degradation
- **SC-008**: System displays accurate real-time subscription status reflecting payment processor state
- **SC-009**: All filters and search functions return accurate, complete results
- **SC-010**: System maintains consistent navigation experience across all management pages
- **SC-011**: 95% of common operator tasks can be completed without leaving the control panel

## Assumptions

1. **Authentication**: Operators authenticate via Keycloak with appropriate admin roles
2. **Data Source**: All data is sourced from the shared platform database and external services (Stripe for billing)
3. **Real-time Updates**: Dashboard metrics refresh on page load; real-time push updates are not required
4. **Browser Support**: Modern browsers (Chrome, Firefox, Safari, Edge - latest 2 versions)
5. **Concurrent Users**: System supports up to 50 concurrent operator sessions
6. **Data Retention**: Activity logs retained for 2 years per compliance requirements
7. **Timezone**: All timestamps displayed in operator's local timezone with UTC storage
8. **Permissions**: All operators have full access to all sections (role-based restrictions are future scope)
9. **Knowledge Base**: Help articles and knowledge base content are managed externally via the website CMS

## Out of Scope

1. Customer-facing self-service portal (separate application)
2. Automated billing reconciliation with external systems
3. Real-time collaboration between operators on tickets
4. Custom report builder or analytics export
5. Mobile-native application (responsive web is in scope)
6. Multi-language support for operator interface
7. Automated subscription provisioning/deprovisioning
8. Integration with external ticketing systems (Zendesk, etc.)
9. Knowledge base and article management (managed via website CMS)
