# API Service Contracts

**Date**: 2026-01-31  
**Branch**: `002-console-v2-business-logic-migration`

## Overview

This document defines the API service contracts for the console-v2 business logic migration. Each service follows a consistent pattern with TypeScript interfaces for request/response types.

---

## Service Architecture

All services follow this pattern:

```typescript
// Base service pattern
interface ServiceConfig {
  baseUrl: string;
  timeout?: number;
}

// All requests include these headers (handled by interceptor)
interface RequestHeaders {
  'Authorization': `Bearer ${string}`;
  'X-Organization-Id': string;
  'Content-Type': 'application/json';
}

// Paginated response pattern
interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
```

---

## 1. AccountService

### Bootstrap
```typescript
// GET /api/v1/account/bootstrap
interface BootstrapResponse {
  user: User;
  organizations: Organization[];
  currentOrganization?: Organization;
  subscription?: Subscription;
  permissions: string[];
}
```

### Organizations
```typescript
// GET /api/v1/organizations
interface GetOrganizationsResponse {
  organizations: Organization[];
}

// GET /api/v1/organizations/:id
interface GetOrganizationResponse {
  organization: Organization;
}

// POST /api/v1/organizations
interface CreateOrganizationRequest {
  name: string;
  slug?: string;
}
interface CreateOrganizationResponse {
  organization: Organization;
}

// PUT /api/v1/organizations/:id
interface UpdateOrganizationRequest {
  name?: string;
  settings?: Partial<OrganizationSettings>;
}
interface UpdateOrganizationResponse {
  organization: Organization;
}
```

### Credentials
```typescript
// GET /api/v1/organizations/:id/credentials
interface GetCredentialsResponse {
  apiKey: string;
  webhookSecret: string;
  createdAt: Date;
}

// POST /api/v1/organizations/:id/credentials/regenerate
interface RegenerateCredentialsResponse {
  apiKey: string;
  webhookSecret: string;
}
```

---

## 2. WorkflowsService

### CRUD Operations
```typescript
// GET /api/v1/workflows
interface GetWorkflowsRequest {
  page?: number;
  limit?: number;
  search?: string;
  status?: WorkflowStatus;
  category?: string;
}
interface GetWorkflowsResponse extends PaginatedResponse<Workflow> {}

// GET /api/v1/workflows/:id
interface GetWorkflowResponse {
  workflow: Workflow;
}

// POST /api/v1/workflows
interface CreateWorkflowRequest {
  name: string;
  description?: string;
  category?: string;
  trigger: WorkflowTrigger;
}
interface CreateWorkflowResponse {
  workflow: Workflow;
}

// PUT /api/v1/workflows/:id
interface UpdateWorkflowRequest {
  name?: string;
  description?: string;
  category?: string;
  status?: WorkflowStatus;
  trigger?: WorkflowTrigger;
}
interface UpdateWorkflowResponse {
  workflow: Workflow;
}

// DELETE /api/v1/workflows/:id
interface DeleteWorkflowResponse {
  success: boolean;
}
```

### Nodes & Versions
```typescript
// GET /api/v1/workflows/:id/nodes
interface GetWorkflowNodesResponse {
  nodes: WorkflowNode[];
  variables: WorkflowVariable[];
}

// PUT /api/v1/workflows/:id/nodes
interface UpdateWorkflowNodesRequest {
  nodes: WorkflowNode[];
  variables?: WorkflowVariable[];
}
interface UpdateWorkflowNodesResponse {
  nodes: WorkflowNode[];
  variables: WorkflowVariable[];
}

// GET /api/v1/workflows/:id/versions
interface GetWorkflowVersionsResponse {
  versions: WorkflowVersion[];
}

// POST /api/v1/workflows/:id/versions/:versionId/restore
interface RestoreVersionResponse {
  workflow: Workflow;
}
```

