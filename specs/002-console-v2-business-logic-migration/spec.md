# Feature Specification: Console v2 Business Logic Migration

**Feature Branch**: `002-console-v2-business-logic-migration`  
**Created**: 2026-01-31  
**Status**: Draft  
**Input**: User description: "Migrate all business logic and non-functional implementations from botbat-console to console-v2 shadcn project"

## Overview

This specification defines the migration of all business logic, services, state management, and non-functional implementations from the existing botbat-console (React 18 + MobX + Keycloak) to the new console-v2 project (React 19 + Zustand + shadcn/ui + Clerk). The migration focuses on preserving existing functionality while adapting to the new technology stack.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - API Service Layer Migration (Priority: P1)

As a developer, I need all API client services migrated to console-v2 so that the application can communicate with the backend for all business operations (workflows, campaigns, channels, CDP, billing, analytics).

**Why this priority**: API services are the foundation for all features. Without backend communication, no functionality can work.

**Independent Test**: Can be tested by making API calls to each migrated service endpoint and verifying correct request/response handling.

**Acceptance Scenarios**:

1. **Given** the console-v2 application is running, **When** an API service method is called, **Then** it sends the correct HTTP request with proper headers (Authorization, X-organization-id) and handles the response correctly.
2. **Given** an API call fails with a network error, **When** the error is caught, **Then** appropriate error handling logic executes and user-friendly feedback is provided.
3. **Given** a successful API response is received, **When** the response contains data, **Then** the data is correctly typed and returned to the caller.

---

### User Story 2 - Authentication & Authorization Migration (Priority: P1)

As a user, I need to authenticate and have my permissions enforced so that I can securely access features appropriate to my role.

**Why this priority**: Authentication is required before any protected functionality can be accessed. Permission enforcement ensures security compliance.

**Independent Test**: Can be tested by logging in with different user roles and verifying access to permitted features while being blocked from restricted ones.

**Acceptance Scenarios**:

1. **Given** a user is not authenticated, **When** they attempt to access a protected route, **Then** they are redirected to the authentication flow.
2. **Given** a user has authenticated, **When** they access the application, **Then** their session is established with correct user profile and organization context.
3. **Given** a user has a specific role (e.g., "marketing"), **When** they attempt to access a restricted feature (e.g., billing settings), **Then** the action is blocked and appropriate feedback is shown.
4. **Given** a user's session token is about to expire, **When** the refresh threshold is reached, **Then** the token is automatically refreshed without interrupting the user.

---

### User Story 3 - State Management Migration (Priority: P1)

As a developer, I need centralized state management for application data so that components can share and react to data changes consistently.

**Why this priority**: State management coordinates data flow across the application. Without it, features cannot maintain consistent state.

**Independent Test**: Can be tested by updating state in one component and verifying the change reflects in all subscribed components.

**Acceptance Scenarios**:

1. **Given** workflow data is fetched from the API, **When** the data is stored in state, **Then** all components subscribed to workflow state receive the updated data.
2. **Given** the user switches organizations, **When** the organization context changes, **Then** all organization-dependent state is cleared and refetched for the new organization.
3. **Given** an action updates local state, **When** the corresponding API call fails, **Then** the state is rolled back to the previous value.

---

### User Story 4 - Workflow Management Operations (Priority: P2)

As a workflow administrator, I need to create, edit, publish, and manage workflows so that I can configure automated conversation flows.

**Why this priority**: Workflow management is a core feature of the platform but depends on authentication and API services being available.

**Independent Test**: Can be tested by performing CRUD operations on workflows and verifying persistence and correct behavior.

**Acceptance Scenarios**:

1. **Given** a user with workflow permissions, **When** they create a new workflow, **Then** the workflow is saved and appears in the workflow list.
2. **Given** a draft workflow exists, **When** the user publishes it, **Then** the workflow becomes live and the live version is stored.
3. **Given** a live workflow exists, **When** the user edits it, **Then** changes are saved as a draft without affecting the live version.
4. **Given** a workflow with test scenarios, **When** the user runs tests, **Then** test execution results are displayed with pass/fail status.

