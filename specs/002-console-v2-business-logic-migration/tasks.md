# Tasks: Console v2 Business Logic Migration

**Input**: Design documents from `/specs/002-console-v2-business-logic-migration/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Not explicitly requested - tests are NOT included in this task list.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Target Project**: `console-v2/src/`
- **Source Reference**: `botbat-console/src/` (for migration reference)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and directory structure creation

- [x] T001 Create directory structure: `console-v2/src/lib/api/`, `console-v2/src/lib/auth/`, `console-v2/src/lib/utils/`
- [x] T002 Create directory structure: `console-v2/src/services/`, `console-v2/src/types/dto/`, `console-v2/src/types/domain/`
- [x] T003 [P] Create directory structure: `console-v2/src/stores/slices/`, `console-v2/src/constants/`
- [x] T004 [P] Install CASL dependencies: `@casl/ability`, `@casl/react` in console-v2/package.json
- [x] T005 [P] Install Keycloak dependencies: `keycloak-js`, `@react-keycloak/web` in console-v2/package.json
- [x] T006 [P] Create API endpoints constants in `console-v2/src/constants/api-endpoints.ts`
- [x] T007 [P] Create environment configuration types in `console-v2/src/types/env.d.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete

### Core Type Definitions

- [x] T008 [P] Create base types: Organization, OrganizationQuotas, OrganizationSettings in `console-v2/src/types/domain/organization.ts`
- [x] T009 [P] Create base types: User, Membership, MembershipRole in `console-v2/src/types/domain/user.ts`
- [x] T010 [P] Create pagination types: PaginatedResponse, PaginationParams in `console-v2/src/types/dto/common.dto.ts`
- [x] T011 [P] Create API error types: APIError, ErrorCode in `console-v2/src/types/dto/error.dto.ts`
- [x] T012 Create type index exports in `console-v2/src/types/index.ts`

### API Client Infrastructure

- [x] T013 Create Axios instance with base configuration in `console-v2/src/lib/api/client.ts`
- [x] T014 Implement request interceptor for Bearer token injection in `console-v2/src/lib/api/interceptors.ts`
- [x] T015 Implement request interceptor for X-Organization-Id header in `console-v2/src/lib/api/interceptors.ts`
- [x] T016 Implement response interceptor for error handling (401/402/403/5xx) in `console-v2/src/lib/api/interceptors.ts`
- [x] T017 [P] Implement request deduplication utility in `console-v2/src/lib/api/deduplication.ts`
- [x] T018 Configure TanStack Query client with cache settings in `console-v2/src/lib/api/query-client.ts`

### Utility Functions