### Publishing & Execution
```typescript
// POST /api/v1/workflows/:id/publish
interface PublishWorkflowResponse {
  workflow: Workflow;
  liveVersion: WorkflowVersion;
}

// POST /api/v1/workflows/:id/unpublish
interface UnpublishWorkflowResponse {
  workflow: Workflow;
}

// POST /api/v1/workflows/:id/validate
interface ValidateWorkflowRequest {
  nodes: WorkflowNode[];
}
interface ValidateWorkflowResponse {
  valid: boolean;
  errors: ValidationError[];
}

interface ValidationError {
  nodeId: string;
  field?: string;
  message: string;
  severity: 'error' | 'warning';
}

// POST /api/v1/workflows/:id/simulate
interface SimulateWorkflowRequest {
  input: Record<string, any>;
  variables?: Record<string, any>;
}
interface SimulateWorkflowResponse {
  executionId: string;
  steps: SimulationStep[];
  output: Record<string, any>;
  duration: number;
}

interface SimulationStep {
  nodeId: string;
  nodeName: string;
  status: 'success' | 'failure' | 'skipped';
  input: any;
  output: any;
  duration: number;
}
```

### Test Suites
```typescript
// GET /api/v1/workflows/:id/test-suites
interface GetTestSuitesResponse {
  testSuites: TestSuite[];
}

// POST /api/v1/workflows/:id/test-suites
interface CreateTestSuiteRequest {
  name: string;
  scenarios: TestScenario[];
}
interface CreateTestSuiteResponse {
  testSuite: TestSuite;
}

interface TestSuite {
  id: string;
  name: string;
  scenarios: TestScenario[];
  lastRunAt?: Date;
  lastRunStatus?: 'passed' | 'failed';
}

interface TestScenario {
  id: string;
  name: string;
  input: Record<string, any>;
  expectedOutput: Record<string, any>;
}

// POST /api/v1/workflows/:id/test-suites/:suiteId/run
interface RunTestSuiteResponse {
  runId: string;
  status: 'passed' | 'failed';
  results: TestResult[];
  duration: number;
}

interface TestResult {
  scenarioId: string;
  status: 'passed' | 'failed';
  actualOutput: Record<string, any>;
  error?: string;
}
```

### Analytics
```typescript
// GET /api/v1/workflows/:id/analytics
interface GetWorkflowAnalyticsRequest {
  startDate: string;
  endDate: string;
}
interface GetWorkflowAnalyticsResponse {
  executions: {
    total: number;
    successful: number;
    failed: number;
  };
  performance: {
    averageDuration: number;
    p95Duration: number;
  };
  timeline: {
    date: string;
    executions: number;
    successRate: number;
  }[];
}
```

---

## 3. CampaignsService

### CRUD Operations
```typescript
// GET /api/v1/campaigns
interface GetCampaignsRequest {
  page?: number;
  limit?: number;
  status?: CampaignStatus;
  search?: string;
}
interface GetCampaignsResponse extends PaginatedResponse<Campaign> {}

// GET /api/v1/campaigns/:id
interface GetCampaignResponse {
  campaign: Campaign;
}

// POST /api/v1/campaigns
interface CreateCampaignRequest {
  name: string;
  description?: string;
  workflowId: string;
  channels: CampaignChannel[];
  schedule: CampaignSchedule;
}
interface CreateCampaignResponse {
  campaign: Campaign;
}

// PUT /api/v1/campaigns/:id
interface UpdateCampaignRequest {
  name?: string;
  description?: string;
  channels?: CampaignChannel[];
  schedule?: CampaignSchedule;
  variables?: CampaignVariable[];
}
interface UpdateCampaignResponse {
  campaign: Campaign;
}

// DELETE /api/v1/campaigns/:id
interface DeleteCampaignResponse {
  success: boolean;
}
```

### Audience & Files
```typescript
// POST /api/v1/campaigns/:id/audience/upload
// Content-Type: multipart/form-data
interface UploadAudienceRequest {
  file: File;
}
interface UploadAudienceResponse {
  fileId: string;
  fileName: string;
  rowCount: number;
  columns: string[];
  sampleRows: Record<string, any>[];
}

// POST /api/v1/campaigns/:id/audience/mapping
interface SetColumnMappingRequest {
  fileId: string;
  mappings: Record<string, string>;
}
interface SetColumnMappingResponse {
  campaign: Campaign;
  validContacts: number;
  invalidContacts: number;
  errors: MappingError[];
}

interface MappingError {
  row: number;
  column: string;
  value: any;
  message: string;
}
```