---

### User Story 5 - Campaign Management Operations (Priority: P2)

As a marketing user, I need to create, schedule, and monitor campaigns so that I can reach customers through configured channels.

**Why this priority**: Campaigns are a primary revenue-generating feature but depend on workflow and channel services.

**Independent Test**: Can be tested by creating a campaign, uploading an audience file, and monitoring progress.

**Acceptance Scenarios**:

1. **Given** a user with campaign permissions, **When** they create a campaign with workflow and channel selection, **Then** the campaign is saved with correct configuration.
2. **Given** a campaign requires an audience file, **When** the user uploads a CSV file, **Then** the file is validated and column mappings are available.
3. **Given** a scheduled campaign, **When** the execution time arrives, **Then** the campaign status updates and progress is trackable.

---

### User Story 6 - Channel Management Operations (Priority: P2)

As an administrator, I need to configure and manage communication channels (WhatsApp, webchat, etc.) so that conversations can flow through appropriate channels.

**Why this priority**: Channels are required for campaigns and conversations but depend on API services.

**Independent Test**: Can be tested by adding, configuring, and verifying channel connectivity.

**Acceptance Scenarios**:

1. **Given** a user with channel permissions, **When** they register a new WhatsApp channel, **Then** the channel appears in the channel list with pending verification status.
2. **Given** a channel requires configuration, **When** the user provides API credentials, **Then** the credentials are validated and saved securely.
3. **Given** a channel usage query, **When** usage data is requested, **Then** accurate message counts and statistics are returned.

---

### User Story 7 - CDP (Customer Data Platform) Operations (Priority: P2)

As a CDP user, I need to query, segment, and manage customer profiles so that I can target audiences effectively.

**Why this priority**: CDP functionality supports campaign targeting and customer insights.

**Independent Test**: Can be tested by searching profiles, creating segments, and verifying segment member counts.

**Acceptance Scenarios**:

1. **Given** a CDP user, **When** they search for profiles with specific criteria, **Then** matching profiles are returned with pagination.
2. **Given** segment builder is open, **When** the user defines filter conditions, **Then** a preview of matching profiles is shown.
3. **Given** a saved segment, **When** profile data changes, **Then** segment membership is recalculated dynamically.

---

### User Story 8 - Real-Time Updates & Notifications (Priority: P3)

As a contact center agent, I need real-time updates for conversations so that I can respond to customers promptly.

**Why this priority**: Real-time features enhance user experience but the core application functions without them.

**Independent Test**: Can be tested by subscribing to conversation updates and verifying new messages appear without page refresh.

**Acceptance Scenarios**:

1. **Given** an agent is viewing conversations, **When** a new message arrives, **Then** the message appears without requiring a page refresh.
2. **Given** SSE connection is lost, **When** reconnection succeeds, **Then** missed messages are retrieved and displayed.
3. **Given** unread messages exist, **When** the agent views the conversation, **Then** the unread count is updated.

---

### User Story 9 - Billing & Subscription Management (Priority: P3)

As an organization owner, I need to manage subscription plans and view billing information so that I can control costs and access premium features.

**Why this priority**: Billing is important for business operations but not required for core functionality testing.

**Independent Test**: Can be tested by viewing subscription details, upgrading plans, and verifying payment processing.

**Acceptance Scenarios**:

1. **Given** an organization owner, **When** they access billing settings, **Then** current plan, usage, and invoice history are displayed.
2. **Given** a plan upgrade is initiated, **When** payment is processed successfully, **Then** the new plan features are immediately available.
3. **Given** quota limits are approached, **When** usage reaches the threshold, **Then** a warning notification is displayed.

---

### User Story 10 - Analytics & Dashboard (Priority: P3)