- [x] T019 [P] Implement debounce utility in `console-v2/src/lib/utils/debounce.ts`
- [x] T020 [P] Implement localStorage helper with type safety in `console-v2/src/lib/utils/storage.ts`
- [x] T021 [P] Implement request batching utility in `console-v2/src/lib/utils/batch.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - API Service Layer Migration (Priority: P1)

**Goal**: Migrate all 35+ API client services so the application can communicate with the backend

**Independent Test**: Make API calls to each service endpoint and verify correct request/response handling with proper headers

### Account & Bootstrap Types (US1)

- [x] T022 [P] [US1] Create Account DTOs: BootstrapResponse, GetOrganizationsResponse in `console-v2/src/types/dto/account.dto.ts`
- [x] T023 [P] [US1] Create Credentials DTOs: GetCredentialsResponse, RegenerateCredentialsResponse in `console-v2/src/types/dto/account.dto.ts`

### Workflow Types (US1)

- [x] T024 [P] [US1] Create Workflow domain types: Workflow, WorkflowStatus, WorkflowTrigger, WorkflowNode in `console-v2/src/types/domain/workflow.ts`
- [x] T025 [P] [US1] Create WorkflowVersion, WorkflowVariable, WorkflowMetrics in `console-v2/src/types/domain/workflow.ts`
- [x] T026 [P] [US1] Create Workflow DTOs: GetWorkflowsRequest/Response, CreateWorkflowRequest/Response in `console-v2/src/types/dto/workflow.dto.ts`
- [x] T027 [P] [US1] Create Workflow execution DTOs: ValidateWorkflowRequest/Response, SimulateWorkflowRequest/Response in `console-v2/src/types/dto/workflow.dto.ts`

### Campaign Types (US1)

- [x] T028 [P] [US1] Create Campaign domain types: Campaign, CampaignStatus, CampaignChannel, CampaignAudience in `console-v2/src/types/domain/campaign.ts`
- [x] T029 [P] [US1] Create CampaignSchedule, CampaignVariable, CampaignProgress in `console-v2/src/types/domain/campaign.ts`
- [x] T030 [P] [US1] Create Campaign DTOs: GetCampaignsRequest/Response, CreateCampaignRequest/Response in `console-v2/src/types/dto/campaign.dto.ts`
- [x] T031 [P] [US1] Create Campaign audience DTOs: UploadAudienceRequest/Response, SetColumnMappingRequest/Response in `console-v2/src/types/dto/campaign.dto.ts`

### Channel Types (US1)

- [x] T032 [P] [US1] Create Channel domain types: Channel, ChannelType, ChannelStatus, ChannelCredentials in `console-v2/src/types/domain/channel.ts`
- [x] T033 [P] [US1] Create ChannelConfig, ChannelUsage in `console-v2/src/types/domain/channel.ts`
- [x] T034 [P] [US1] Create Channel DTOs: GetChannelsResponse, CreateChannelRequest/Response in `console-v2/src/types/dto/channel.dto.ts`

### Conversation Types (US1)

- [x] T035 [P] [US1] Create Conversation domain types: Conversation, ConversationStatus, Message, MessageType in `console-v2/src/types/domain/conversation.ts`
- [x] T036 [P] [US1] Create MessageContent, MessageStatus, MessageSender in `console-v2/src/types/domain/conversation.ts`
- [x] T037 [P] [US1] Create Conversation DTOs: GetConversationsRequest/Response, SendMessageRequest/Response in `console-v2/src/types/dto/conversation.dto.ts`

### CDP Types (US1)

- [x] T038 [P] [US1] Create Profile domain types: Profile, ProfileIdentifier, ProfileEvent in `console-v2/src/types/domain/profile.ts`
- [x] T039 [P] [US1] Create Segment domain types: Segment, SegmentCondition, SegmentOperator in `console-v2/src/types/domain/segment.ts`
- [x] T040 [P] [US1] Create CDP DTOs: GetProfilesRequest/Response, SearchProfilesRequest/Response in `console-v2/src/types/dto/cdp.dto.ts`
- [x] T041 [P] [US1] Create Segment DTOs: GetSegmentsResponse, CreateSegmentRequest/Response, PreviewSegmentResponse in `console-v2/src/types/dto/cdp.dto.ts`

### Template Types (US1)

- [x] T042 [P] [US1] Create Template domain types: Template, TemplateType, TemplateStatus, TemplateContent in `console-v2/src/types/domain/template.ts`
- [x] T043 [P] [US1] Create Template DTOs: GetTemplatesRequest/Response, CreateTemplateRequest/Response in `console-v2/src/types/dto/template.dto.ts`

### Billing Types (US1)

- [x] T044 [P] [US1] Create Billing domain types: Subscription, SubscriptionStatus, SubscriptionPlan in `console-v2/src/types/domain/subscription.ts`
- [x] T045 [P] [US1] Create Invoice, InvoiceLineItem, PaymentMethod in `console-v2/src/types/domain/subscription.ts`
- [x] T046 [P] [US1] Create Billing DTOs: GetSubscriptionResponse, CreateSubscriptionRequest/Response in `console-v2/src/types/dto/billing.dto.ts`
- [x] T047 [P] [US1] Create Invoice DTOs: GetInvoicesResponse, GetPaymentMethodsResponse in `console-v2/src/types/dto/billing.dto.ts`

### Analytics Types (US1)

- [x] T048 [P] [US1] Create Analytics DTOs: GetOverviewRequest/Response, GetChannelAnalyticsResponse in `console-v2/src/types/dto/analytics.dto.ts`
- [x] T049 [P] [US1] Create Dashboard DTOs: GetDashboardResponse, DashboardActivity in `console-v2/src/types/dto/dashboard.dto.ts`

### Service Implementations (US1)

- [x] T050 [US1] Implement AccountService with bootstrap, organizations, credentials methods in `console-v2/src/services/account.service.ts`
- [x] T051 [US1] Implement WorkflowsService with CRUD, nodes, versions, publish methods in `console-v2/src/services/workflows.service.ts`
- [x] T052 [US1] Implement CampaignsService with CRUD, audience upload, execution control in `console-v2/src/services/campaigns.service.ts`
- [x] T053 [US1] Implement ChannelsService with CRUD, verify, usage methods in `console-v2/src/services/channels.service.ts`
- [x] T054 [US1] Implement ConversationsService with CRUD, messages, assign methods in `console-v2/src/services/conversations.service.ts`
- [x] T055 [US1] Implement CDPService with profiles, segments, search methods in `console-v2/src/services/cdp.service.ts`
- [x] T056 [US1] Implement TemplatesService with CRUD, submit methods in `console-v2/src/services/templates.service.ts`
- [x] T057 [US1] Implement BillingService with subscription, plans, invoices, payment methods in `console-v2/src/services/billing.service.ts`
- [x] T058 [US1] Implement AnalyticsService with overview, channels, workflows, agents analytics in `console-v2/src/services/analytics.service.ts`
- [x] T059 [US1] Implement DashboardService with quick stats and recent activity in `console-v2/src/services/dashboard.service.ts`
- [x] T060 [P] [US1] Implement IntegrationsService for CRM sync in `console-v2/src/services/integrations.service.ts`
- [x] T061 [P] [US1] Implement QueueService for agent queue management in `console-v2/src/services/queue.service.ts`
- [x] T062 [P] [US1] Implement FileService for file uploads with progress in `console-v2/src/services/files.service.ts`
- [x] T063 [P] [US1] Implement UserManagementService for user CRUD in `console-v2/src/services/user-management.service.ts`
- [x] T064 [US1] Create service index exports in `console-v2/src/services/index.ts`

**Checkpoint**: All API services functional - can make backend calls with proper headers and error handling

---

## Phase 4: User Story 2 - Authentication & Authorization Migration (Priority: P1)

**Goal**: Implement Keycloak authentication integration and CASL permission system with 7 roles

**Independent Test**: Log in with different user roles and verify access to permitted features while blocked from restricted ones

### Keycloak Integration (US2)

- [x] T065 [US2] Create Keycloak instance configuration in `console-v2/src/lib/auth/keycloak.ts`
- [x] T066 [US2] Implement token refresh logic (60s before expiry) in `console-v2/src/lib/auth/keycloak.ts`
- [x] T067 [US2] Create useKeycloak hook for token and user access in `console-v2/src/hooks/use-keycloak.ts`
- [x] T068 [US2] Create KeycloakAuthProvider component with ReactKeycloakProvider in `console-v2/src/context/keycloak-auth-provider.tsx`

### Permission System (US2)

- [x] T069 [US2] Define 7 membership roles with 80+ capabilities in `console-v2/src/constants/capability-roles.ts`
- [x] T070 [US2] Implement CASL ability definitions in `console-v2/src/lib/auth/permissions.ts`
- [x] T071 [US2] Create defineAbilitiesFor function for role-based rules in `console-v2/src/lib/auth/permissions.ts`
- [x] T072 [US2] Create usePermission hook for permission checking in `console-v2/src/hooks/use-permission.ts`
- [x] T073 [US2] Create Can component wrapper using CASL React in `console-v2/src/components/permission-gate.tsx`

### Auth Context (US2)

- [x] T074 [US2] Create AuthContext with Keycloak user, org, permissions state in `console-v2/src/context/auth-context.tsx`
- [x] T075 [US2] Implement bootstrap data fetching on Keycloak auth success in `console-v2/src/context/auth-context.tsx`
- [x] T076 [US2] Implement cross-tab organization switching sync in `console-v2/src/context/auth-context.tsx`

### Route Protection (US2)

- [x] T077 [US2] Create route guard for TanStack Router beforeLoad in `console-v2/src/lib/auth/route-guards.ts`
- [x] T078 [US2] Implement redirect to login for unauthenticated users in `console-v2/src/lib/auth/route-guards.ts`

**Checkpoint**: Authentication and authorization fully functional - users can log in and permissions are enforced

---

## Phase 5: User Story 3 - State Management Migration (Priority: P1)

**Goal**: Migrate MobX stores to Zustand slices with proper state synchronization

**Independent Test**: Update state in one component and verify the change reflects in all subscribed components within 100ms

### Global Store Setup (US3)

- [x] T079 [US3] Create Zustand store with devtools middleware in `console-v2/src/stores/index.ts`
- [x] T080 [US3] Implement store slice composition pattern in `console-v2/src/stores/index.ts`

### Auth Store Slice (US3)

- [x] T081 [US3] Create auth slice with user, org, token state in `console-v2/src/stores/slices/auth.slice.ts`
- [x] T082 [US3] Implement setUser, setOrganization, reset actions in `console-v2/src/stores/slices/auth.slice.ts`

### Permissions Store Slice (US3)

- [x] T083 [US3] Create permissions slice with CASL ability in `console-v2/src/stores/slices/permissions.slice.ts`
- [x] T084 [US3] Implement setRoles action to rebuild abilities in `console-v2/src/stores/slices/permissions.slice.ts`

### Global UI Store Slice (US3)

- [x] T085 [US3] Create global slice with sidebar, language, theme state in `console-v2/src/stores/slices/global.slice.ts`
- [x] T086 [US3] Implement persistence to localStorage for UI preferences in `console-v2/src/stores/slices/global.slice.ts`

### Organization Context Hook (US3)

- [x] T087 [US3] Create useOrganization hook for current org access in `console-v2/src/hooks/use-organization.ts`
- [x] T088 [US3] Implement organization switching with state clear/refetch in `console-v2/src/hooks/use-organization.ts`

**Checkpoint**: State management functional - data persists and synchronizes across components

---

## Phase 6: User Story 4 - Workflow Management Operations (Priority: P2)

**Goal**: Enable CRUD operations on workflows with publishing and test execution

**Independent Test**: Create, edit, publish workflows and run test scenarios

### Workflow Store (US4)

- [x] T089 [US4] Create workflows slice with list, current, loading state in `console-v2/src/stores/slices/workflows.slice.ts`
- [x] T090 [US4] Implement fetchWorkflows, setCurrentWorkflow actions in `console-v2/src/stores/slices/workflows.slice.ts`
- [x] T091 [US4] Implement pagination and filtering selectors in `console-v2/src/stores/slices/workflows.slice.ts`

### Workflow Hooks (US4)

- [x] T092 [US4] Create useWorkflows hook with TanStack Query integration in `console-v2/src/hooks/api/use-workflows.ts`
- [x] T093 [US4] Create useWorkflow hook for single workflow operations in `console-v2/src/hooks/api/use-workflows.ts`
- [x] T094 [US4] Create useWorkflowMutations hook for CRUD operations in `console-v2/src/hooks/api/use-workflows.ts`

### Workflow Feature Module (US4)

- [x] T095 [US4] Create workflows feature directory structure in `console-v2/src/features/workflows/`
- [x] T096 [US4] Create workflow list data fetching hook in `console-v2/src/features/workflows/hooks/use-workflow-list.ts`
- [x] T097 [US4] Create workflow publish/unpublish mutations in `console-v2/src/features/workflows/hooks/use-workflow-publish.ts`

**Checkpoint**: Workflow management operational - can create, edit, publish, and test workflows

---

## Phase 7: User Story 5 - Campaign Management Operations (Priority: P2)

**Goal**: Enable campaign creation, scheduling, audience upload, and progress monitoring

**Independent Test**: Create campaign, upload audience CSV, schedule execution, monitor progress

### Campaign Store (US5)

- [x] T098 [US5] Create campaigns slice with list, current, progress state in `console-v2/src/stores/slices/campaigns.slice.ts`
- [x] T099 [US5] Implement campaign CRUD actions in `console-v2/src/stores/slices/campaigns.slice.ts`

### Campaign Hooks (US5)

- [x] T100 [US5] Create useCampaigns hook with TanStack Query in `console-v2/src/hooks/api/use-campaigns.ts`
- [x] T101 [US5] Create useCampaignMutations for CRUD and execution control in `console-v2/src/hooks/use-campaign-mutations.ts`

### File Upload Hook (US5)

- [x] T102 [US5] Create useFileUpload hook with progress tracking in `console-v2/src/hooks/use-file-upload.ts`
- [x] T103 [US5] Implement upload progress state and error handling in `console-v2/src/hooks/use-file-upload.ts`

### Campaign Feature Module (US5)

- [x] T104 [US5] Create campaigns feature directory structure in `console-v2/src/features/campaigns/`
- [x] T105 [US5] Create campaign audience mapping hook in `console-v2/src/features/campaigns/hooks/use-audience-mapping.ts`

**Checkpoint**: Campaign management operational - can create, upload audience, execute, and monitor campaigns

---

## Phase 8: User Story 6 - Channel Management Operations (Priority: P2)

**Goal**: Enable channel configuration and management including WhatsApp registration

**Independent Test**: Add channel, configure credentials, verify connectivity, view usage

### Channel Store (US6)

- [x] T106 [US6] Create channels slice with list, current state in `console-v2/src/stores/slices/channels.slice.ts`
- [x] T107 [US6] Implement channel CRUD actions in `console-v2/src/stores/slices/channels.slice.ts`

### Channel Hooks (US6)

- [x] T108 [US6] Create useChannels hook with TanStack Query in `console-v2/src/hooks/api/use-channels.ts`
- [x] T109 [US6] Create useChannelMutations for CRUD and verify in `console-v2/src/hooks/use-channel-mutations.ts`

### Channel Feature Module (US6)

- [x] T110 [US6] Create channels feature directory structure in `console-v2/src/features/channels/`
- [x] T111 [US6] Create channel usage analytics hook in `console-v2/src/features/channels/hooks/use-channel-usage.ts`

**Checkpoint**: Channel management operational - can add, configure, and verify channels

---

## Phase 9: User Story 7 - CDP Operations (Priority: P2)

**Goal**: Enable profile queries, segment creation, and audience targeting

**Independent Test**: Search profiles, create segment with conditions, preview matching profiles

### CDP Profile Properties (US7)

- [x] T112 [US7] Create profile properties configuration in `console-v2/src/constants/profile-properties.ts`
- [x] T113 [US7] Define segment operators and condition types in `console-v2/src/constants/profile-properties.ts`

### Segment Builder Hook (US7)

- [x] T114 [US7] Create useSegmentBuilder hook with condition management in `console-v2/src/hooks/use-segment-builder.ts`
- [x] T115 [US7] Implement segment preview functionality in `console-v2/src/hooks/use-segment-builder.ts`
- [x] T116 [US7] Implement segment validation in `console-v2/src/hooks/use-segment-builder.ts`

### CDP Feature Module (US7)

- [x] T117 [US7] Create cdp feature directory structure in `console-v2/src/features/cdp/`
- [x] T118 [US7] Create profile search hook in `console-v2/src/features/cdp/hooks/use-profile-search.ts`
- [x] T119 [US7] Create segments management hook in `console-v2/src/features/cdp/hooks/use-segments.ts`

**Checkpoint**: CDP operational - can search profiles, create and preview segments

---

## Phase 10: User Story 8 - Real-Time Updates & Notifications (Priority: P3)

**Goal**: Implement SSE for real-time conversation updates with auto-reconnect

**Independent Test**: Subscribe to conversation, receive new message without refresh, verify reconnection on disconnect

### SSE Infrastructure (US8)

- [x] T120 [US8] Create useExponentialBackoff hook for reconnection in `console-v2/src/hooks/use-exponential-backoff.ts`
- [x] T121 [US8] Create useSSE hook with connection management in `console-v2/src/hooks/use-sse.ts`
- [x] T122 [US8] Implement message buffering during disconnection in `console-v2/src/hooks/use-sse.ts`

### Conversations Store (US8)

- [x] T123 [US8] Create conversations slice with messages, unread state in `console-v2/src/stores/slices/conversations.slice.ts`
- [x] T124 [US8] Implement addMessage, setUnreadCount actions in `console-v2/src/stores/slices/conversations.slice.ts`
- [x] T125 [US8] Implement subscription management (Map of EventSource) in `console-v2/src/stores/slices/conversations.slice.ts`

### Real-Time Hook (US8)

- [x] T126 [US8] Create useRealTimeUpdates hook for conversation SSE in `console-v2/src/hooks/use-real-time.ts`
- [x] T127 [US8] Integrate SSE with Zustand store updates in `console-v2/src/hooks/use-real-time.ts`

### Conversations Feature Module (US8)

- [x] T128 [US8] Create conversations feature directory structure in `console-v2/src/features/conversations/`
- [x] T129 [US8] Create conversation subscription hook in `console-v2/src/features/conversations/hooks/use-conversation-subscription.ts`

**Checkpoint**: Real-time updates functional - messages appear instantly without page refresh

---

## Phase 11: User Story 9 - Billing & Subscription Management (Priority: P3)

**Goal**: Enable subscription management, plan upgrades, and billing information viewing

**Independent Test**: View subscription, upgrade plan, add payment method, view invoices

### Quota Status Hook (US9)

- [x] T130 [US9] Create useQuotaStatus hook for usage monitoring in `console-v2/src/hooks/use-quota-status.ts`
- [x] T131 [US9] Implement quota warning threshold detection in `console-v2/src/hooks/use-quota-status.ts`

### Billing Feature Module (US9)

- [x] T132 [US9] Create billing feature directory structure in `console-v2/src/features/billing/`
- [x] T133 [US9] Create useSubscription hook with TanStack Query in `console-v2/src/features/billing/hooks/use-subscription.ts`
- [x] T134 [US9] Create usePaymentMethods hook in `console-v2/src/features/billing/hooks/use-payment-methods.ts`
- [x] T135 [US9] Create useInvoices hook in `console-v2/src/features/billing/hooks/use-invoices.ts`

**Checkpoint**: Billing management operational - can view and manage subscriptions and payments

---

## Phase 12: User Story 10 - Analytics & Dashboard (Priority: P3)

**Goal**: Enable analytics dashboards with metrics and performance data

**Independent Test**: Load dashboard, view overview metrics, filter by date range, view workflow analytics

### Analytics Feature Module (US10)

- [x] T136 [US10] Create analytics feature directory structure in `console-v2/src/features/analytics/`
- [x] T137 [US10] Create useAnalyticsOverview hook in `console-v2/src/features/analytics/hooks/use-analytics-overview.ts`
- [x] T138 [US10] Create useChannelAnalytics hook in `console-v2/src/features/analytics/hooks/use-channel-analytics.ts`
- [x] T139 [US10] Create useWorkflowAnalytics hook in `console-v2/src/features/analytics/hooks/use-workflow-analytics.ts`

### Dashboard Feature Module (US10)

- [x] T140 [US10] Create useDashboard hook with TanStack Query in `console-v2/src/features/dashboard/hooks/use-dashboard.ts`
- [x] T141 [US10] Create useQuickStats hook for dashboard widgets in `console-v2/src/features/dashboard/hooks/use-quick-stats.ts`

**Checkpoint**: Analytics and dashboard operational - can view metrics and performance data

---

## Phase 13: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [x] T142 [P] Create comprehensive type exports in `console-v2/src/types/index.ts`
- [x] T143 [P] Create comprehensive hook exports in `console-v2/src/hooks/index.ts`
- [x] T144 [P] Create comprehensive store exports in `console-v2/src/stores/index.ts`
- [x] T145 Verify all TypeScript types pass strict mode compilation
- [x] T146 [P] Add JSDoc comments to all public service methods
- [x] T147 Run quickstart.md validation to verify setup instructions
- [x] T148 Final integration verification: API calls with auth headers work end-to-end

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1 (Setup) ─────────────────────────────────────────────┐
     │                                                       │
     ▼                                                       │
Phase 2 (Foundational) ──────────────────────────────────────┤ BLOCKS
     │                                                       │ ALL
     ├──────────────────┬────────────────────────────────────┘ STORIES
     │                  │
     ▼                  ▼
Phase 3 (US1: API)   Phase 4 (US2: Auth)   Phase 5 (US3: State)
     │                  │                      │
     └──────────────────┴──────────────────────┘
                        │
     ┌──────────────────┼──────────────────┬─────────────────┐
     ▼                  ▼                  ▼                 ▼
Phase 6 (US4)      Phase 7 (US5)      Phase 8 (US6)    Phase 9 (US7)
Workflows          Campaigns          Channels          CDP
     │                  │                  │                 │
     └──────────────────┴──────────────────┴─────────────────┘
                        │
     ┌──────────────────┼──────────────────┐
     ▼                  ▼                  ▼
Phase 10 (US8)     Phase 11 (US9)     Phase 12 (US10)
Real-Time          Billing            Analytics
     │                  │                  │
     └──────────────────┴──────────────────┘
                        │
                        ▼
               Phase 13 (Polish)
```

