# Data Model: Botbat Ops Control Panel

**Feature**: 006-ops-control-panel
**Date**: 2026-02-04

## Overview

This document describes the data entities used by the Botbat Ops Control Panel. The entities are defined in the shared PostgreSQL database (managed by botbat-apis via Prisma) and accessed directly by botbat-ops for admin operations.

## Entity Relationship Diagram

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Organization   │────<│    Membership    │>────│      User        │
└────────┬─────────┘     └──────────────────┘     └──────────────────┘
         │                                                  │
         │ 1:N                                              │
         ▼                                                  │
┌──────────────────┐                                        │
│   Subscription   │                                        │
└────────┬─────────┘                                        │
         │                                                  │
         │ 1:N                                              │
         ▼                                                  │
┌──────────────────┐                                        │
│     Invoice      │                                        │
└──────────────────┘                                        │
                                                            │
┌──────────────────┐                                        │
│ SenderRegistration│───────────────────────────────────────┘
└──────────────────┘
         │
         │ N:1
         ▼
┌──────────────────┐
│   Organization   │
└──────────────────┘

┌──────────────────┐     ┌──────────────────┐
│  SupportTicket   │────<│ TicketMessage    │
└────────┬─────────┘     └──────────────────┘
         │
         │ 1:N
         ▼
┌──────────────────┐
│   TicketNote     │
└──────────────────┘

┌──────────────────┐
│   ActivityLog    │ (standalone audit trail)
└──────────────────┘

