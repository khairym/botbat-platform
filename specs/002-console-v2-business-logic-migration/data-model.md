# Data Model: Console v2 Business Logic Migration

**Date**: 2026-01-31  
**Branch**: `002-console-v2-business-logic-migration`

## Overview

This document defines the TypeScript interfaces and domain models for the console-v2 business logic migration. Models are organized by domain area with clear relationships.

---

## Core Entities

### Organization

```typescript
interface Organization {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended' | 'pending';
  plan: SubscriptionPlan;
  quotas: OrganizationQuotas;
  settings: OrganizationSettings;
  memberships: Membership[];
  createdAt: Date;
  updatedAt: Date;
}

interface OrganizationQuotas {
  workflows: { used: number; limit: number };
  campaigns: { used: number; limit: number };
  channels: { used: number; limit: number };
  contacts: { used: number; limit: number };
  messagesPerMonth: { used: number; limit: number };
  storage: { usedBytes: number; limitBytes: number };
}

interface OrganizationSettings {
  timezone: string;
  locale: string;
  features: Record<string, boolean>;
  branding?: {
    logoUrl?: string;
    primaryColor?: string;
  };
}
```

**Relationships:**
- Has many `Membership`
- Has one `Subscription`
- Has many `Workflow`, `Campaign`, `Channel`

---

### User

```typescript
interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  status: 'active' | 'inactive' | 'pending';
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface Membership {
  id: string;
  userId: string;
  organizationId: string;
  role: MembershipRole;
  capabilities: string[];
  status: 'active' | 'invited' | 'suspended';
  invitedAt?: Date;
  joinedAt?: Date;
}

type MembershipRole = 
  | 'owner' 
  | 'admin' 
  | 'supervisor' 
  | 'agent' 
  | 'developer' 
  | 'marketing' 
  | 'reporter';
```

**Relationships:**
- Has many `Membership` (many-to-many with Organization via Membership)

**Validation Rules:**
- Email must be valid format
- At least one owner per organization
- Cannot demote last owner

---

### Workflow

```typescript
interface Workflow {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  status: WorkflowStatus;
  category: string;
  tags: string[];
  trigger: WorkflowTrigger;
  nodes: WorkflowNode[];
  variables: WorkflowVariable[];
  draftVersion?: WorkflowVersion;
  liveVersion?: WorkflowVersion;
  metrics?: WorkflowMetrics;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date;
}

type WorkflowStatus = 'draft' | 'live' | 'paused' | 'archived';

interface WorkflowTrigger {
  type: 'message' | 'keyword' | 'event' | 'schedule' | 'api';
  config: Record<string, any>;
}

interface WorkflowNode {
  id: string;
  type: WorkflowNodeType;
  name: string;
  position: { x: number; y: number };
  data: Record<string, any>;
  connections: WorkflowConnection[];
}

type WorkflowNodeType = 
  | 'start'
  | 'message'
  | 'condition'
  | 'action'
  | 'wait'
  | 'api_call'
  | 'assign'
  | 'end';

interface WorkflowConnection {
  sourceId: string;
  targetId: string;
  condition?: string;
}

interface WorkflowVariable {
  key: string;
  defaultValue?: any;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  scope: 'workflow' | 'session' | 'global';
}

interface WorkflowVersion {
  id: string;
  version: number;
  nodes: WorkflowNode[];
  variables: WorkflowVariable[];
  createdAt: Date;
  createdBy: string;
}

interface WorkflowMetrics {
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  averageCompletionTime: number; // milliseconds
  lastExecutedAt?: Date;
}
```

**Relationships:**
- Belongs to `Organization`
- Has many `WorkflowVersion`
- Used by `Campaign`

**State Transitions:**
- draft → live (on publish)
- live → paused (on pause)
- paused → live (on resume)
- any → archived (on archive)

---

### Campaign

```typescript
interface Campaign {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  status: CampaignStatus;
  workflowId: string;
  channels: CampaignChannel[];
  audience: CampaignAudience;
  schedule: CampaignSchedule;
  variables: CampaignVariable[];
  progress?: CampaignProgress;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

type CampaignStatus = 
  | 'draft'
  | 'scheduled'
  | 'running'
  | 'paused'
  | 'completed'
  | 'cancelled'
  | 'failed';

interface CampaignChannel {
  channelId: string;
  channelType: ChannelType;
  templateId?: string;
  priority: number;
}

interface CampaignAudience {
  type: 'segment' | 'file' | 'all';
  segmentId?: string;
  fileId?: string;
  totalCount?: number;
  columnMappings?: Record<string, string>;
}

interface CampaignSchedule {
  type: 'immediate' | 'scheduled' | 'recurring';
  startAt?: Date;
  endAt?: Date;
  timezone: string;
  recurrence?: {
    pattern: 'daily' | 'weekly' | 'monthly';
    interval: number;
    daysOfWeek?: number[];
  };
}

interface CampaignVariable {
  key: string;
  source: 'static' | 'column' | 'profile';
  value?: any;
  columnName?: string;
  profileAttribute?: string;
}

interface CampaignProgress {
  totalContacts: number;
  sent: number;
  delivered: number;
  read: number;
  replied: number;
  failed: number;
  lastUpdatedAt: Date;
}
```