### Execution Control
```typescript
// POST /api/v1/campaigns/:id/start
interface StartCampaignResponse {
  campaign: Campaign;
}

// POST /api/v1/campaigns/:id/pause
interface PauseCampaignResponse {
  campaign: Campaign;
}

// POST /api/v1/campaigns/:id/resume
interface ResumeCampaignResponse {
  campaign: Campaign;
}

// POST /api/v1/campaigns/:id/cancel
interface CancelCampaignResponse {
  campaign: Campaign;
}

// GET /api/v1/campaigns/:id/progress
interface GetCampaignProgressResponse {
  progress: CampaignProgress;
  recentActivity: CampaignActivity[];
}

interface CampaignActivity {
  timestamp: Date;
  type: 'sent' | 'delivered' | 'read' | 'replied' | 'failed';
  count: number;
}
```

---

## 4. ChannelsService

```typescript
// GET /api/v1/channels
interface GetChannelsResponse {
  channels: Channel[];
}

// GET /api/v1/channels/:id
interface GetChannelResponse {
  channel: Channel;
}

// POST /api/v1/channels
interface CreateChannelRequest {
  name: string;
  type: ChannelType;
  credentials: ChannelCredentials;
  config?: ChannelConfig;
}
interface CreateChannelResponse {
  channel: Channel;
}

// PUT /api/v1/channels/:id
interface UpdateChannelRequest {
  name?: string;
  config?: ChannelConfig;
}
interface UpdateChannelResponse {
  channel: Channel;
}

// DELETE /api/v1/channels/:id
interface DeleteChannelResponse {
  success: boolean;
}

// POST /api/v1/channels/:id/verify
interface VerifyChannelResponse {
  channel: Channel;
  verified: boolean;
  message?: string;
}

// GET /api/v1/channels/:id/usage
interface GetChannelUsageRequest {
  startDate: string;
  endDate: string;
}
interface GetChannelUsageResponse {
  usage: ChannelUsage;
  daily: { date: string; messages: number; conversations: number }[];
}
```

---

## 5. ConversationsService

```typescript
// GET /api/v1/conversations
interface GetConversationsRequest {
  page?: number;
  limit?: number;
  status?: ConversationStatus;
  channelId?: string;
  assignedTo?: string;
  queueId?: string;
}
interface GetConversationsResponse extends PaginatedResponse<Conversation> {}

// GET /api/v1/conversations/:id
interface GetConversationResponse {
  conversation: Conversation;
}

// GET /api/v1/conversations/:id/messages
interface GetMessagesRequest {
  limit?: number;
  before?: string; // cursor
}
interface GetMessagesResponse {
  messages: Message[];
  hasMore: boolean;
  cursor?: string;
}

// POST /api/v1/conversations/:id/messages
interface SendMessageRequest {
  type: MessageType;
  content: MessageContent;
}
interface SendMessageResponse {
  message: Message;
}

// PUT /api/v1/conversations/:id/assign
interface AssignConversationRequest {
  userId?: string;
  queueId?: string;
}
interface AssignConversationResponse {
  conversation: Conversation;
}

// PUT /api/v1/conversations/:id/status
interface UpdateConversationStatusRequest {
  status: ConversationStatus;
}
interface UpdateConversationStatusResponse {
  conversation: Conversation;
}

// SSE: GET /api/v1/conversations/:id/stream
// Event types: message, typing, status_change, read_receipt
```

---

## 6. CDPService

