# Data Model: Ops Billing & Subscription Management

**Feature**: 007-ops-billing-subscriptions  
**Date**: 2026-02-05

## Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                     │
│  ┌──────────────┐         ┌──────────────────┐                     │
│  │     Plan     │◄────────│   Subscription   │                     │
│  └──────────────┘    1:N  └──────────────────┘                     │
│         │                         │                                 │
│         │                         │ N:1                             │
│         │                         ▼                                 │
│         │                 ┌──────────────────┐                     │
│         │                 │   Organization   │                     │
│         │                 └──────────────────┘                     │
│         │                         │                                 │
│         │                         │ 1:N                             │
│         │                         ▼                                 │
│         │                 ┌──────────────────┐                     │
│         └────────────────►│ BillingAuditLog  │◄────────────────────│
│              referenced   └──────────────────┘                     │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## Entities

### Plan (Extended)

Represents a billing plan that organizations can subscribe to.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| name | VARCHAR(100) | NOT NULL | Display name (e.g., "Growth Plan") |
| description | TEXT | | Plan description for display |
| type | ENUM | NOT NULL | FREE, BASIC, GROWTH, PROFESSIONAL, ENTERPRISE |
| price | DECIMAL(10,2) | NOT NULL | Price per billing cycle |
| currency | VARCHAR(3) | NOT NULL, DEFAULT 'USD' | ISO currency code |
| billingCycle | ENUM | NOT NULL | MONTHLY, YEARLY |
| features | JSONB | | List of included features |
| **isHidden** | BOOLEAN | DEFAULT false | **NEW**: Hidden from public, admin-only |
| stripeProductId | VARCHAR(100) | UNIQUE | Stripe Product ID |
| stripePriceId | VARCHAR(100) | UNIQUE | Stripe Price ID |
| **syncStatus** | ENUM | DEFAULT 'PENDING' | **NEW**: PENDING, SYNCED, ERROR |
| **syncError** | TEXT | | **NEW**: Last sync error message |
| **syncedAt** | TIMESTAMP | | **NEW**: Last successful sync |
| isActive | BOOLEAN | DEFAULT true | Soft delete flag |
| createdAt | TIMESTAMP | NOT NULL | Creation timestamp |
| updatedAt | TIMESTAMP | NOT NULL | Last update timestamp |

**Validation Rules**:
- `name` must be unique among active plans
- `price` must be >= 0 (0 for free plans)
- `stripePriceId` required when `syncStatus` = 'SYNCED'

### Subscription (Existing - Reference)

Links an organization to a plan with billing lifecycle.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| organizationId | UUID | FK, NOT NULL | Reference to Organization |
| planId | UUID | FK, NOT NULL | Reference to Plan |
| stripeSubId | VARCHAR(100) | UNIQUE | Stripe Subscription ID |
| status | ENUM | NOT NULL | ACTIVE, TRIALING, PAST_DUE, CANCELED, INCOMPLETE, PAUSED, PENDING_APPROVAL, UNPAID |
| type | ENUM | DEFAULT 'MAIN_PLAN' | MAIN_PLAN, USER_LICENSE |
| currentPeriodStart | TIMESTAMP | | Start of current billing period |
| currentPeriodEnd | TIMESTAMP | | End of current billing period |
| trialStart | TIMESTAMP | | Trial start date (if applicable) |
| trialEnd | TIMESTAMP | | Trial end date (if applicable) |
| cancelAtPeriodEnd | BOOLEAN | DEFAULT false | Scheduled for cancellation |
| canceledAt | TIMESTAMP | | When cancellation was requested |
| endedAt | TIMESTAMP | | When subscription actually ended |
| createdAt | TIMESTAMP | NOT NULL | Creation timestamp |
| updatedAt | TIMESTAMP | NOT NULL | Last update timestamp |

**State Transitions**:
```
                    ┌─────────────┐
                    │  INCOMPLETE │ (payment failed on creation)
                    └──────┬──────┘
                           │ payment succeeds
                           ▼
┌───────────┐      ┌─────────────┐      ┌──────────┐
│  TRIALING │─────►│   ACTIVE    │─────►│ PAST_DUE │
└───────────┘      └─────────────┘      └──────────┘
     │ trial ends       │ cancel            │ payment
     │                  ▼                   │ fails 3x
     │            ┌─────────────┐           │
     └───────────►│  CANCELED   │◄──────────┘
                  └─────────────┘
```

### Organization (Extended)

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| ... | ... | ... | (existing fields) |
| stripeCustomerId | VARCHAR(100) | UNIQUE | Stripe Customer ID |
| **supportAccessLevel** | ENUM | DEFAULT 'BASIC' | **NEW**: BASIC, PRIORITY, ENTERPRISE |
| **supportAccessOverride** | BOOLEAN | DEFAULT false | **NEW**: True if manually set |
| ... | ... | ... | (existing fields) |

### BillingAuditLog (New)

Records all billing-related changes for audit trail.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| action | ENUM | NOT NULL | CREATE, UPDATE, DELETE, CANCEL, SYNC, CHANGE_PLAN |
| entityType | ENUM | NOT NULL | PLAN, SUBSCRIPTION, SUPPORT_ACCESS |
| entityId | UUID | NOT NULL | ID of affected entity |
| organizationId | UUID | FK | Organization if applicable |
| oldValue | JSONB | | Previous state (for updates) |
| newValue | JSONB | | New state |
| adminId | VARCHAR(100) | NOT NULL | Keycloak user ID |
| adminEmail | VARCHAR(255) | NOT NULL | Admin email for display |
| metadata | JSONB | | Additional context |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | When change occurred |

