# Implementation Plan: CDP Module Frontend Alignment

**Branch**: `013-cdp-module-alignment` | **Date**: 2026-02-07 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/013-cdp-module-alignment/spec.md`

## Summary

Fix the CDP (Customer Data Platform) module across both frontend applications (botbat-console and console-v2) so that all pages function correctly against the existing backend API. The primary issues discovered through research are:

1. **Endpoint path mismatches**: Both frontends reference `/cdp/` prefixed endpoints (e.g., `/cdp/profiles`, `/cdp/segments`) that don't exist in the backend. The actual routes are `api/v1/profiles`, `api/v1/segments`, etc.
2. **Mock data in production pages**: Events, Labels, Consent, and Profile Detail pages in botbat-console use hardcoded arrays and setTimeout patterns instead of real API calls.
3. **Missing service methods in console-v2**: 11 hooks reference service methods that don't exist, and 3 have signature mismatches.
4. **Missing backend controllers**: Labels and Consent have no backend controllers — these pages need graceful "coming soon" handling rather than 404-producing API calls.
5. **Profile data model mismatch**: Backend returns Unomi format; console-v2 expects a different shape.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode) for botbat-console + botbat-apis; TypeScript 5.9.3 (strict mode) for console-v2
**Primary Dependencies**: React 18.2.0 (botbat-console), React 19.2 (console-v2), Axios, TanStack Query 5.90, react-querybuilder, react-i18next, NestJS 10.3
**Storage**: N/A (API-driven; backend uses PostgreSQL via Prisma + Apache Unomi)
**Testing**: TypeScript compilation (`tsc --noEmit`), manual API verification, network inspection
**Target Platform**: Web browsers (desktop)
**Project Type**: Multi-project monorepo (2 frontends + 1 API backend)
**Performance Goals**: API responses render within 2 seconds under normal network conditions (SC-007)
**Constraints**: No backend API changes allowed (spec Out of Scope); both frontends must coexist
**Scale/Scope**: ~15 files modified in botbat-console, ~10 files modified in console-v2, 0 files in backend

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution is template/unpopulated — no gates to enforce. Proceeding with standard engineering practices:
- No new dependencies introduced
- No new projects or directories created
- Changes confined to existing service layers, pages, and hooks
- All changes are reversible (no database migrations, no API changes)

**Pre-design check**: PASS
**Post-design check**: PASS — Design adds no new abstractions, patterns, or dependencies. All changes are corrections to existing code.

## Project Structure

### Documentation (this feature)

```text
specs/013-cdp-module-alignment/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0: Endpoint audit, data model analysis
├── data-model.md        # Phase 1: Entity definitions and transformations
├── quickstart.md        # Phase 1: Developer onboarding guide
├── contracts/           # Phase 1: API endpoint contracts
│   └── cdp-api-endpoints.md
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (from /speckit.tasks)
```

### Source Code (repository root)

```text
botbat-console/
├── src/
│   ├── services/
│   │   └── cdp.service.ts            # Fix endpoint paths
│   ├── pages/
│   │   ├── cdp/
│   │   │   ├── events/index.tsx       # Replace mock data
│   │   │   ├── labels/index.tsx       # Graceful "coming soon"
│   │   │   ├── opt-in-out/index.tsx   # Graceful "coming soon"
│   │   │   ├── people/index.tsx       # Verify API integration
│   │   │   └── profile/[id].tsx       # Fix mock tabs, normalization
│   │   └── customers/                 # Wrapper pages (thin)
│   ├── components/
│   │   └── cdp/SegmentBuilder/        # Verify Unomi integration
│   ├── hooks/
│   │   └── useSegmentBuilder.ts       # Verify API calls
│   └── core/
│       └── axios.ts                   # API client (no changes needed)