### Profiles
```typescript
// GET /api/v1/cdp/profiles
interface GetProfilesRequest {
  page?: number;
  limit?: number;
  search?: string;
  segmentId?: string;
}
interface GetProfilesResponse extends PaginatedResponse<Profile> {}

// GET /api/v1/cdp/profiles/:id
interface GetProfileResponse {
  profile: Profile;
}

// POST /api/v1/cdp/profiles
interface CreateProfileRequest {
  identifiers: ProfileIdentifier[];
  attributes?: Record<string, any>;
}
interface CreateProfileResponse {
  profile: Profile;
}

// PUT /api/v1/cdp/profiles/:id
interface UpdateProfileRequest {
  identifiers?: ProfileIdentifier[];
  attributes?: Record<string, any>;
}
interface UpdateProfileResponse {
  profile: Profile;
}

// POST /api/v1/cdp/profiles/search
interface SearchProfilesRequest {
  conditions: SegmentCondition[];
  limit?: number;
}
interface SearchProfilesResponse {
  profiles: Profile[];
  total: number;
}
```

### Segments
```typescript
// GET /api/v1/cdp/segments
interface GetSegmentsResponse {
  segments: Segment[];
}

// GET /api/v1/cdp/segments/:id
interface GetSegmentResponse {
  segment: Segment;
}

// POST /api/v1/cdp/segments
interface CreateSegmentRequest {
  name: string;
  description?: string;
  type: 'dynamic' | 'static';
  conditions: SegmentCondition[];
}
interface CreateSegmentResponse {
  segment: Segment;
}

// PUT /api/v1/cdp/segments/:id
interface UpdateSegmentRequest {
  name?: string;
  description?: string;
  conditions?: SegmentCondition[];
}
interface UpdateSegmentResponse {
  segment: Segment;
}

// DELETE /api/v1/cdp/segments/:id
interface DeleteSegmentResponse {
  success: boolean;
}

// POST /api/v1/cdp/segments/:id/preview
interface PreviewSegmentRequest {
  conditions: SegmentCondition[];
  limit?: number;
}
interface PreviewSegmentResponse {
  profiles: Profile[];
  estimatedCount: number;
}

// POST /api/v1/cdp/segments/:id/recalculate
interface RecalculateSegmentResponse {
  segment: Segment;
  profileCount: number;
}
```

---

## 7. TemplatesService

```typescript
// GET /api/v1/templates
interface GetTemplatesRequest {
  channelId?: string;
  type?: TemplateType;
  status?: TemplateStatus;
  category?: TemplateCategory;
}
interface GetTemplatesResponse {
  templates: Template[];
}

// GET /api/v1/templates/:id
interface GetTemplateResponse {
  template: Template;
}

// POST /api/v1/templates
interface CreateTemplateRequest {
  name: string;
  type: TemplateType;
  channelId?: string;
  language: string;
  category: TemplateCategory;
  content: TemplateContent;
  variables?: TemplateVariable[];
}
interface CreateTemplateResponse {
  template: Template;
}

// PUT /api/v1/templates/:id
interface UpdateTemplateRequest {
  name?: string;
  content?: TemplateContent;
  variables?: TemplateVariable[];
}
interface UpdateTemplateResponse {
  template: Template;
}

// DELETE /api/v1/templates/:id
interface DeleteTemplateResponse {
  success: boolean;
}

// POST /api/v1/templates/:id/submit
interface SubmitTemplateResponse {
  template: Template;
}

// GET /api/v1/templates/languages
interface GetTemplateLanguagesResponse {
  languages: { code: string; name: string }[];
}
```

---

## 8. BillingService