┌──────────────────┐
│      Alert       │ (standalone notifications)
└──────────────────┘
```

## Core Entities

### Organization

The primary tenant entity representing a customer business.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key | Required, unique |
| name | String | Organization name | Required, max 255 chars |
| status | Enum | Organization status | ACTIVE, INACTIVE, SUSPENDED, DELETED |
| address | String | Physical address | Optional |
| country | String | Country name | Optional |
| countryCode | String | ISO country code | Optional, 2 chars |
| currency | String | Preferred currency | Optional, 3 chars (ISO 4217) |
| description | String | Organization description | Optional |
| industry | String | Business industry | Optional |
| size | Enum | Organization size | SMALL, MEDIUM, LARGE |
| primaryContact | String | Contact person name | Optional |
| primaryEmail | String | Contact email | Optional, valid email format |
| primaryPhone | String | Contact phone | Optional |
| website | String | Website URL | Optional, valid URL format |
| timezone | String | Preferred timezone | Optional, IANA timezone |
| monthlyQuota | Integer | Message quota | Optional, default null |
| emailEnabled | Boolean | Email channel enabled | Default false |
| smsEnabled | Boolean | SMS channel enabled | Default false |
| whatsappEnabled | Boolean | WhatsApp enabled | Default false |
| stripeCustomerId | String | Stripe customer ID | Optional |
| keycloakGroupId | String | Keycloak group ID | Optional |
| createdAt | DateTime | Creation timestamp | Required, auto-set |
| updatedAt | DateTime | Last update timestamp | Required, auto-update |

**Relationships**:
- Has many Subscriptions
- Has many Memberships (users)
- Has many SenderRegistrations
- Has many SupportTickets
- Has many Channels, Workflows, Campaigns (counted, not directly managed in ops)

**State Transitions**:
```
ACTIVE ──> SUSPENDED ──> ACTIVE (reactivation)
ACTIVE ──> INACTIVE ──> ACTIVE (reactivation)
ACTIVE ──> DELETED (soft delete, no return)
SUSPENDED ──> DELETED
INACTIVE ──> DELETED
```

---

### Subscription

Billing relationship between organization and plan.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key | Required, unique |
| organizationId | UUID | Foreign key to Organization | Required |
| planId | UUID | Foreign key to Plan | Required |
| stripeSubId | String | Stripe subscription ID | Optional |
| stripeCustomerId | String | Stripe customer ID | Optional |
| status | Enum | Subscription status | See status enum below |
| type | Enum | Subscription type | MAIN_PLAN, USER_LICENSE |
| quantity | Integer | Seat count | Optional, default 1 |
| currentPeriodStart | DateTime | Billing period start | Required |
| currentPeriodEnd | DateTime | Billing period end | Required |
| trialStart | DateTime | Trial start date | Optional |
| trialEnd | DateTime | Trial end date | Optional |
| canceledAt | DateTime | Cancellation timestamp | Optional |
| graceStartDate | DateTime | Grace period start | Optional |
| graceNotifications | Integer | Grace notifications sent | Default 0 |
| lastPaymentAttempt | DateTime | Last payment attempt | Optional |
| paymentFailureCount | Integer | Failed payment count | Default 0 |
| createdAt | DateTime | Creation timestamp | Required |
| updatedAt | DateTime | Last update timestamp | Required |

**Status Enum**:
- ACTIVE - Subscription is current and paid
- CANCELED - Subscription was canceled
- PAST_DUE - Payment overdue, in grace period
- UNPAID - Payment failed, service may be limited
- TRIAL - In trial period
- INCOMPLETE - Setup not complete
- INCOMPLETE_EXPIRED - Setup expired
- PAUSED - Temporarily paused
- PENDING_APPROVAL - Awaiting approval

**Relationships**:
- Belongs to Organization
- Belongs to Plan
- Has many Invoices

---

### Plan

Service tier defining features and pricing.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key | Required, unique |
| name | String | Plan name | Required |
| description | String | Plan description | Optional |
| type | Enum | Plan type | FREE, BASIC, GROWTH, PROFESSIONAL, ENTERPRISE |
| price | Decimal | Monthly price | Required, >= 0 |
| billingCycle | Enum | Billing frequency | MONTHLY, YEARLY |
| features | JSON | Feature flags/limits | Required |
| overagePricing | JSON | Overage rates | Optional |
| stripePriceId | String | Stripe price ID | Optional |
| isActive | Boolean | Plan available for purchase | Default true |
| createdAt | DateTime | Creation timestamp | Required |
| updatedAt | DateTime | Last update timestamp | Required |

---

### Invoice

Billing document for subscription charges.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key | Required, unique |
| subscriptionId | UUID | Foreign key to Subscription | Required |
| stripeInvoiceId | String | Stripe invoice ID | Optional |
| amount | Decimal | Invoice amount | Required, >= 0 |
| currency | String | Currency code | Required, 3 chars |
| status | String | Invoice status | paid, pending, failed, void |
| dueDate | DateTime | Payment due date | Optional |
| paidAt | DateTime | Payment timestamp | Optional |
| createdAt | DateTime | Creation timestamp | Required |

**Relationships**:
- Belongs to Subscription

---

### SenderRegistration

Channel sender compliance record.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key | Required, unique |
| organizationId | UUID | Foreign key to Organization | Required |
| channelType | Enum | Communication channel | WHATSAPP, SMS, EMAIL, etc. |
| provider | String | Service provider | Optional |
| senderId | String | Sender identifier | Optional |
| wabaId | String | WhatsApp Business Account ID | Optional (WhatsApp only) |
| phoneNumberId | String | Phone number ID | Optional |
| displayPhoneNumber | String | Display phone number | Optional |
| documents | JSON | Submitted documents | Optional, key-value pairs |
| status | Enum | Registration status | See status enum below |
| submittedAt | DateTime | Submission timestamp | Optional |
| approvedAt | DateTime | Approval timestamp | Optional |
| rejectedAt | DateTime | Rejection timestamp | Optional |
| channelId | UUID | Linked channel ID | Optional |
| createdAt | DateTime | Creation timestamp | Required |
| updatedAt | DateTime | Last update timestamp | Required |

**Status Enum**:
- PENDING - Awaiting review
- UNDER_REVIEW - Being reviewed by operator
- APPROVED - Registration approved
- REJECTED - Registration rejected
- ACTIVE - Sender is active and usable

**Relationships**:
- Belongs to Organization
- May link to Channel (after approval)

---

### User

Individual account with authentication credentials.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key (Keycloak ID) | Required, unique |
| email | String | User email | Required, unique, valid email |
| firstName | String | First name | Optional |
| lastName | String | Last name | Optional |
| username | String | Username | Optional |
| enabled | Boolean | Account enabled | Default true |
| emailVerified | Boolean | Email verified | Default false |
| createdTimestamp | BigInt | Creation timestamp (ms) | Required |

**Relationships**:
- Has many Memberships (organization associations)

**Note**: User records are managed by Keycloak; ops panel reads from Keycloak API or synced data.

---

### Membership

Association between user and organization with role.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| userId | UUID | Foreign key to User | Required, composite PK |
| organizationId | UUID | Foreign key to Organization | Required, composite PK |
| role | Enum | User role in organization | See role enum below |

**Role Enum**:
- owner - Full control, billing access
- admin - Administrative access
- agent - Customer service agent
- supervisor - Agent supervisor
- marketer - Marketing access
- member - Basic member access

**Relationships**:
- Belongs to User
- Belongs to Organization

---

### SupportTicket (BotbatSupportTicket)

Customer support issue record.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key | Required, unique |
| ticketNumber | String | Human-readable ticket ID | Required, unique, auto-generated |
| organizationId | UUID | Foreign key to Organization | Required |
| submittedById | UUID | User who submitted | Required |
| assignedToId | UUID | Assigned agent | Optional |
| subject | String | Ticket subject | Required, max 255 chars |
| description | String | Ticket description | Required |
| category | Enum | Ticket category | See category enum below |
| priority | Enum | Ticket priority | LOW, MEDIUM, HIGH, URGENT |
| status | Enum | Ticket status | See status enum below |
| resolvedAt | DateTime | Resolution timestamp | Optional |
| closedAt | DateTime | Close timestamp | Optional |
| deletedAt | DateTime | Soft delete timestamp | Optional |
| createdAt | DateTime | Creation timestamp | Required |
| updatedAt | DateTime | Last update timestamp | Required |

**Status Enum**:
- OPEN - New ticket, awaiting response
- IN_PROGRESS - Being worked on
- WAITING_ON_CUSTOMER - Awaiting customer reply
- RESOLVED - Issue resolved
- CLOSED - Ticket closed

**Category Enum**:
- GENERAL_INQUIRY
- TECHNICAL_SUPPORT
- BILLING
- ACCOUNT_ACCESS
- BUG_REPORT
- FEATURE_REQUEST
- INTEGRATION_HELP
- API_SUPPORT
- CHANNEL_SETUP
- WORKFLOW_ASSISTANCE
- CAMPAIGN_HELP
- COMPLIANCE
- SECURITY
- TRAINING
- OTHER

**Relationships**:
- Belongs to Organization
- Has many TicketMessages
- Has many TicketNotes
- Has many TicketHistory entries

---

### TicketMessage (BotbatSupportMessage)

Message in support ticket thread.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key | Required, unique |
| ticketId | UUID | Foreign key to SupportTicket | Required |
| senderId | UUID | Message sender | Required |
| content | String | Message content | Required |
| isFromAgent | Boolean | Sent by agent | Default false |
| createdAt | DateTime | Creation timestamp | Required |

**Relationships**:
- Belongs to SupportTicket

---

### TicketNote (BotbatSupportNote)

Internal note on support ticket (agents only).

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key | Required, unique |
| ticketId | UUID | Foreign key to SupportTicket | Required |
| authorId | UUID | Note author | Required |
| content | String | Note content | Required |
| createdAt | DateTime | Creation timestamp | Required |

**Relationships**:
- Belongs to SupportTicket

---

### ActivityLog

Audit record of administrative actions.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key | Required, unique |
| event | String | Event type/name | Required |
| actorId | UUID | User who performed action | Required |
| actorEmail | String | Actor's email | Optional |
| payload | JSON | Event details | Required |
| organizationId | UUID | Related organization | Optional |
| organizationName | String | Organization name (denormalized) | Optional |
| createdAt | DateTime | Event timestamp | Required |

**Common Event Types**:
- organization.created, organization.updated, organization.suspended
- subscription.created, subscription.canceled, subscription.renewed
- registration.approved, registration.rejected
- user.disabled, user.enabled
- ticket.created, ticket.resolved, ticket.closed

---

### Alert

System notification for critical events.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | UUID | Primary key | Required, unique |
| type | Enum | Alert type | warning, error, info |
| title | String | Alert title | Required |
| message | String | Alert message | Required |
| entityType | String | Related entity type | Required (e.g., 'subscription') |
| entityId | UUID | Related entity ID | Required |
| actionUrl | String | Link to action page | Optional |
| createdAt | DateTime | Alert timestamp | Required |

**Alert Scenarios**:
- Payment failures (error)
- Subscription expiring (warning)
- Registration pending review (info)
- High support ticket volume (warning)

---

## Aggregated Views

### DashboardStats

Computed statistics for dashboard display.

```typescript
interface DashboardStats {
  organizations: {
    total: number;
    active: number;
    suspended: number;
    newThisMonth: number;
  };
  subscriptions: {
    total: number;
    active: number;
    trial: number;
    pastDue: number;
    canceled: number;
  };
  registrations: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  users: {
    total: number;
    activeToday: number;
  };
  revenue: {
    thisMonth: number;
    lastMonth: number;
    growth: number; // percentage
  };
}
```

### TicketStats

Support ticket statistics.

```typescript
interface CustomerTicketStats {
  total: number;
  open: number;
  inProgress: number;
  waitingOnCustomer: number;
  resolved: number;
  closed: number;
  byPriority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
  byCategory: Record<CustomerTicketCategory, number>;
}
```

---

## Validation Rules

| Entity | Field | Rule |
|--------|-------|------|
| Organization | name | Required, 1-255 characters |
| Organization | primaryEmail | Valid email format if provided |
| Organization | website | Valid URL format if provided |
| Subscription | currentPeriodEnd | Must be after currentPeriodStart |
| SupportTicket | subject | Required, 1-255 characters |
| SupportTicket | description | Required, minimum 10 characters |
| TicketMessage | content | Required, minimum 1 character |
| User | email | Required, valid email, unique |

---

## Indexes (Assumed)

For performance, the following database indexes should exist:

| Table | Columns | Type | Purpose |
|-------|---------|------|---------|
| Organization | name | B-tree | Search by name |
| Organization | status | B-tree | Filter by status |
| Organization | createdAt | B-tree | Sort by date |
| Subscription | organizationId | B-tree | Lookup by org |
| Subscription | status | B-tree | Filter by status |
| SupportTicket | ticketNumber | Unique | Lookup by number |
| SupportTicket | organizationId | B-tree | Lookup by org |
| SupportTicket | status | B-tree | Filter by status |
| ActivityLog | createdAt | B-tree | Time-based queries |
| ActivityLog | actorId | B-tree | Filter by actor |