### User Story Dependencies

| Story | Depends On | Can Parallelize With |
|-------|-----------|---------------------|
| US1 (API Services) | Phase 2 | US2, US3 |
| US2 (Auth) | Phase 2 | US1, US3 |
| US3 (State) | Phase 2 | US1, US2 |
| US4 (Workflows) | US1, US2, US3 | US5, US6, US7 |
| US5 (Campaigns) | US1, US2, US3 | US4, US6, US7 |
| US6 (Channels) | US1, US2, US3 | US4, US5, US7 |
| US7 (CDP) | US1, US2, US3 | US4, US5, US6 |
| US8 (Real-Time) | US1, US2, US3 | US9, US10 |
| US9 (Billing) | US1, US2, US3 | US8, US10 |
| US10 (Analytics) | US1, US2, US3 | US8, US9 |

### Parallel Opportunities per Phase

**Phase 1 (Setup)**:
- T001, T002, T003 can run in parallel (directory creation)
- T004, T005, T006, T007 can run in parallel (config files)

**Phase 2 (Foundational)**:
- T008-T011 can run in parallel (type definitions)
- T017, T019, T020, T021 can run in parallel (utilities)

**Phase 3 (US1)**:
- T022-T049 can ALL run in parallel (type definitions in separate files)
- T060-T063 can run in parallel (independent services)