```typescript
// GET /api/v1/billing/subscription
interface GetSubscriptionResponse {
  subscription: Subscription;
  usage: OrganizationQuotas;
}

// GET /api/v1/billing/plans
interface GetPlansResponse {
  plans: SubscriptionPlan[];
}

// POST /api/v1/billing/subscription
interface CreateSubscriptionRequest {
  planId: string;
  billingCycle: 'monthly' | 'annual';
  paymentMethodId: string;
}
interface CreateSubscriptionResponse {
  subscription: Subscription;
  clientSecret?: string; // For Stripe confirmation
}

// PUT /api/v1/billing/subscription
interface UpdateSubscriptionRequest {
  planId?: string;
  billingCycle?: 'monthly' | 'annual';
}
interface UpdateSubscriptionResponse {
  subscription: Subscription;
}

// POST /api/v1/billing/subscription/cancel
interface CancelSubscriptionResponse {
  subscription: Subscription;
}

// GET /api/v1/billing/invoices
interface GetInvoicesResponse {
  invoices: Invoice[];
}

// GET /api/v1/billing/payment-methods
interface GetPaymentMethodsResponse {
  paymentMethods: PaymentMethod[];
  defaultPaymentMethodId?: string;
}

interface PaymentMethod {
  id: string;
  type: 'card';
  card: {
    brand: string;
    last4: string;
    expMonth: number;
    expYear: number;
  };
  isDefault: boolean;
}

// POST /api/v1/billing/payment-methods
interface AddPaymentMethodRequest {
  paymentMethodId: string; // From Stripe.js
  setAsDefault?: boolean;
}
interface AddPaymentMethodResponse {
  paymentMethod: PaymentMethod;
}

// DELETE /api/v1/billing/payment-methods/:id
interface RemovePaymentMethodResponse {
  success: boolean;
}
```

---

## 9. AnalyticsService

```typescript
// GET /api/v1/analytics/overview
interface GetOverviewRequest {
  startDate: string;
  endDate: string;
}
interface GetOverviewResponse {
  conversations: {
    total: number;
    change: number;
  };
  messages: {
    inbound: number;
    outbound: number;
    change: number;
  };
  responseTime: {
    average: number;
    change: number;
  };
  satisfaction: {
    score: number;
    change: number;
  };
}

// GET /api/v1/analytics/channels
interface GetChannelAnalyticsRequest {
  startDate: string;
  endDate: string;
  channelIds?: string[];
}
interface GetChannelAnalyticsResponse {
  channels: {
    channelId: string;
    channelName: string;
    messages: number;
    conversations: number;
    responseTime: number;
  }[];
}

// GET /api/v1/analytics/workflows
interface GetWorkflowAnalyticsRequest {
  startDate: string;
  endDate: string;
  workflowIds?: string[];
}
interface GetWorkflowAnalyticsResponse {
  workflows: {
    workflowId: string;
    workflowName: string;
    executions: number;
    successRate: number;
    averageDuration: number;
  }[];
}

// GET /api/v1/analytics/agents
interface GetAgentAnalyticsRequest {
  startDate: string;
  endDate: string;
  agentIds?: string[];
}
interface GetAgentAnalyticsResponse {
  agents: {
    agentId: string;
    agentName: string;
    conversations: number;
    messages: number;
    averageResponseTime: number;
    satisfactionScore: number;
  }[];
}
```

---

## 10. DashboardService

```typescript
// GET /api/v1/dashboard
interface GetDashboardResponse {
  quickStats: {
    activeConversations: number;
    unassignedConversations: number;
    activeCampaigns: number;
    pendingTemplates: number;
  };
  recentActivity: DashboardActivity[];
  channelStatus: {
    channelId: string;
    channelName: string;
    status: ChannelStatus;
    lastMessageAt?: Date;
  }[];
  quotaUsage: OrganizationQuotas;
}

interface DashboardActivity {
  id: string;
  type: 'conversation' | 'campaign' | 'workflow' | 'user';
  action: string;
  description: string;
  timestamp: Date;
  actorId?: string;
  actorName?: string;
}
```

---

## Error Response Format

All API errors follow this format:

```typescript
interface APIError {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
    field?: string; // For validation errors
  };
  status: number;
  timestamp: string;
  requestId: string;
}
```

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `UNAUTHORIZED` | 401 | Invalid or expired token |
| `PAYMENT_REQUIRED` | 402 | Subscription expired |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `VALIDATION_ERROR` | 400 | Invalid request data |
| `QUOTA_EXCEEDED` | 403 | Usage limit reached |
| `CONFLICT` | 409 | Resource conflict |
| `RATE_LIMITED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Server error |