**Relationships:**
- Belongs to `Organization`
- References `Workflow`
- Has many `Channel`
- May reference `Segment`

**State Transitions:**
- draft → scheduled (on schedule)
- draft → running (on immediate start)
- scheduled → running (at scheduled time)
- running → paused (on pause)
- running → completed (when all contacts processed)
- running → failed (on critical error)
- paused → running (on resume)
- any → cancelled (on cancel)

---

### Channel

```typescript
interface Channel {
  id: string;
  organizationId: string;
  name: string;
  type: ChannelType;
  status: ChannelStatus;
  credentials: ChannelCredentials;
  config: ChannelConfig;
  usage: ChannelUsage;
  createdAt: Date;
  updatedAt: Date;
  verifiedAt?: Date;
}

type ChannelType = 
  | 'whatsapp'
  | 'webchat'
  | 'sms'
  | 'email'
  | 'messenger'
  | 'instagram'
  | 'telegram';

type ChannelStatus = 
  | 'pending'
  | 'verifying'
  | 'active'
  | 'suspended'
  | 'disconnected';

interface ChannelCredentials {
  // WhatsApp
  phoneNumber?: string;
  phoneNumberId?: string;
  businessAccountId?: string;
  accessToken?: string;
  
  // Webchat
  apiKey?: string;
  widgetId?: string;
  
  // Generic
  [key: string]: any;
}

interface ChannelConfig {
  welcomeMessage?: string;
  defaultLanguage?: string;
  operatingHours?: {
    enabled: boolean;
    timezone: string;
    schedule: Record<string, { start: string; end: string }>;
  };
  autoReply?: {
    enabled: boolean;
    message: string;
  };
}

interface ChannelUsage {
  messagesThisMonth: number;
  messagesTotal: number;
  conversationsThisMonth: number;
  lastMessageAt?: Date;
}
```

**Relationships:**
- Belongs to `Organization`
- Used by `Campaign`
- Has many `Conversation`
- Has many `Template`

---

### Conversation

```typescript
interface Conversation {
  id: string;
  organizationId: string;
  channelId: string;
  profileId?: string;
  status: ConversationStatus;
  assignedTo?: string;
  queueId?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  tags: string[];
  metadata: Record<string, any>;
  messages: Message[];
  unreadCount: number;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
  closedAt?: Date;
}

type ConversationStatus = 
  | 'open'
  | 'assigned'
  | 'pending'
  | 'resolved'
  | 'closed';

interface Message {
  id: string;
  conversationId: string;
  direction: 'inbound' | 'outbound';
  type: MessageType;
  content: MessageContent;
  status: MessageStatus;
  sender: MessageSender;
  timestamp: Date;
  metadata?: Record<string, any>;
}

type MessageType = 
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'location'
  | 'template'
  | 'interactive'
  | 'system';

interface MessageContent {
  text?: string;
  mediaUrl?: string;
  mimeType?: string;
  caption?: string;
  templateName?: string;
  templateParams?: Record<string, any>;
  buttons?: MessageButton[];
  location?: { latitude: number; longitude: number };
}

type MessageStatus = 
  | 'pending'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'failed'
  | 'deleted';

interface MessageSender {
  type: 'user' | 'agent' | 'bot' | 'system';
  id?: string;
  name?: string;
}

interface MessageButton {
  type: 'reply' | 'url' | 'call';
  text: string;
  payload?: string;
}
```

**Relationships:**
- Belongs to `Organization`
- Belongs to `Channel`
- May belong to `Profile`
- Has many `Message`
- May be assigned to `User`

**State Transitions:**
- open → assigned (on agent pickup)
- assigned → pending (on wait for customer)
- pending → assigned (on customer reply)
- assigned → resolved (on agent resolution)
- resolved → closed (after timeout or confirmation)
- any → open (on reopen)

---

### Segment (CDP)

```typescript
interface Segment {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  type: 'dynamic' | 'static';
  conditions: SegmentCondition[];
  profileCount: number;
  lastCalculatedAt?: Date;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

interface SegmentCondition {
  id: string;
  property: string;
  operator: SegmentOperator;
  value: any;
  combinator: 'and' | 'or';
}

type SegmentOperator = 
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'not_contains'
  | 'starts_with'
  | 'ends_with'
  | 'greater_than'
  | 'less_than'
  | 'between'
  | 'in'
  | 'not_in'
  | 'is_set'
  | 'is_not_set';
```

**Relationships:**
- Belongs to `Organization`
- Has many `Profile` (dynamically calculated)
- Used by `Campaign`

---

### Profile (CDP)

