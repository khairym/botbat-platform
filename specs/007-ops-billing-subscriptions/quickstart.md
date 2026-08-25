# Quickstart Guide: Ops Billing & Subscriptions

This guide provides step-by-step instructions for implementing the billing and subscriptions feature in botbat-ops.

## Prerequisites

- Node.js 18+ installed
- PostgreSQL database access
- Stripe account with API keys
- Keycloak configured for authentication

## Environment Setup

### 1. Configure Environment Variables

Add these to your `.env.local`:

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Database (should already exist)
DATABASE_URL=postgresql://user:password@localhost:5432/botbat

# Existing Keycloak config should already be present
```

### 2. Run Database Migrations

Execute the migration script to add billing tables:

```bash
# From botbat-ops directory
npm run db:migrate

# Or manually via psql
psql $DATABASE_URL -f migrations/007_billing_subscriptions.sql
```

### 3. Install Stripe SDK

```bash
npm install stripe@^14.0.0
```

## Implementation Steps

### Step 1: Database Schema

Create the migration file at `migrations/007_billing_subscriptions.sql`:

```sql
-- See data-model.md for full schema
ALTER TABLE plan ADD COLUMN is_hidden BOOLEAN DEFAULT false;
ALTER TABLE plan ADD COLUMN sync_status VARCHAR(20) DEFAULT 'pending';
-- ... (rest from data-model.md)
```

### Step 2: Stripe Client Setup

Create `src/lib/stripe.ts`:

```typescript
import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is required');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-12-18.acacia',
  typescript: true,
});
```

### Step 3: Type Definitions

Create `src/types/billing.ts`:

```typescript
// Core types from data-model.md
export type BillingInterval = 'monthly' | 'yearly';
export type PlanStatus = 'active' | 'archived';
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid';
export type SupportAccessLevel = 'basic' | 'priority' | 'enterprise';
export type SyncStatus = 'synced' | 'pending' | 'error';