As a manager, I need access to analytics dashboards so that I can monitor platform performance and make data-driven decisions.

**Why this priority**: Analytics provide insights but are not required for operational functionality.

**Independent Test**: Can be tested by loading dashboards and verifying data accuracy against known metrics.

**Acceptance Scenarios**:

1. **Given** a user with analytics access, **When** they view the dashboard, **Then** overview metrics, charts, and recent activity are displayed.
2. **Given** a date range filter is applied, **When** analytics are refreshed, **Then** data reflects the selected period.
3. **Given** workflow performance data exists, **When** the user views workflow analytics, **Then** execution metrics and success rates are shown.

---

### Edge Cases

- What happens when the user's organization membership is revoked while they are logged in?
- How does the system handle API rate limiting from the backend?
- What happens when a file upload exceeds size limits during campaign audience upload?
- How does the system behave when the user has memberships in multiple organizations?
- What happens when a workflow is deleted while a campaign referencing it is running?
- How does the system handle WebSocket/SSE disconnection in poor network conditions?

## Requirements *(mandatory)*

### Functional Requirements

#### Authentication & Authorization

- **FR-001**: System MUST integrate with existing authentication provider and handle login, logout, and session management.
- **FR-002**: System MUST fetch and cache user organization memberships after authentication.
- **FR-003**: System MUST implement capability-based access control with 7 membership roles (owner, admin, supervisor, agent, developer, marketing, reporter).
- **FR-004**: System MUST enforce permissions at both UI (hiding/disabling features) and action (blocking operations) levels.
- **FR-005**: System MUST automatically refresh authentication tokens before expiration.
- **FR-006**: System MUST support cross-tab organization switching with synchronized state.

#### API Service Layer

- **FR-007**: System MUST implement HTTP client with automatic Bearer token injection.
- **FR-008**: System MUST include organization context header (X-organization-id) in all API requests.
- **FR-009**: System MUST implement request deduplication to prevent duplicate concurrent requests.
- **FR-010**: System MUST implement response caching with configurable TTL per endpoint type.
- **FR-011**: System MUST handle specific HTTP error codes appropriately:
  - 401: Session expired → redirect to login
  - 402: Payment required → redirect to billing
  - 403: Quota exceeded → show upgrade prompt
  - 404: Resource not found → show appropriate message
  - 5xx: Server error → show retry option

#### Services to Migrate (25+ API Clients)

- **FR-012**: System MUST implement AccountService for organizations, credentials, and bootstrap data.
- **FR-013**: System MUST implement WorkflowsService for workflow CRUD, publishing, execution, variables, and analytics.
- **FR-014**: System MUST implement CampaignsService for campaign CRUD, scheduling, file uploads, and progress tracking.
- **FR-015**: System MUST implement CDPService for profile queries, segment management, and attribute handling.
- **FR-016**: System MUST implement ConversationsService for message handling and conversation routing.
- **FR-017**: System MUST implement ChannelsService for channel metadata, WhatsApp registration, and usage tracking.
- **FR-018**: System MUST implement TemplatesService for WhatsApp template management with validation.
- **FR-019**: System MUST implement BillingService for plans, subscriptions, invoices, and usage tracking.
- **FR-020**: System MUST implement AnalyticsService for overview metrics, message stats, and performance data.
- **FR-021**: System MUST implement IntegrationsService for CRM sync with OAuth handling and field mapping.
- **FR-022**: System MUST implement QueueService for agent queue management and routing rules.
- **FR-023**: System MUST implement UserManagementService for user CRUD operations.
- **FR-024**: System MUST implement FileService for file uploads with progress tracking.
- **FR-025**: System MUST implement DashboardService for quick stats and recent activity.

#### State Management

- **FR-026**: System MUST implement global stores for: workflows, campaigns, conversations, channels, files, permissions, UI state, and account data.
- **FR-027**: System MUST support lazy-loaded pagination for list data.
- **FR-028**: System MUST integrate state stores with caching layer for offline-first patterns.
- **FR-029**: System MUST clear and refetch organization-specific state when organization context changes.