```typescript
interface Profile {
  id: string;
  organizationId: string;
  externalId?: string;
  identifiers: ProfileIdentifier[];
  attributes: Record<string, any>;
  segments: string[]; // Segment IDs
  events: ProfileEvent[];
  score?: number;
  createdAt: Date;
  updatedAt: Date;
  lastActivityAt?: Date;
}

interface ProfileIdentifier {
  type: 'email' | 'phone' | 'external_id' | 'custom';
  value: string;
  primary: boolean;
  verifiedAt?: Date;
}

interface ProfileEvent {
  id: string;
  type: string;
  properties: Record<string, any>;
  timestamp: Date;
  source: string;
}
```

**Relationships:**
- Belongs to `Organization`
- Has many `Conversation`
- Belongs to many `Segment`

---

### Template

```typescript
interface Template {
  id: string;
  organizationId: string;
  channelId?: string;
  name: string;
  type: TemplateType;
  status: TemplateStatus;
  language: string;
  category: TemplateCategory;
  content: TemplateContent;
  variables: TemplateVariable[];
  qualityScore?: number;
  rejectionReason?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  approvedAt?: Date;
}

type TemplateType = 'whatsapp' | 'email' | 'sms';
type TemplateStatus = 'draft' | 'pending' | 'approved' | 'rejected';
type TemplateCategory = 
  | 'marketing'
  | 'utility'
  | 'authentication'
  | 'service';

interface TemplateContent {
  header?: {
    type: 'text' | 'image' | 'video' | 'document';
    content: string;
  };
  body: string;
  footer?: string;
  buttons?: TemplateButton[];
}

interface TemplateButton {
  type: 'quick_reply' | 'url' | 'call' | 'copy_code';
  text: string;
  payload?: string;
}

interface TemplateVariable {
  key: string;
  example: string;
  description?: string;
}
```

**Relationships:**
- Belongs to `Organization`
- May belong to `Channel`
- Used by `Campaign`

---

### Subscription & Billing

```typescript
interface Subscription {
  id: string;
  organizationId: string;
  planId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  billingCycle: 'monthly' | 'annual';
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  paymentMethodId?: string;
  stripeSubscriptionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

type SubscriptionStatus = 
  | 'active'
  | 'past_due'
  | 'cancelled'
  | 'trialing'
  | 'paused';

interface SubscriptionPlan {
  id: string;
  name: string;
  tier: 'free' | 'starter' | 'professional' | 'enterprise';
  price: {
    monthly: number;
    annual: number;
    currency: string;
  };
  features: string[];
  limits: {
    workflows: number;
    campaigns: number;
    channels: number;
    contacts: number;
    messagesPerMonth: number;
    storageBytes: number;
    teamMembers: number;
  };
  overagePricing?: {
    messages: number; // per 1000
    contacts: number; // per 1000
    storage: number; // per GB
  };
}

interface Invoice {
  id: string;
  organizationId: string;
  subscriptionId: string;
  status: 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';
  amount: number;
  currency: string;
  periodStart: Date;
  periodEnd: Date;
  lineItems: InvoiceLineItem[];
  paidAt?: Date;
  dueDate: Date;
  invoiceUrl?: string;
  stripeInvoiceId?: string;
}

interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}
```

**Relationships:**
- `Subscription` belongs to `Organization`
- `Invoice` belongs to `Subscription`

---

## Entity Relationship Diagram

```
┌─────────────────┐
│   Organization  │
└───────┬─────────┘
        │
        ├──────────────┬─────────────┬──────────────┬─────────────┐
        │              │             │              │             │
        ▼              ▼             ▼              ▼             ▼
┌───────────────┐ ┌─────────┐ ┌──────────┐ ┌───────────┐ ┌────────────┐
│   Membership  │ │Workflow │ │ Channel  │ │  Segment  │ │Subscription│
│    (User)     │ │         │ │          │ │   (CDP)   │ │            │
└───────────────┘ └────┬────┘ └────┬─────┘ └─────┬─────┘ └────────────┘
                       │           │             │
                       │           │             │
                       ▼           ▼             ▼
                 ┌──────────┐ ┌────────────┐ ┌─────────┐
                 │ Campaign │ │Conversation│ │ Profile │
                 └──────────┘ │  (Message) │ │  (CDP)  │
                              └────────────┘ └─────────┘
                                    │
                                    ▼
                              ┌──────────┐
                              │ Template │
                              └──────────┘
```

---

## Validation Rules Summary

| Entity | Rule |
|--------|------|
| Organization | Name 3-100 chars, unique slug |
| User | Valid email, unique per organization |
| Membership | One owner minimum per org |
| Workflow | Name required, valid node connections |
| Campaign | Requires workflow, valid channel selection |
| Channel | Valid credentials per type |
| Conversation | Must belong to channel |
| Message | Content required, valid type |
| Segment | At least one condition |
| Profile | At least one identifier |
| Template | Body required, variables matched |
| Subscription | Valid plan, payment method if not free |