---

## Parallel Example: Phase 3 (User Story 1)

```bash
# Launch all type definition tasks in parallel:
Task: "Create Account DTOs in console-v2/src/types/dto/account.dto.ts"
Task: "Create Workflow domain types in console-v2/src/types/domain/workflow.ts"
Task: "Create Campaign domain types in console-v2/src/types/domain/campaign.ts"
Task: "Create Channel domain types in console-v2/src/types/domain/channel.ts"
# ... (all type tasks can run simultaneously)

# Then implement services (some parallelizable):
Task: "Implement AccountService in console-v2/src/services/account.service.ts"
Task: "Implement IntegrationsService in console-v2/src/services/integrations.service.ts"
Task: "Implement QueueService in console-v2/src/services/queue.service.ts"
Task: "Implement FileService in console-v2/src/services/files.service.ts"
```

---

## Implementation Strategy

### MVP First (User Stories 1-3 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: US1 - API Services
4. Complete Phase 4: US2 - Authentication
5. Complete Phase 5: US3 - State Management
6. **STOP and VALIDATE**: Test API calls, auth, and state sync
7. Deploy/demo if ready - application can communicate with backend

### Incremental Delivery

1. Setup + Foundational -> Infrastructure ready
2. Add US1+US2+US3 -> Core foundation complete (MVP!)
3. Add US4 (Workflows) -> Workflow management available
4. Add US5 (Campaigns) -> Campaign management available
5. Add US6 (Channels) -> Channel management available
6. Add US7 (CDP) -> CDP functionality available
7. Add US8 (Real-Time) -> Live updates enabled
8. Add US9 (Billing) -> Billing management available
9. Add US10 (Analytics) -> Analytics available
10. Each story adds value without breaking previous stories

