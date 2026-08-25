# Research: Ops Billing & Subscription Management

**Feature**: 007-ops-billing-subscriptions  
**Date**: 2026-02-05

## Research Tasks Completed

### 1. Stripe Integration Patterns for Subscription Management

**Decision**: Use Stripe Node.js SDK with Products/Prices API (2024+ recommended approach)

**Rationale**:
- Products represent plans, Prices represent billing configurations (monthly/yearly)
- Subscriptions link customers to prices with automatic billing
- Built-in support for trials via `trial_period_days` parameter
- Webhook events provide real-time status updates
- Idempotency keys ensure safe retry behavior

**Alternatives Considered**:
- Stripe Checkout Sessions: Requires redirect flow, not suitable for admin-initiated subscriptions
- Stripe Payment Links: Customer-facing, not programmatic control needed for admin panel
- Custom payment flow: Unnecessary complexity, Stripe handles PCI compliance

**Key Implementation Details**:
```typescript
// Create subscription with trial
const subscription = await stripe.subscriptions.create({
  customer: stripeCustomerId,
  items: [{ price: stripePriceId }],
  trial_period_days: trialDays, // 0-730 days allowed
  metadata: { organizationId, createdBy: adminId }
});

// Cancel at period end
await stripe.subscriptions.update(subscriptionId, {
  cancel_at_period_end: true
});

// Change plan (proration handled automatically)
await stripe.subscriptions.update(subscriptionId, {
  items: [{ id: itemId, price: newPriceId }],
  proration_behavior: 'create_prorations'
});
```

### 2. Webhook Event Handling Strategy

**Decision**: Handle critical subscription events via Stripe webhooks with database sync

**Rationale**:
- Real-time updates without polling
- Stripe guarantees delivery with retries
- Event ordering handled via `created` timestamp
- Idempotent processing using event ID

**Events to Handle**:
| Event | Action |
|-------|--------|
| `customer.subscription.created` | Create/update subscription record |
| `customer.subscription.updated` | Update status, dates, plan |
| `customer.subscription.deleted` | Mark subscription as canceled |
| `customer.subscription.trial_will_end` | Optional: send notification |
| `invoice.payment_failed` | Update status to `past_due` |
| `invoice.paid` | Update status, record payment |

**Alternatives Considered**:
- Polling Stripe API: Increased latency, API rate limits
- Relying solely on API responses: Misses external changes (e.g., Stripe dashboard edits)

### 3. Hidden Plans Implementation

**Decision**: Use `isHidden` boolean flag in Plan table, filter in public APIs only

**Rationale**:
- Simple implementation with clear semantics
- Hidden plans function identically to public plans
- Admin APIs return all plans regardless of visibility
- No Stripe metadata dependency for visibility logic

**Alternatives Considered**:
- Stripe metadata `hidden: true`: Splits logic between systems
- Separate "CustomPlan" table: Unnecessary duplication
- Plan assignment table only: Requires explicit assignment for every use

### 4. Database Schema Extensions

**Decision**: Extend existing schema with new fields, no breaking changes

**Rationale**:
- Existing `Plan`, `Subscription`, `Organization` tables cover base structure
- Add `isHidden` to Plan
- Add `supportAccessLevel` to Organization
- Add `BillingAuditLog` table for audit trail

**Existing Tables to Extend**:
- `Plan`: Add `isHidden BOOLEAN DEFAULT false`
- `Organization`: Add `supportAccessLevel ENUM('BASIC', 'PRIORITY', 'ENTERPRISE') DEFAULT 'BASIC'`

**New Table**:
- `BillingAuditLog`: action, entityType, entityId, oldValue, newValue, adminId, createdAt

### 5. Trial Period Configuration

**Decision**: Accept trial duration in days (1-730), validate against Stripe limits

**Rationale**:
- Stripe allows trials from 1-730 days
- Days is most intuitive unit for administrators
- Validation prevents API errors
- Trial start/end dates calculated by Stripe

**Implementation**:
```typescript
const MAX_TRIAL_DAYS = 730;
const schema = z.object({
  trialDays: z.number().min(0).max(MAX_TRIAL_DAYS).optional()
});
```

### 6. Plan-Stripe Sync Strategy

**Decision**: Bidirectional sync with local database as primary for metadata

**Rationale**:
- Create in DB first, then sync to Stripe (ensure we have record even if Stripe fails)
- Store Stripe IDs (productId, priceId) in local Plan record
- Stripe is source of truth for pricing/billing details
- Local DB is source of truth for visibility, features list, custom metadata

**Sync Flow**:
1. Admin creates plan in UI → Save to DB (status: `pending_sync`)
2. Background job creates Stripe Product + Price
3. Store Stripe IDs in DB (status: `synced`)
4. On edit: Update local DB, then sync to Stripe
5. Manual "Sync" button fetches Stripe data and reconciles

### 7. Support Access Level Management

**Decision**: Independent of subscription, stored on Organization

**Rationale**:
- Support level can be upgraded as customer success gesture
- Decoupled from billing allows flexibility
- Default inherited from plan, can be overridden
- Changes logged in audit trail

**Levels**:
- `BASIC`: Standard support (email, 48h response)
- `PRIORITY`: Priority queue (email + chat, 24h response)
- `ENTERPRISE`: Dedicated support (all channels, 4h response, named CSM)

### 8. Error Handling for Stripe Operations

**Decision**: Implement retry with exponential backoff, surface clear error messages

**Rationale**:
- Stripe API can have transient failures
- Admins need clear feedback on what failed
- Operations should be idempotent for safe retries

**Error Categories**:
| Error Type | Handling |
|------------|----------|
| Network timeout | Retry up to 3 times with backoff |
| Invalid request (4xx) | Surface error message to admin |
| Stripe error (5xx) | Retry, then mark as `pending_sync` |
| Rate limit (429) | Respect Retry-After header |

### 9. Audit Logging Requirements

**Decision**: Log all billing changes with before/after values

**Rationale**:
- Compliance and accountability
- Debugging subscription issues
- Customer support reference

**Logged Actions**:
- Plan created/updated/archived
- Subscription created/canceled/changed
- Support access level changed
- Manual sync triggered

**Log Entry Structure**:
```typescript
interface BillingAuditLog {
  id: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'SYNC' | 'CANCEL';
  entityType: 'PLAN' | 'SUBSCRIPTION' | 'SUPPORT_ACCESS';
  entityId: string;
  organizationId?: string;
  oldValue: object | null;
  newValue: object | null;
  adminId: string;
  adminEmail: string;
  createdAt: Date;
}
```

## Dependencies Identified

| Dependency | Version | Purpose |
|------------|---------|---------|
| stripe | ^14.x | Stripe Node.js SDK |
| @types/stripe-v3 | N/A | Not needed, SDK includes types |

## Unknowns Resolved

All technical unknowns have been resolved through research. No NEEDS CLARIFICATION markers remain.

## Next Steps

- Phase 1: Generate data-model.md with entity definitions
- Phase 1: Generate API contracts in OpenAPI format
- Phase 1: Generate quickstart.md for development setup