#### Custom Hooks with Business Logic

- **FR-030**: System MUST implement segment builder hook with validation and preview functionality.
- **FR-031**: System MUST implement file upload hook with progress tracking and error handling.
- **FR-032**: System MUST implement real-time updates hook for SSE subscription management.
- **FR-033**: System MUST implement quota status hook for usage monitoring and warnings.
- **FR-034**: System MUST implement permission checking hook with loading state handling.

#### Utilities and Helpers

- **FR-035**: System MUST implement TTL-based cache utility with memory and localStorage persistence options.
- **FR-036**: System MUST implement request batching utility for grouping independent API calls.
- **FR-037**: System MUST implement debounce utility for rate-limiting user input.

#### Type Definitions

- **FR-038**: System MUST define TypeScript interfaces for all API request/response DTOs.
- **FR-039**: System MUST define domain-specific types for workflows, campaigns, segments, integrations, and CDP.
- **FR-040**: System MUST maintain strict TypeScript typing with no implicit any types.

### Key Entities

- **Organization**: Represents a tenant with subscription plan, quotas, memberships, and settings. Contains billing information and feature access levels.
- **User**: A person who authenticates to the system. Has profile information and belongs to one or more organizations with specific roles.
- **Workflow**: An automated conversation flow with nodes, variables, and execution logic. Has draft and live versions with versioning history.
- **Campaign**: A marketing initiative that sends messages through channels to audience segments. Tracks progress, delivery, and responses.
- **Channel**: A communication endpoint (WhatsApp, webchat, etc.) with credentials, configuration, and usage metrics.
- **Conversation**: A message thread between the system and a customer. Has status, assignment, and message history.
- **Segment**: A dynamic or static grouping of customer profiles based on filter criteria. Used for campaign targeting.
- **Profile**: A customer record in the CDP with attributes, events, and segment memberships.
- **Template**: A pre-approved message format (especially for WhatsApp) with variables and language variants.
- **Subscription**: An organization's billing plan with quotas, overage pricing, and renewal information.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 25+ API services from botbat-console are functional in console-v2 and pass integration tests.
- **SC-002**: User authentication and authorization work identically, with users able to log in and access features according to their role permissions.
- **SC-003**: State management correctly persists and synchronizes data across components, with changes reflecting within 100ms in subscribed components.
- **SC-004**: API request caching reduces redundant network calls by at least 50% for static data.
- **SC-005**: Token refresh operates transparently with zero user interruption during active sessions.
- **SC-006**: Error handling provides user-friendly feedback for all API failure scenarios (401, 402, 403, 404, 5xx).
- **SC-007**: Real-time updates deliver new messages to the UI within 2 seconds of backend receipt.
- **SC-008**: File uploads support progress tracking and complete for files up to 10MB without timeout.
- **SC-009**: Organization switching completes within 3 seconds including state refresh.
- **SC-010**: All TypeScript types pass strict mode compilation with zero type errors.

## Assumptions

- The backend API remains unchanged; only the frontend client is being migrated.
- Console-v2 will use Keycloak for authentication (same as botbat-console), preserving existing auth patterns.
- Console-v2 uses Zustand instead of MobX, requiring state management pattern adaptation.
- Console-v2 uses TanStack Query for data fetching, which may replace some custom caching logic.
- Environment variables will follow the same naming conventions with VITE_ prefix.
- The permission system (7 roles with 80+ capabilities) will be preserved exactly.
- Real-time updates via SSE will continue to use the same backend endpoints.
- Stripe integration for billing will be preserved.

## Out of Scope

- UI component migration (this spec focuses only on business logic)
- Backend API changes
- New features not present in botbat-console
- Performance optimization beyond matching current behavior
- Mobile-specific adaptations
- Internationalization changes (i18n structure will be preserved as-is)
