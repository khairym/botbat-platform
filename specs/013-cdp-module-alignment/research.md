# Research: CDP Module Frontend Alignment

**Feature Branch**: `013-cdp-module-alignment`
**Date**: 2026-02-07

## R1: Backend API Endpoint Routes (Source of Truth)

### Decision
The backend (botbat-apis) uses `api/v1` global prefix. All CDP endpoints are served under this prefix. The backend does NOT have `/cdp/` prefixed routes — those paths exist only in the frontend service layers as aspirational endpoints that don't map to real controllers.

### Findings

**Actual backend controller routes:**

| Controller | Prefix | Real Base Route |
|------------|--------|-----------------|
| Profiles | `profiles` | `api/v1/profiles` |
| Segments | `segments` | `api/v1/segments` |
| Events | `events` | `api/v1/events` |
| Lists | `lists` | `api/v1/lists` |
| Profile Properties | `Profiles-properties` | `api/v1/Profiles-properties` |
| Sessions | `session` | `api/v1/session` |
| Personas | `Personas` | `api/v1/Personas` |
| Goals | `goals` | `api/v1/goals` |
| Rules | `rules` | `api/v1/rules` |
| Definitions | `definitions` | `api/v1/definitions` |
| Scopes | `scopes` | `api/v1/scopes` |
| CDP Campaigns | `campaign` | `api/v1/campaign` |

**There are NO controllers with `/cdp/` prefix.** The frontend service layers in both botbat-console and console-v2 reference `/cdp/profiles`, `/cdp/segments`, `/cdp/labels`, `/cdp/consent`, etc. — none of these routes exist in the backend.

### Rationale
The backend is the single source of truth for API routes. Frontend service layers must be updated to match actual backend routes.