### Parallel Team Strategy

With 3 developers after Phase 2 completion:
- Developer A: US1 (API Services)
- Developer B: US2 (Auth)
- Developer C: US3 (State)

After P1 stories complete:
- Developer A: US4 (Workflows) -> US8 (Real-Time)
- Developer B: US5 (Campaigns) -> US9 (Billing)
- Developer C: US6 (Channels) + US7 (CDP) -> US10 (Analytics)

---

## Summary

| Phase | Story | Tasks | Parallel Tasks |
|-------|-------|-------|----------------|
| 1 | Setup | 7 | 5 |
| 2 | Foundational | 14 | 8 |
| 3 | US1 (API) | 43 | 32 |
| 4 | US2 (Auth) | 14 | 0 |
| 5 | US3 (State) | 10 | 0 |
| 6 | US4 (Workflows) | 9 | 0 |
| 7 | US5 (Campaigns) | 8 | 0 |
| 8 | US6 (Channels) | 6 | 0 |
| 9 | US7 (CDP) | 8 | 0 |
| 10 | US8 (Real-Time) | 10 | 0 |
| 11 | US9 (Billing) | 6 | 0 |
| 12 | US10 (Analytics) | 6 | 0 |
| 13 | Polish | 7 | 4 |
| **Total** | | **148** | **49** |

**Suggested MVP Scope**: Phases 1-5 (User Stories 1-3) = 88 tasks

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Reference `botbat-console/src/` for original implementation patterns
- All TypeScript must pass strict mode (no implicit any)
- Authentication uses Keycloak (same as botbat-console) - NOT Clerk
