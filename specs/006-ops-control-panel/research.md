# Research: Botbat Ops Control Panel

**Feature**: 006-ops-control-panel
**Date**: 2026-02-04

## Executive Summary

This research documents the technical decisions and existing patterns for the Botbat Ops Control Panel. Since this feature ensures completeness of an existing application, the research focuses on documenting current architecture, identifying gaps, and confirming best practices are followed.

## Research Areas

### 1. Existing Architecture Analysis

**Decision**: Leverage existing Next.js 14 App Router architecture

**Rationale**:
- botbat-ops already has a mature codebase with established patterns
- Next.js 14 App Router provides server components, API routes, and file-based routing
- React Query handles client-side caching and data fetching
- Component library already exists with consistent dark theme

**Current Structure**:
```
botbat-ops/src/
├── app/           # 15+ pages already implemented
├── components/    # 20+ reusable UI components
├── lib/           # API client, auth, db utilities
└── types/         # Comprehensive TypeScript definitions
```

**Alternatives Considered**:
- Separate admin API service: Rejected - adds unnecessary latency and complexity for internal admin operations
- GraphQL: Rejected - REST patterns already established, no complex query requirements

---

### 2. Database Access Pattern

**Decision**: Direct PostgreSQL access via pg connection pool

**Rationale**:
- botbat-ops already uses `pg` library with connection pooling
- Admin operations are internal, don't need API abstraction layer
- Queries can be optimized for specific admin views
- Avoids dependency on botbat-apis service availability

**Implementation Pattern**:
```typescript
// Existing pattern in src/lib/db.ts
import { Pool } from 'pg';

export const connectionPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Usage in API routes
const result = await connectionPool.query('SELECT * FROM "Organization" WHERE ...');
```

**Alternatives Considered**:
- Prisma Client: Rejected - botbat-ops uses direct SQL for flexibility
- botbat-apis REST calls: Rejected - adds latency, single point of failure
- ORM abstraction: Rejected - existing direct query pattern works well

---

### 3. Authentication & Authorization

**Decision**: Keycloak OAuth2/OIDC via keycloak-js

**Rationale**:
- Already integrated in botbat-ops
- Provides SSO across platform applications
- Role-based access can be extended when needed
- Token management handled automatically

**Current Implementation**:
```typescript
// src/lib/auth.ts
import Keycloak from 'keycloak-js';

const keycloak = new Keycloak({
  url: process.env.NEXT_PUBLIC_KEYCLOAK_URL,
  realm: process.env.NEXT_PUBLIC_KEYCLOAK_REALM,
  clientId: process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID,
});
```

**Alternatives Considered**:
- NextAuth.js: Rejected - Keycloak already provides enterprise auth
- Custom JWT: Rejected - Keycloak handles all token management

---

### 4. Data Fetching Strategy

**Decision**: TanStack React Query with Axios

**Rationale**:
- Already established pattern in botbat-ops
- Provides caching, automatic refetching, optimistic updates
- Query invalidation for real-time data consistency
- Error handling and loading states built-in

**Implementation Pattern**:
```typescript
// Existing pattern in components
const { data, isLoading, error } = useQuery({
  queryKey: ['organizations', { page, status, search }],
  queryFn: () => getOrganizations({ page, status, search }),
});
```

**Alternatives Considered**:
- SWR: Rejected - React Query already integrated
- Server Components only: Rejected - need client-side interactivity
- tRPC: Rejected - REST API patterns already established

---

### 5. UI Component Library

**Decision**: Custom component library with Tailwind CSS

**Rationale**:
- Consistent dark theme (ops-* color palette)
- Components already built and tested
- shadcn/ui-inspired patterns
- Full control over styling and behavior

**Available Components**:
| Component | Purpose |
|-----------|---------|
| Badge | Status and category indicators |
| Button | Actions with variants (primary, secondary, danger) |
| Card | Content containers |
| Input, Select, Textarea | Form controls |
| Modal | Dialogs |
| Pagination | List navigation |
| Table, TableHeader, TableRow, TableCell | Data display |
| Tabs | Content sections |
| StatsCard | Dashboard metrics |

**Alternatives Considered**:
- Radix UI: Partially used via shadcn patterns
- Material UI: Rejected - doesn't match dark theme aesthetic
- Chakra UI: Rejected - custom components already exist

---

### 6. API Route Patterns

**Decision**: Next.js API routes with typed responses

**Rationale**:
- Co-located with frontend for simplicity
- TypeScript types shared between routes and pages
- Standard REST patterns (GET, POST, PUT, DELETE)
- APIResponse<T> wrapper for consistent structure

**Response Format**:
```typescript
interface APIResponse<T> {
  success: boolean;
  status: number;
  message: string;
  data: T;
}

interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
```

**Alternatives Considered**:
- External API gateway: Rejected - adds infrastructure complexity
- GraphQL: Rejected - REST sufficient for admin operations

---

### 7. State Management

**Decision**: React Query for server state, React useState for UI state

**Rationale**:
- React Query handles all server state (data from API)
- Local UI state (modals, filters) uses useState
- No need for global state management (Redux, Zustand)
- Form state managed by React Hook Form

**Alternatives Considered**:
- Redux: Rejected - overkill for admin dashboard
- Zustand: Rejected - React Query sufficient
- Jotai: Rejected - no atomic state requirements

---

### 8. Performance Optimization

**Decision**: Pagination, query caching, and optimistic updates

**Rationale**:
- Lists paginated to 20-50 items per page
- React Query caches responses for 5 minutes by default
- Optimistic updates for immediate UI feedback
- Database indexes assumed for search columns

**Performance Targets**:
| Metric | Target | Strategy |
|--------|--------|----------|
| Dashboard load | <3s | Parallel API calls, server components |
| Search results | <2s | Database indexes, LIMIT clauses |
| List pagination | <1s | Cursor-based pagination, cached counts |

**Alternatives Considered**:
- Infinite scroll: Rejected - pagination provides better UX for admin
- Real-time updates: Rejected - polling on page focus sufficient

---

## Gap Analysis

Based on exploration of existing botbat-ops codebase, the following modules are already implemented:

| Module | Status | Notes |
|--------|--------|-------|
| Dashboard | Implemented | Stats, alerts, activity log |
| Organizations | Implemented | List, details, search, filter |
| Subscriptions | Implemented | List, details, billing period |
| Registrations | Implemented | List, approval workflow |
| Users | Implemented | List, enable/disable |
| Support Tickets | Implemented | List, messages, notes, history |
| Activity Log | Implemented | Dashboard widget |
| Alerts | Implemented | Dashboard widget |

**Gaps Identified**:
1. Invoice detail view may need enhancement
2. Billing page functionality verification needed
3. Registration document viewing completeness
4. Usage metrics display verification
5. Role management page completeness

---

## Recommendations

1. **Verify existing implementations** against spec requirements
2. **Fix any TypeScript errors** in existing code (some pre-existing issues noted)
3. **Add missing API routes** if any endpoints are incomplete
4. **Ensure consistent error handling** across all pages
5. **Verify pagination** works correctly for all list views
6. **Test search functionality** across all searchable entities

---

## Conclusion

The Botbat Ops Control Panel architecture is sound and follows established patterns. The implementation strategy is to:
1. Audit existing pages against functional requirements
2. Fill any gaps in functionality
3. Fix any TypeScript or runtime errors
4. Ensure all 42 functional requirements are satisfied
5. Verify all 11 success criteria can be met

No major architectural changes are needed. The focus is on completeness and quality assurance.