export interface Plan {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  billingInterval: BillingInterval;
  features: Record<string, unknown>;
  status: PlanStatus;
  isHidden: boolean;
  trialDays: number;
  displayOrder: number;
  stripeProductId?: string;
  stripePriceId?: string;
  syncStatus: SyncStatus;
  lastSyncedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Subscription {
  id: string;
  organizationId: string;
  planId: string;
  status: SubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  trialStart?: Date;
  trialEnd?: Date;
  canceledAt?: Date;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Step 4: API Routes Structure

Create the following API route files:

```
src/app/api/
├── plans/
│   ├── route.ts              # GET (list), POST (create)
│   └── [planId]/
│       ├── route.ts          # GET, PATCH, DELETE
│       └── visibility/
│           └── route.ts      # PATCH
├── subscriptions/
│   ├── route.ts              # GET (list), POST (create)
│   └── [subscriptionId]/
│       ├── route.ts          # GET
│       ├── cancel/
│       │   └── route.ts      # POST
│       ├── change-plan/
│       │   └── route.ts      # POST
│       └── extend-trial/
│           └── route.ts      # POST
├── organizations/
│   └── [organizationId]/
│       ├── billing/
│       │   └── route.ts      # GET
│       └── support-access/
│           └── route.ts      # PATCH
├── billing/
│   └── audit-logs/
│       └── route.ts          # GET
├── sync/
│   └── stripe/
│       ├── plans/
│       │   └── route.ts      # POST
│       └── subscriptions/
│           └── route.ts      # POST
└── webhooks/
    └── stripe/
        └── route.ts          # POST
```

### Step 5: Example API Implementation

#### List Plans (`src/app/api/plans/route.ts`):

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { withAuth } from '@/lib/auth';

export async function GET(request: NextRequest) {
  return withAuth(request, async (user) => {
    const { searchParams } = new URL(request.url);
    const includeHidden = searchParams.get('include_hidden') === 'true';
    const billingInterval = searchParams.get('billing_interval');
    
    const pool = getDbPool();
    
    let query = `
      SELECT * FROM plan 
      WHERE status = 'active'
    `;
    const params: unknown[] = [];
    
    if (!includeHidden) {
      query += ` AND is_hidden = false`;
    }
    
    if (billingInterval) {
      params.push(billingInterval);
      query += ` AND billing_interval = $${params.length}`;
    }
    
    query += ` ORDER BY display_order ASC, created_at DESC`;
    
    const result = await pool.query(query, params);
    
    return NextResponse.json({
      data: result.rows,
      meta: { total: result.rowCount }
    });
  });
}
```

#### Create Subscription (`src/app/api/subscriptions/route.ts`):

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { getDbPool } from '@/lib/db';
import { withAuth } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

export async function POST(request: NextRequest) {
  return withAuth(request, async (user) => {
    const body = await request.json();
    const { organization_id, plan_id, trial_days, payment_method_id } = body;
    
    const pool = getDbPool();
    
    // Get plan details
    const planResult = await pool.query(
      'SELECT * FROM plan WHERE id = $1 AND status = $2',
      [plan_id, 'active']
    );
    
    if (planResult.rowCount === 0) {
      return NextResponse.json(
        { code: 'PLAN_NOT_FOUND', message: 'Plan not found' },
        { status: 404 }
      );
    }
    
    const plan = planResult.rows[0];
    
    // Check for existing active subscription
    const existingResult = await pool.query(
      `SELECT id FROM subscription 
       WHERE organization_id = $1 AND status IN ('active', 'trialing')`,
      [organization_id]
    );
    
    if (existingResult.rowCount > 0) {
      return NextResponse.json(
        { code: 'SUBSCRIPTION_EXISTS', message: 'Organization already has an active subscription' },
        { status: 409 }
      );
    }
    
    // Get or create Stripe customer
    const orgResult = await pool.query(
      'SELECT * FROM organization WHERE id = $1',
      [organization_id]
    );
    const org = orgResult.rows[0];
    
    let stripeCustomerId = org.stripe_customer_id;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        metadata: { organization_id }
      });
      stripeCustomerId = customer.id;
      await pool.query(
        'UPDATE organization SET stripe_customer_id = $1 WHERE id = $2',
        [stripeCustomerId, organization_id]
      );
    }
    
    // Create Stripe subscription
    const effectiveTrialDays = trial_days ?? plan.trial_days;
    const stripeSubscription = await stripe.subscriptions.create({
      customer: stripeCustomerId,
      items: [{ price: plan.stripe_price_id }],
      trial_period_days: effectiveTrialDays > 0 ? effectiveTrialDays : undefined,
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      metadata: { organization_id, plan_id }
    });
    
    // Create local subscription
    const subscriptionResult = await pool.query(
      `INSERT INTO subscription (
        organization_id, plan_id, status, 
        current_period_start, current_period_end,
        trial_start, trial_end,
        stripe_subscription_id, stripe_customer_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        organization_id,
        plan_id,
        stripeSubscription.status,
        new Date(stripeSubscription.current_period_start * 1000),
        new Date(stripeSubscription.current_period_end * 1000),
        stripeSubscription.trial_start ? new Date(stripeSubscription.trial_start * 1000) : null,
        stripeSubscription.trial_end ? new Date(stripeSubscription.trial_end * 1000) : null,
        stripeSubscription.id,
        stripeCustomerId
      ]
    );
    
    // Audit log
    await createAuditLog(pool, {
      action: 'subscription.created',
      entityType: 'subscription',
      entityId: subscriptionResult.rows[0].id,
      organizationId: organization_id,
      performedBy: user.id,
      changes: { after: subscriptionResult.rows[0] }
    });
    
