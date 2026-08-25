# Implementation Plan: Ops Billing & Subscription Management

**Branch**: `007-ops-billing-subscriptions` | **Date**: 2026-02-05 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/007-ops-billing-subscriptions/spec.md`

## Summary

Enable botbat-ops administrators to manage billing plans and subscriptions for organizations with full Stripe integration. Plans are synchronized bidirectionally with Stripe, supporting hidden/custom plans and free trials. The organization details page displays complete billing lifecycle information including current plan, subscription status, support access level, and audit history. Administrators can create, modify, and cancel subscriptions directly from the admin panel.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode)  
**Primary Dependencies**: Next.js 14.2.0 (App Router), React 18.2.0, TanStack Query 5.28, TanStack Table 8.15, Axios 1.6, React Hook Form 7.51, Zod 3.22, pg 8.17.1  
**Storage**: PostgreSQL (shared database with botbat-apis via pg connection pool)  
**Testing**: No test framework currently configured (recommended: Jest or Vitest)  
**Target Platform**: Web admin panel (Node.js server, modern browsers)  
**Project Type**: Web application (Next.js full-stack)  
**Performance Goals**: Page load < 2s, Stripe sync < 5s, API responses < 500ms  
**Constraints**: Must integrate with existing Stripe account, Keycloak authentication, shared PostgreSQL database  
**Scale/Scope**: ~1000 organizations, ~50 plans, admin users < 20 concurrent

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| Database Integration | ✅ PASS | Uses existing PostgreSQL with pg pool, extends existing schema |
| API Patterns | ✅ PASS | Follows existing Next.js API route conventions in `/src/app/api/` |
| Authentication | ✅ PASS | Uses existing Keycloak integration |
| Type Safety | ✅ PASS | TypeScript strict mode, Zod validation |
| External Integration | ✅ PASS | Stripe integration via official SDK |

**No constitution violations identified.**

## Project Structure

### Documentation (this feature)

```text
specs/007-ops-billing-subscriptions/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (API contracts)
│   └── billing-api.yaml # OpenAPI specification
└── tasks.md             # Phase 2 output (NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
botbat-ops/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── admin/
│   │   │       ├── plans/                    # NEW: Plan management APIs
│   │   │       │   ├── route.ts              # GET (list), POST (create)
│   │   │       │   ├── [id]/
│   │   │       │   │   ├── route.ts          # GET, PATCH, DELETE
│   │   │       │   │   └── sync/route.ts     # POST (sync with Stripe)
│   │   │       │   └── sync/route.ts         # POST (bulk sync)
│   │   │       ├── subscriptions/            # NEW: Subscription management APIs
│   │   │       │   ├── route.ts              # GET (list all)
│   │   │       │   └── [id]/
│   │   │       │       ├── route.ts          # GET, PATCH
│   │   │       │       ├── cancel/route.ts   # POST
│   │   │       │       └── change-plan/route.ts # POST
│   │   │       └── organizations/
│   │   │           └── [id]/
│   │   │               ├── billing/route.ts  # EXTEND: Full billing view
│   │   │               ├── subscription/route.ts # NEW: Create subscription
│   │   │               └── support-access/route.ts # NEW: Manage support level
│   │   ├── plans/                            # NEW: Plans management page
│   │   │   ├── page.tsx                      # Plans list
│   │   │   ├── new/page.tsx                  # Create plan
│   │   │   └── [id]/
│   │   │       └── page.tsx                  # Edit plan
│   │   └── organizations/
│   │       └── [id]/
│   │           └── page.tsx                  # EXTEND: Add billing section
│   ├── components/
│   │   └── billing/                          # NEW: Billing components
│   │       ├── PlanCard.tsx
│   │       ├── PlanForm.tsx
│   │       ├── SubscriptionCard.tsx
│   │       ├── SubscriptionForm.tsx
│   │       ├── BillingStatusBadge.tsx
│   │       ├── SupportAccessForm.tsx
│   │       └── BillingAuditLog.tsx
│   ├── lib/
│   │   └── stripe.ts                         # NEW: Stripe client & helpers
│   ├── services/
│   │   └── billing.service.ts                # NEW: Billing business logic
│   └── types/
│       └── index.ts                          # EXTEND: Add billing types
└── tests/                                    # RECOMMENDED: Add test coverage
    └── api/
        └── admin/
            ├── plans.test.ts
            └── subscriptions.test.ts
```

**Structure Decision**: Extends existing botbat-ops structure with new API routes under `/api/admin/` for consistency with existing patterns. New UI components in `/components/billing/` follow existing component organization. Stripe integration isolated in `/lib/stripe.ts`.

## Complexity Tracking

> No constitution violations - table not required.
