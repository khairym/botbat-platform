# Implementation Plan: Console v2 Business Logic Migration

**Branch**: `002-console-v2-business-logic-migration` | **Date**: 2026-01-31 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-console-v2-business-logic-migration/spec.md`

## Summary

Migrate all business logic (35+ API services, 10 MobX stores, custom hooks, utilities, and type definitions) from botbat-console to console-v2 while adapting to the new technology stack: MobX → Zustand, Keycloak → Clerk, and custom caching → TanStack Query. The migration preserves all existing functionality including authentication, authorization (CASL with 7 roles), real-time updates (SSE), and non-functional concerns (error handling, request deduplication, caching).

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict mode)  
**Primary Dependencies**: React 19.2, Zustand 5.0, TanStack Query 5.90, TanStack Router 1.141, Axios 1.13, Keycloak-JS 25.x, @react-keycloak/web, Zod 4.2  
**Storage**: N/A (API-driven, localStorage for cache/preferences)  
**Testing**: Vitest (to be configured, matching botbat-console pattern)  
**Target Platform**: Web browser (modern evergreen browsers)  
**Project Type**: Web application (frontend SPA)  
**Performance Goals**: API response handling <100ms UI update, state sync <100ms across components, token refresh transparent to user  
**Constraints**: Must maintain API compatibility with existing backend, preserve all 7 permission roles with 80+ capabilities  
**Scale/Scope**: 35+ API services, 10 stores, 15+ custom hooks, 40+ type definition files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| Template not configured | PASS | Using default project constitution template |
| No violations identified | PASS | Constitution uses placeholder values - no specific constraints to check |

**Gate Status**: PASS - Constitution is using default template without specific project constraints.

## Project Structure

### Documentation (this feature)

```text
specs/002-console-v2-business-logic-migration/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)

```text
console-v2/src/
├── lib/                        # Core utilities and configuration
│   ├── api/                    # HTTP client, interceptors, cache
│   │   ├── client.ts           # Axios instance with auth/org headers
│   │   ├── interceptors.ts     # Error handling (401/402/403/5xx)
│   │   ├── cache.ts            # TTL-based response caching
│   │   └── deduplication.ts    # Request deduplication
│   ├── auth/                   # Authentication integration
│   │   ├── keycloak.ts         # Keycloak instance configuration
│   │   └── permissions.ts      # CASL ability definitions
│   └── utils/                  # Shared utilities
│       ├── debounce.ts
│       ├── batch.ts
│       └── storage.ts
│
├── services/                   # API client services (migrated)
│   ├── account.service.ts
│   ├── workflows.service.ts
│   ├── campaigns.service.ts
│   ├── cdp.service.ts
│   ├── channels.service.ts
│   ├── conversations.service.ts
│   ├── billing.service.ts
│   ├── analytics.service.ts
│   ├── templates.service.ts
│   ├── integrations.service.ts
│   ├── queue.service.ts
│   ├── files.service.ts
│   ├── dashboard.service.ts
│   └── ... (35+ services total)
│
├── stores/                     # Zustand stores (migrated from MobX)
│   ├── auth.store.ts           # User session, organization context
│   ├── permissions.store.ts    # CASL abilities
│   ├── workflows.store.ts
│   ├── campaigns.store.ts
│   ├── conversations.store.ts
│   ├── channels.store.ts
│   ├── files.store.ts
│   ├── global.store.ts         # UI state (sidebar, language, etc.)
│   └── ... (10 stores total)
│
├── hooks/                      # Custom hooks with business logic
│   ├── use-permission.ts       # Permission checking
│   ├── use-segment-builder.ts  # Segment creation/validation
│   ├── use-file-upload.ts      # File upload with progress
│   ├── use-real-time.ts        # SSE subscription management
│   ├── use-quota-status.ts     # Quota monitoring
│   └── use-organization.ts     # Organization context
│
├── types/                      # TypeScript definitions
│   ├── dto/                    # API request/response types
│   │   ├── account.dto.ts
│   │   ├── workflow.dto.ts
│   │   ├── campaign.dto.ts
│   │   └── ...
│   ├── domain/                 # Domain models
│   │   ├── organization.ts
│   │   ├── user.ts
│   │   ├── workflow.ts
│   │   └── ...
│   └── index.ts                # Public type exports
│
├── constants/                  # Configuration constants
│   ├── capability-roles.ts     # 7 roles with 80+ capabilities
│   ├── profile-properties.ts   # CDP profile configuration
│   └── api-endpoints.ts        # API route constants
│
├── context/                    # React context providers
│   ├── auth-context.tsx        # Authentication state
│   ├── organization-context.tsx # Current org context
│   └── ... (existing contexts)
│
├── features/                   # Feature modules (existing structure)
│   ├── workflows/              # NEW: Workflow feature module
│   ├── campaigns/              # NEW: Campaign feature module
│   ├── cdp/                    # NEW: CDP feature module
│   ├── channels/               # NEW: Channel feature module
│   ├── conversations/          # NEW: Conversations feature module
│   ├── billing/                # NEW: Billing feature module
│   ├── analytics/              # NEW: Analytics feature module
│   └── ... (existing features)
│
└── routes/                     # TanStack Router routes (existing)
```

