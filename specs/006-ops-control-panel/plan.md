# Implementation Plan: Botbat Ops Control Panel

**Branch**: `006-ops-control-panel` | **Date**: 2026-02-04 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/006-ops-control-panel/spec.md`

## Summary

Ensure the Botbat Ops Control Panel is a fully functional administrative dashboard for platform operators to manage the CPaaS ecosystem. The control panel covers all operational aspects including: dashboard metrics and health monitoring, organization management, subscription and billing tracking, sender registration approval workflows, user administration, customer support ticket handling, activity logging, and platform alerts. The implementation leverages the existing Next.js 14 App Router architecture with React Query for data fetching, PostgreSQL for direct database access, and Keycloak for authentication.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode) with Next.js 14.2.0 and React 18.2.0
**Primary Dependencies**: Next.js 14, React 18, TanStack React Query 5.28, TanStack React Table 8.15, Axios 1.6, React Hook Form 7.51, Keycloak.js 24, Zod 3.22, date-fns 3.6, Lucide React icons
**Storage**: PostgreSQL (via pg 8.17.1 connection pool) - shared database with botbat-apis
**Testing**: TypeScript type checking (tsc --noEmit), ESLint, manual E2E testing
**Target Platform**: Web application (modern browsers: Chrome, Firefox, Safari, Edge - latest 2 versions)
**Project Type**: Web application (Next.js App Router with API routes)
**Performance Goals**: Dashboard loads in <3 seconds, search returns in <2 seconds, pagination handles 1000+ records
**Constraints**: Must integrate with existing Keycloak auth, shared PostgreSQL database, dark theme UI consistency
**Scale/Scope**: 50 concurrent operator sessions, 10,000+ organizations, 100,000+ users

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution is a template without specific gates defined. The following implicit gates apply based on project standards:

| Gate | Status | Notes |
|------|--------|-------|
| TypeScript Strict Mode | PASS | tsconfig.json has "strict": true |
| Consistent Architecture | PASS | Following existing Next.js App Router patterns |
| Shared Database Access | PASS | Using existing pg connection pool pattern |
| Authentication | PASS | Keycloak integration already in place |
| UI Consistency | PASS | Using existing component library and dark theme |

## Project Structure

### Documentation (this feature)

```text
specs/006-ops-control-panel/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (API contracts)
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
botbat-ops/
├── src/
│   ├── app/                          # Next.js App Router pages
│   │   ├── page.tsx                 # Dashboard
│   │   ├── layout.tsx               # Root layout
│   │   ├── providers.tsx            # React Query provider
│   │   ├── api/                     # API routes (backend-for-frontend)
│   │   │   └── admin/               # Admin-specific endpoints
│   │   ├── organizations/           # Organization management pages
│   │   ├── subscriptions/           # Subscription & billing pages
│   │   ├── registrations/           # Sender registration pages
│   │   ├── users/                   # User management pages
│   │   ├── customer-tickets/        # Support ticket pages
│   │   └── settings/                # Admin settings
│   ├── components/
│   │   ├── ui/                      # Reusable UI components
│   │   └── layout/                  # Layout components (sidebar, header)
│   ├── lib/
│   │   ├── api.ts                   # API client and functions
│   │   ├── auth.ts                  # Keycloak authentication
│   │   ├── db.ts                    # PostgreSQL connection pool
│   │   └── utils.ts                 # Utility functions
│   └── types/
│       └── index.ts                 # TypeScript type definitions
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.js
```

**Structure Decision**: Using the existing botbat-ops project structure which follows Next.js 14 App Router conventions. All new features extend the existing patterns for pages, API routes, components, and types.

## Complexity Tracking

> No constitution violations identified. The implementation uses existing patterns and infrastructure.

| Aspect | Decision | Rationale |
|--------|----------|-----------|
| Direct DB Access | Use pg connection pool | Existing pattern in botbat-ops; avoids API latency for admin operations |
| No separate backend | BFF pattern via API routes | Admin operations are internal; Next.js API routes sufficient |
| Shared types | Extend existing types/index.ts | Maintain single source of truth for TypeScript definitions |