**Indexes**:
- `idx_billing_audit_entity` on (entityType, entityId)
- `idx_billing_audit_org` on (organizationId)
- `idx_billing_audit_admin` on (adminId)
- `idx_billing_audit_created` on (createdAt DESC)

## Enums

### PlanType
```sql
CREATE TYPE plan_type AS ENUM (
  'FREE',
  'BASIC', 
  'GROWTH',
  'PROFESSIONAL',
  'ENTERPRISE'
);
```

### BillingCycle
```sql
CREATE TYPE billing_cycle AS ENUM (
  'MONTHLY',
  'YEARLY'
);
```

### SubscriptionStatus
```sql
CREATE TYPE subscription_status AS ENUM (
  'ACTIVE',
  'TRIALING',
  'PAST_DUE',
  'CANCELED',
  'INCOMPLETE',
  'PAUSED',
  'PENDING_APPROVAL',
  'UNPAID'
);
```

### SyncStatus
```sql
CREATE TYPE sync_status AS ENUM (
  'PENDING',
  'SYNCED',
  'ERROR'
);
```

### SupportAccessLevel
```sql
CREATE TYPE support_access_level AS ENUM (
  'BASIC',
  'PRIORITY',
  'ENTERPRISE'
);
```

### AuditAction
```sql
CREATE TYPE audit_action AS ENUM (
  'CREATE',
  'UPDATE',
  'DELETE',
  'CANCEL',
  'SYNC',
  'CHANGE_PLAN'
);
```

### AuditEntityType
```sql
CREATE TYPE audit_entity_type AS ENUM (
  'PLAN',
  'SUBSCRIPTION',
  'SUPPORT_ACCESS'
);
```

## Migration Script (Reference)

```sql
-- Add isHidden to Plan
ALTER TABLE "Plan" ADD COLUMN IF NOT EXISTS "isHidden" BOOLEAN DEFAULT false;
ALTER TABLE "Plan" ADD COLUMN IF NOT EXISTS "syncStatus" sync_status DEFAULT 'PENDING';
ALTER TABLE "Plan" ADD COLUMN IF NOT EXISTS "syncError" TEXT;
ALTER TABLE "Plan" ADD COLUMN IF NOT EXISTS "syncedAt" TIMESTAMP;

-- Add supportAccessLevel to Organization
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "supportAccessLevel" support_access_level DEFAULT 'BASIC';
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "supportAccessOverride" BOOLEAN DEFAULT false;

-- Create BillingAuditLog table
CREATE TABLE IF NOT EXISTS "BillingAuditLog" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "action" audit_action NOT NULL,
  "entityType" audit_entity_type NOT NULL,
  "entityId" UUID NOT NULL,
  "organizationId" UUID REFERENCES "Organization"("id"),
  "oldValue" JSONB,
  "newValue" JSONB,
  "adminId" VARCHAR(100) NOT NULL,
  "adminEmail" VARCHAR(255) NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS "idx_billing_audit_entity" ON "BillingAuditLog"("entityType", "entityId");
CREATE INDEX IF NOT EXISTS "idx_billing_audit_org" ON "BillingAuditLog"("organizationId");
CREATE INDEX IF NOT EXISTS "idx_billing_audit_admin" ON "BillingAuditLog"("adminId");
CREATE INDEX IF NOT EXISTS "idx_billing_audit_created" ON "BillingAuditLog"("createdAt" DESC);
```

## TypeScript Types

```typescript
// Plan extensions
interface Plan {
  id: string;
  name: string;
  description: string | null;
  type: 'FREE' | 'BASIC' | 'GROWTH' | 'PROFESSIONAL' | 'ENTERPRISE';
  price: number;
  currency: string;
  billingCycle: 'MONTHLY' | 'YEARLY';
  features: string[];
  isHidden: boolean;
  stripeProductId: string | null;
  stripePriceId: string | null;
  syncStatus: 'PENDING' | 'SYNCED' | 'ERROR';
  syncError: string | null;
  syncedAt: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Subscription (existing, for reference)
interface Subscription {
  id: string;
  organizationId: string;
  planId: string;
  stripeSubId: string | null;
  status: SubscriptionStatus;
  type: 'MAIN_PLAN' | 'USER_LICENSE';
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  trialStart: Date | null;
  trialEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  canceledAt: Date | null;
  endedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  // Relations
  plan?: Plan;
  organization?: Organization;
}

type SubscriptionStatus = 
  | 'ACTIVE' 
  | 'TRIALING' 
  | 'PAST_DUE' 
  | 'CANCELED' 
  | 'INCOMPLETE' 
  | 'PAUSED' 
  | 'PENDING_APPROVAL' 
  | 'UNPAID';

// Organization extensions
interface Organization {
  // ... existing fields
  supportAccessLevel: 'BASIC' | 'PRIORITY' | 'ENTERPRISE';
  supportAccessOverride: boolean;
}

// Audit log
interface BillingAuditLog {
  id: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'CANCEL' | 'SYNC' | 'CHANGE_PLAN';
  entityType: 'PLAN' | 'SUBSCRIPTION' | 'SUPPORT_ACCESS';
  entityId: string;
  organizationId: string | null;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  adminId: string;
  adminEmail: string;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}
```