### Alternatives Considered
- Creating new `/cdp/` prefixed backend routes: Rejected (out of scope — spec says no backend changes).
- Using a proxy/rewrite layer: Rejected (adds complexity, doesn't solve the root mismatch).

---

## R2: Endpoint Mapping — Frontend vs Backend

### Decision
Map every frontend service method to its correct backend endpoint. Where no backend endpoint exists, mark the method as "no backend support."

### Findings

#### botbat-console Service (`cdp.service.ts`) Endpoint Audit

| Service Method | Frontend Path | Backend Route | Status |
|---|---|---|---|
| `searchProfiles()` | `POST /profiles/search` | `POST api/v1/profiles/search` | MATCH (needs base prefix) |
| `getProfiles()` | `GET /cdp/profiles` | NO MATCH | No `/cdp/profiles` route exists |
| `getProfile(id)` | `GET /profiles/{id}` | `GET api/v1/profiles/:profileId` | MATCH |
| `createProfile()` | `POST /cdp/profiles` | `POST api/v1/profiles` | WRONG PREFIX |
| `updateProfile(id)` | `PATCH /cdp/profiles/{id}` | `PUT api/v1/profiles/:profileId` | WRONG PREFIX + METHOD |
| `deleteProfile(id)` | `DELETE /profiles/{id}` | `DELETE api/v1/profiles/:profileId` | MATCH |
| `getProfileStats()` | `GET /cdp/profiles/stats` | NO BACKEND ROUTE | Not implemented |
| `getSegments()` | `GET /segments` | `GET api/v1/segments` | MATCH |
| `getSegment(id)` | `GET /cdp/segments/{id}` | NO MATCH | Should be `GET api/v1/segments/:id` |
| `createSegment()` | `POST /cdp/segments` | NO MATCH | Should be `POST api/v1/segments` |
| `createSegmentWithUnomi()` | `POST /segments` | `POST api/v1/segments` | MATCH |
| `updateSegment(id)` | `PATCH /cdp/segments/{id}` | NO MATCH | Should be `PUT api/v1/segments/:id` |
| `updateSegmentWithUnomi(id)` | `PATCH /segments/{id}` | `PUT api/v1/segments/:id` | METHOD MISMATCH (PATCH vs PUT) |
| `deleteSegment(id)` | `DELETE /cdp/segments/{id}` | `DELETE api/v1/segments/:id` | WRONG PREFIX |
| `toggleSegmentStatus(id)` | `POST /cdp/segments/{id}/toggle` | NO BACKEND ROUTE | Not implemented |
| `recalculateSegment(id)` | `POST /cdp/segments/{id}/recalculate` | NO BACKEND ROUTE | Not implemented |
| `previewSegment()` | `POST /cdp/segments/preview` | NO BACKEND ROUTE | Not implemented |
| `previewSegmentWithUnomi()` | `POST /segments/preview` | NO BACKEND ROUTE | Not implemented specifically |
| `getAttributes()` | `GET /cdp/attributes` | `GET api/v1/Profiles-properties/properties` | WRONG PATH |
| `getLabels()` | `GET /cdp/labels` | NO BACKEND ROUTE | No labels controller |
| `getConsentRecords()` | `GET /cdp/consent` | NO BACKEND ROUTE | No consent controller |

#### console-v2 Service (`cdp.service.ts`) Endpoint Audit

| Service Method | Frontend Path | Backend Route | Status |
|---|---|---|---|
| `getProfiles()` | `GET /api/v1/cdp/profiles` | `GET api/v1/profiles` | WRONG (`/cdp/` doesn't exist) |
| `getProfile(id)` | `GET /api/v1/cdp/profiles/{id}` | `GET api/v1/profiles/:profileId` | WRONG PREFIX |
| `createProfile()` | `POST /api/v1/cdp/profiles` | `POST api/v1/profiles` | WRONG PREFIX |
| `updateProfile(id)` | `PUT /api/v1/cdp/profiles/{id}` | `PUT api/v1/profiles/:profileId` | WRONG PREFIX |
| `searchProfiles()` | `POST /api/v1/cdp/profiles/search` | `POST api/v1/profiles/search` | WRONG PREFIX |
| `getSegments()` | `GET /api/v1/cdp/segments` | `GET api/v1/segments` | WRONG PREFIX |
| `getSegment(id)` | `GET /api/v1/cdp/segments/{id}` | `GET api/v1/segments/:id` (via query) | WRONG PREFIX |
| `createSegment()` | `POST /api/v1/cdp/segments` | `POST api/v1/segments` | WRONG PREFIX |
| `updateSegment(id)` | `PUT /api/v1/cdp/segments/{id}` | `PUT api/v1/segments/:id` | WRONG PREFIX |
| `deleteSegment(id)` | `DELETE /api/v1/cdp/segments/{id}` | `DELETE api/v1/segments/:id` | WRONG PREFIX |
| `previewSegment(id)` | `POST /api/v1/cdp/segments/{id}/preview` | NO BACKEND ROUTE | Not implemented |
| `recalculateSegment(id)` | `POST /api/v1/cdp/segments/{id}/recalculate` | NO BACKEND ROUTE | Not implemented |
| `getLabels()` | `GET /api/v1/cdp/labels` | NO BACKEND ROUTE | No labels controller |
| `getConsentRecords()` | `GET /api/v1/cdp/consent` | NO BACKEND ROUTE | No consent controller |

### Key Discovery: Missing Backend Endpoints

The following features referenced by both frontends have **NO corresponding backend controllers**:

1. **Labels** — No labels controller in backend. Frontend has full CRUD service methods that will all 404.
2. **Consent** — No consent controller in backend. Frontend consent pages will all 404.
3. **Profile Stats** — No stats endpoint.
4. **Segment Toggle/Recalculate/Preview** — No dedicated endpoints (Unomi-based approach uses query/search).
5. **Profile Events** (per-profile) — No `GET /profiles/:id/events` endpoint; events are searched globally via `POST api/v1/events/search`.
6. **Profile Import/Export** — Export exists (`POST/GET api/v1/profiles/export`) but import does not.

### Implications
- Labels and consent pages cannot be connected to live data without backend changes (which are out of scope).
- These pages should show appropriate "not yet available" states rather than broken API calls.
- Segment operations must use the Unomi-style endpoints that exist.
- Profile events must use the global events search endpoint with a profileId filter.

---

## R3: Profile Data Model Alignment

### Decision
botbat-console uses Apache Unomi profile format; console-v2 uses a normalized format. The backend returns Unomi format. Both frontends need a normalization layer.

### Findings

**Backend Profile Structure (Unomi format):**
```
{
  itemId: string,
  itemType: "profile",
  version: number,
  properties: { firstName, lastName, email, phone, ... },
  systemProperties: { lastUpdated, ... },
  segments: string[],
  scores: Record<string, number>,
  consents: Record<string, ConsentValue>
}
```

**botbat-console Profile Interface (hybrid):**
- Has both Unomi fields (`itemId`, `properties`, `systemProperties`) AND flat fields (`id`, `firstName`, `email`)
- Normalization happens in the profile detail page: `id = apiProfile.itemId`
- Properties are extracted: `firstName = apiProfile.properties?.firstName`

**console-v2 Profile Interface (normalized):**
```
{
  id: string,
  organizationId: string,
  identifiers: ProfileIdentifier[],
  attributes: Record<string, unknown>,
  segments: string[],
  events: ProfileEvent[],
  createdAt: Date,
  updatedAt: Date
}
```

### Decision
- botbat-console: Keep existing normalization in profile detail page; ensure it handles all API fields.
- console-v2: Add a response transformer that maps Unomi format to the normalized domain type.

---

## R4: Segment Builder Integration Pattern

### Decision
Use the Apache Unomi condition format for segment CRUD operations. The existing `transformRQBToUnomi()` and `transformUnomiToRQB()` utilities bridge react-querybuilder and the API.

### Findings
- SegmentBuilder in botbat-console uses `react-querybuilder` for UI.
- Conditions are transformed to Unomi format via `transformRQBToUnomi()` before API calls.
- API format for creating segments: `{ metadata: { id, name, description, tags, enabled }, itemType: 'segment', condition: UnomiCondition }`.
- Preview uses: `POST /segments/preview` with `{ condition, limit }` — but this endpoint doesn't exist in the backend.
- For segment listing: `GET api/v1/segments` with `offset` and `size` params works.
- For segment members: `GET api/v1/segments/:id/profiles` exists.

### Alternatives Considered
- Building a custom condition format: Rejected (Unomi format is already in use and matches backend expectations).

---

## R5: console-v2 Hook-to-Service Method Signature Mismatches

### Decision
Fix 3 critical signature mismatches and implement 11 missing service methods.

### Findings

**Signature Mismatches:**

1. `getSegments()` — Service takes no params, hook passes `{ search, page, limit }`.
   - Fix: Add optional params to service method. Map to backend `offset` and `size` query params.

2. `previewSegment()` — Service expects `(id, request)`, hook passes `(definition)`.
   - Fix: Since backend has no preview endpoint, this needs to be reconsidered. Could use segment query or remove.

3. `searchProfiles()` — Service expects `{ conditions: SegmentCondition[] }`, hook passes `{ query, page, limit, ...filters }`.
   - Fix: Update service method to accept search params that map to backend `SearchProfilesDto` (`offset`, `limit`, `condition`, `sortby`).

**Missing Methods (11):**
`deleteProfile`, `mergeProfiles`, `addProfileTags`, `removeProfileTags`, `importProfiles`, `exportProfiles`, `getProfileEvents`, `refreshSegment`, `duplicateSegment`, `getSegmentMembers`, `refreshSegmentCount`

Of these, backend supports:
- `deleteProfile` — `DELETE api/v1/profiles/:profileId` exists
- `exportProfiles` — `POST api/v1/profiles/export` exists
- `getSegmentMembers` — `GET api/v1/segments/:id/profiles` exists
- `getProfileEvents` — Can use `POST api/v1/events/search` with profileId filter

Backend does NOT support:
- `mergeProfiles` — No merge endpoint
- `addProfileTags` / `removeProfileTags` — Could use `PUT api/v1/profiles/:profileId` to update properties
- `importProfiles` — No import endpoint
- `refreshSegment` / `refreshSegmentCount` — No dedicated endpoint
- `duplicateSegment` — No duplicate endpoint (implement as create with copied data)

---

## R6: Technology Stack Confirmation

### Decision
No new technologies needed. All work uses existing stack.

### Findings

**botbat-console:**
- TypeScript 5.3.3 (strict mode) + React 18.2.0
- Axios via custom `api` client from `/core/axios.ts`
- Keycloak for auth
- react-querybuilder for segment builder
- react-i18next for i18n
- No state management library (local state + service calls)

**console-v2:**
- TypeScript 5.9.3 (strict mode) + React 19.2
- TanStack Query 5.90 for data fetching
- TanStack Router 1.141 for routing
- Zustand 5.0 for state management
- Axios via `/lib/api/client.ts`
- Clerk for auth
- Zod 4.2 for validation

**botbat-apis:**
- NestJS 10.3 + TypeScript 5.3.3
- Prisma 5.22.0 for ORM
- JWT Bearer auth
- X-Organization-ID header for multi-tenancy