    return NextResponse.json(subscriptionResult.rows[0], { status: 201 });
  });
}
```

### Step 6: Stripe Webhook Handler

Create `src/app/api/webhooks/stripe/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { getDbPool } from '@/lib/db';
import Stripe from 'stripe';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature');
  
  if (!signature) {
    return NextResponse.json(
      { code: 'MISSING_SIGNATURE', message: 'Missing Stripe signature' },
      { status: 400 }
    );
  }
  
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    return NextResponse.json(
      { code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature' },
      { status: 400 }
    );
  }
  
  const pool = getDbPool();
  
  switch (event.type) {
    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription;
      await pool.query(
        `UPDATE subscription SET
          status = $1,
          current_period_start = $2,
          current_period_end = $3,
          canceled_at = $4,
          cancel_at_period_end = $5,
          updated_at = NOW()
        WHERE stripe_subscription_id = $6`,
        [
          subscription.status,
          new Date(subscription.current_period_start * 1000),
          new Date(subscription.current_period_end * 1000),
          subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : null,
          subscription.cancel_at_period_end,
          subscription.id
        ]
      );
      break;
    }
    
    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      await pool.query(
        `UPDATE subscription SET
          status = 'canceled',
          canceled_at = NOW(),
          updated_at = NOW()
        WHERE stripe_subscription_id = $1`,
        [subscription.id]
      );
      break;
    }
    
    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      if (invoice.subscription) {
        await pool.query(
          `UPDATE subscription SET
            status = 'past_due',
            updated_at = NOW()
          WHERE stripe_subscription_id = $1`,
          [invoice.subscription]
        );
      }
      break;
    }
    
    // Handle other events...
  }
  
  return NextResponse.json({ received: true });
}
```

### Step 7: Frontend Components

#### Plans List Page (`src/app/(dashboard)/billing/plans/page.tsx`):

```typescript
'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { plansApi } from '@/api/billing';

export default function PlansPage() {
  const queryClient = useQueryClient();
  
  const { data: plans, isLoading } = useQuery({
    queryKey: ['plans'],
    queryFn: () => plansApi.list({ include_hidden: true })
  });
  
  const toggleVisibility = useMutation({
    mutationFn: ({ id, isHidden }: { id: string; isHidden: boolean }) =>
      plansApi.updateVisibility(id, isHidden),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['plans'] })
  });
  
  const columns = [
    { accessorKey: 'name', header: 'Plan Name' },
    { 
      accessorKey: 'price', 
      header: 'Price',
      cell: ({ row }) => `$${row.original.price}/${row.original.billing_interval}`
    },
    {
      accessorKey: 'is_hidden',
      header: 'Visibility',
      cell: ({ row }) => (
        <Badge variant={row.original.is_hidden ? 'secondary' : 'default'}>
          {row.original.is_hidden ? 'Hidden' : 'Public'}
        </Badge>
      )
    },
    {
      accessorKey: 'sync_status',
      header: 'Sync',
      cell: ({ row }) => (
        <Badge variant={row.original.sync_status === 'synced' ? 'success' : 'warning'}>
          {row.original.sync_status}
        </Badge>
      )
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleVisibility.mutate({
            id: row.original.id,
            isHidden: !row.original.is_hidden
          })}
        >
          {row.original.is_hidden ? 'Show' : 'Hide'}
        </Button>
      )
    }
  ];
  
  if (isLoading) return <div>Loading...</div>;
  
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Subscription Plans</h1>
        <Button>Create Plan</Button>
      </div>
      <DataTable columns={columns} data={plans?.data ?? []} />
    </div>
  );
}
```

## Testing

### Manual Testing with Stripe CLI

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login to Stripe
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Trigger test events
stripe trigger customer.subscription.created
stripe trigger invoice.payment_failed
```

### Test Cases

1. **Create Plan**: POST to `/api/plans` with valid data
2. **Create Subscription with Trial**: POST to `/api/subscriptions` with `trial_days: 14`
3. **Cancel Subscription**: POST to `/api/subscriptions/{id}/cancel`
4. **Webhook Processing**: Verify subscription status updates on webhook events

## Common Issues

### Stripe Sync Failures

If plans show `sync_status: 'error'`:

```bash
# Manually trigger sync
curl -X POST http://localhost:3000/api/sync/stripe/plans \
  -H "Authorization: Bearer $TOKEN"
```

### Webhook Signature Verification Fails

Ensure `STRIPE_WEBHOOK_SECRET` matches the secret from `stripe listen` output or your Stripe Dashboard webhook configuration.

### Trial Not Starting

Check that:
1. Plan has `trial_days > 0` or request includes `trial_days`
2. Stripe Price is configured correctly
3. Customer doesn't already have a subscription

## Next Steps

1. Implement UI for subscription management in customer portal
2. Add usage-based billing support
3. Implement invoice PDF generation
4. Add billing email notifications