**Structure Decision**: Follows the existing console-v2 feature-based architecture. New directories added: `services/`, `stores/` (expanding existing), `hooks/` (expanding existing), `types/`, `constants/`, and new feature modules under `features/`.

## Complexity Tracking

No Constitution violations requiring justification - structure follows existing patterns.

## Migration Strategy

### Phase Overview

1. **Foundation Layer** (P1): API client, authentication adapter, permission system
2. **Service Layer** (P1): All 35+ API services migrated
3. **State Layer** (P1): MobX → Zustand store migration
4. **Hook Layer** (P2): Custom hooks with business logic
5. **Integration Layer** (P2-P3): Feature-specific integrations (workflows, campaigns, etc.)

### Technology Adaptations

| Source (botbat-console) | Target (console-v2) | Migration Approach |
|------------------------|---------------------|-------------------|
| Keycloak-JS | Keycloak-JS | Direct migration - same library, same patterns |
| @react-keycloak/web | @react-keycloak/web | Direct migration - same library |
| MobX stores | Zustand stores | Direct conversion - observable → store slice |
| Custom Axios cache | TanStack Query | Use Query for data fetching, custom cache for static data |
| CASL/ability | CASL/ability | Direct migration - same library |
| Custom hooks | Custom hooks | Adapt to use Zustand/Query instead of MobX |
| Moment.js | date-fns | Already using date-fns in console-v2 |

### Critical Patterns to Preserve

1. **Request Deduplication**: Map-based tracking of in-flight requests
2. **Response Caching**: TTL-based with static (30min) and analytics (4min) tiers
3. **Error Handling**: Status-specific handlers (401→logout, 402→billing, 403→upgrade, 5xx→retry)
4. **Token Management**: Auto-refresh 60 seconds before expiry
5. **Organization Context**: X-organization-id header on all requests
6. **Cross-tab Sync**: localStorage events for organization switching
7. **SSE Real-time**: Auto-reconnect with exponential backoff

## Post-Design Constitution Check

*Re-evaluation after Phase 1 design artifacts complete.*

| Principle | Status | Notes |
|-----------|--------|-------|
| Template not configured | PASS | No specific constraints to check |
| Structure consistency | PASS | Follows existing console-v2 feature-based architecture |
| Technology alignment | PASS | Uses technologies already in console-v2 (Zustand, TanStack Query, Clerk) |
| Scope boundaries | PASS | Business logic only, UI components out of scope |

**Post-Design Gate Status**: PASS - All design artifacts align with project structure and constraints.

## Generated Artifacts

| Artifact | Path | Description |
|----------|------|-------------|
| Research | [research.md](./research.md) | Technology adaptation patterns and decisions |
| Data Model | [data-model.md](./data-model.md) | TypeScript interfaces for all entities |
| API Contracts | [contracts/api-services.md](./contracts/api-services.md) | Service API specifications |
| Quickstart | [quickstart.md](./quickstart.md) | Developer getting started guide |

## Next Steps

1. Run `/speckit.tasks` to generate implementation tasks
2. Begin implementation following the phase order in Migration Strategy
3. Reference contracts and data model during development