console-v2/
├── src/
│   ├── services/
│   │   └── cdp.service.ts            # Fix paths, add 11 missing methods
│   ├── constants/
│   │   └── api-endpoints.ts          # Remove /cdp/ prefix
│   ├── hooks/
│   │   └── api/
│   │       └── use-cdp.ts            # Fix calls to updated service
│   ├── features/
│   │   └── cdp/
│   │       └── hooks/
│   │           ├── use-segments.ts    # Fix signature mismatches
│   │           └── use-profile-search.ts  # Fix signature mismatches
│   ├── types/
│   │   ├── domain/
│   │   │   ├── profile.ts            # May need Unomi adapter
│   │   │   └── segment.ts            # Verify alignment
│   │   └── dto/
│   │       └── cdp.dto.ts            # Align with backend DTOs
│   └── routes/
│       └── _authenticated/
│           ├── profiles/index.tsx     # Wire to real hooks
│           └── segments/index.tsx     # Wire to real hooks
```

**Structure Decision**: Multi-project monorepo with separate frontend applications (botbat-console and console-v2) sharing a common backend (botbat-apis). No structural changes — all modifications are within existing files.

## Implementation Phases

### Phase A: Service Layer Endpoint Fixes (FR-008)

Fix all CDP service methods to call correct backend routes. This is the foundation that unblocks all other work.

**botbat-console `cdp.service.ts` — Endpoint corrections:**

| Method | Current Path | Correct Path | Method Fix |
|--------|-------------|--------------|------------|
| `getProfiles()` | `GET /cdp/profiles` | `GET /profiles` + offset/size params | Path |
| `getProfile(id)` | `GET /profiles/{id}` | `GET /profiles/{id}` | OK |
| `createProfile()` | `POST /cdp/profiles` | `POST /profiles` | Path |
| `updateProfile(id)` | `PATCH /cdp/profiles/{id}` | `PUT /profiles/{id}` | Path + Method |
| `deleteProfile(id)` | `DELETE /profiles/{id}` | `DELETE /profiles/{id}` | OK |
| `getProfileStats()` | `GET /cdp/profiles/stats` | `GET /profiles/count` | Path + response shape |
| `getSegment(id)` | `GET /cdp/segments/{id}` | `GET /segments/{id}` (via query) | Path |
| `createSegment()` | `POST /cdp/segments` | `POST /segments` | Path |
| `updateSegment(id)` | `PATCH /cdp/segments/{id}` | `PUT /segments/{id}` | Path + Method |
| `deleteSegment(id)` | `DELETE /cdp/segments/{id}` | `DELETE /segments/{id}` | Path |
| `toggleSegmentStatus(id)` | `POST /cdp/segments/{id}/toggle` | `PUT /segments/{id}` (set metadata.enabled) | Path + approach |
| `recalculateSegment(id)` | `POST /cdp/segments/{id}/recalculate` | Remove or no-op (no endpoint) | N/A |
| `previewSegment()` | `POST /cdp/segments/preview` | Remove (no endpoint) | N/A |
| `getAttributes()` | `GET /cdp/attributes` | `GET /Profiles-properties/properties` | Path |
| `getLabels()` | `GET /cdp/labels` | No backend | Mark unavailable |
| `getConsentRecords()` | `GET /cdp/consent` | No backend | Mark unavailable |
| All consent methods | `*/cdp/consent/*` | No backend | Mark unavailable |
| Bulk operations | `*/cdp/profiles/bulk-*` | No backend | Mark unavailable |
| Analytics | `GET /cdp/analytics/insights` | No backend | Mark unavailable |
| Profile events | `GET /cdp/profiles/{id}/events` | `POST /events/search` with profileId filter | Path + approach |
| Track event | `POST /cdp/profiles/{id}/events` | `POST /events/eventcollector` | Path + approach |

**console-v2 `api-endpoints.ts` and `cdp.service.ts` — Corrections:**

All `/api/v1/cdp/` prefixes must be changed to `/api/v1/`:
- `CDP.PROFILES.LIST`: `/api/v1/cdp/profiles` → `/api/v1/profiles`
- `CDP.PROFILES.SEARCH`: `/api/v1/cdp/profiles/search` → `/api/v1/profiles/search`
- `CDP.SEGMENTS.LIST`: `/api/v1/cdp/segments` → `/api/v1/segments`
- `CDP.LABELS.*`: `/api/v1/cdp/labels` → No backend (mark unavailable)
- `CDP.CONSENT.*`: `/api/v1/cdp/consent` → No backend (mark unavailable)

### Phase B: console-v2 Missing Methods & Signature Fixes (FR-009, FR-011)

**Add 11 missing service methods:**

| Method | Backend Endpoint | Notes |
|--------|-----------------|-------|
| `deleteProfile(id)` | `DELETE /api/v1/profiles/:profileId` | Straightforward |
| `mergeProfiles()` | None | Stub with "not available" |
| `addProfileTags(id, tags)` | `PUT /api/v1/profiles/:profileId` | Update properties with tags |
| `removeProfileTags(id, tags)` | `PUT /api/v1/profiles/:profileId` | Update properties removing tags |
| `importProfiles(file)` | None | Stub with "not available" |
| `exportProfiles(params)` | `POST /api/v1/profiles/export` | Map params to ExportProfilesDto |
| `getProfileEvents(id)` | `POST /api/v1/events/search` | Filter by profileId in condition |
| `refreshSegment(id)` | None | Stub (or alias to getSegment) |
| `duplicateSegment(id)` | `POST /api/v1/segments` | Fetch segment, create copy with new ID |
| `getSegmentMembers(id, params)` | `GET /api/v1/segments/:id/profiles` | Map page/limit to offset/limit |
| `refreshSegmentCount(id)` | `GET /api/v1/segments/:id/profiles` | Return profile count |

**Fix 3 signature mismatches:**

1. `getSegments()` — Add optional `params?: { search?: string; page?: number; limit?: number }`. Map to `offset` and `size` query params on `GET /api/v1/segments`.

2. `previewSegment()` — Change from `(id, request)` to `(conditions)`. Since no backend preview endpoint exists, implement as segment query or return a "not available" response.

3. `searchProfiles()` — Update `SearchProfilesRequest` to include `query`, `page`, `limit` fields. Map `query` to a Unomi condition, `page`/`limit` to `offset`/`limit`.

### Phase C: Replace Mock Data in botbat-console Pages (FR-001, FR-007, FR-014)

**Events page** (`pages/cdp/events/index.tsx`):
- Replace `setTimeout` + mock array with `POST api/v1/events/search`
- Construct Unomi condition from filter state (category, source, eventType, dateRange)
- Compute stats from search results (totalSize for count, aggregation client-side)
- Get event types from `GET api/v1/events/types/all` for filter dropdown

**Labels page** (`pages/cdp/labels/index.tsx`):
- No backend labels controller exists
- Replace hardcoded array with graceful "Labels feature coming soon" empty state
- Keep the UI structure for future use

**Consent page** (`pages/cdp/opt-in-out/index.tsx`):
- No backend consent controller exists
- Replace mock data with graceful "Consent management coming soon" empty state
- Note: Profile-level consents may exist in the profile's `consents` field

**Profile detail page** (`pages/cdp/profile/[id].tsx`):
- **Labels tab**: Show labels from profile properties if available, or empty state
- **Consents tab**: Read from profile's `consents` field (already in Unomi response)
- **Events tab**: Replace mock with `POST api/v1/events/search` filtered by profileId
- **Attributes tab**: Already generates from API properties — verify correctness

### Phase D: Verify Segment Builder (FR-002, FR-004)

- Verify `transformRQBToUnomi()` produces valid Unomi conditions
- Verify `transformUnomiToRQB()` correctly reverses the transformation
- Verify create segment calls `POST /segments` (not `/cdp/segments`)
- Verify edit segment loads via `GET /segments` query and saves via `PUT /segments/:id`
- Verify the Unomi-format methods are used (not the `/cdp/` prefixed ones)
- Test with the 25 profile properties defined in `profileProperties.ts`

### Phase E: Loading States and Error Handling (FR-012)

- Add loading spinners/skeletons to all CDP pages during API fetch
- Add error boundaries that catch API failures and display user-friendly messages
- Handle 404 specifically for endpoints that don't exist (labels, consent) with "coming soon"
- Handle empty states (0 profiles, 0 segments, 0 events) with appropriate messaging

### Phase F: Navigation and Routing Verification (FR-013)

- Verify sidebar config routes all 5 CDP pages correctly
- Verify legacy `/cdp` redirect works (redirects to `/customers/people`)
- Verify `/cdp/profile/:id` route loads profile detail page
- Verify permissions check (`action: "read", subject: "cdp"`) works for all pages

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Labels/Consent backend needed | High | Medium | Show "coming soon" — no data loss, just missing feature |
| Unomi condition format incompatible | Low | High | Existing transformers already work; verify with existing segments |
| `PUT` vs `PATCH` semantic differences | Medium | Low | Backend accepts both for profile updates |
| Route ordering issues in backend (segments/count vs :id) | Medium | Medium | Frontend can work around by using specific routes first |
| `Profiles-properties` case-sensitive route | High | Medium | Must use exact casing in service calls |

## Complexity Tracking

No constitution violations to justify — all changes are corrections within existing code patterns.
