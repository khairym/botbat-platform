# Quickstart: CDP Module Frontend Alignment

**Feature Branch**: `013-cdp-module-alignment`
**Date**: 2026-02-07

## Overview

This feature fixes the CDP module across both frontend applications (botbat-console and console-v2) to work correctly with the existing backend API. The main issues are:

1. Frontend service layers reference non-existent `/cdp/` prefixed endpoints
2. Several CDP pages use mock/hardcoded data instead of real API calls
3. console-v2 has hooks that reference missing service methods
4. Profile data model differs between backend (Unomi format) and frontend types

## Key Files to Modify

### botbat-console

| File | Purpose | Changes Needed |
|------|---------|----------------|
| `src/services/cdp.service.ts` | CDP API service | Fix all endpoint paths to match backend routes |
| `src/pages/cdp/events/index.tsx` | Events page | Replace mock data with API calls |
| `src/pages/cdp/labels/index.tsx` | Labels page | Handle missing backend gracefully |
| `src/pages/cdp/opt-in-out/index.tsx` | Consent page | Handle missing backend gracefully |
| `src/pages/cdp/profile/[id].tsx` | Profile detail | Replace mock tabs data with API calls |
| `src/pages/cdp/people/index.tsx` | People list | Verify API integration works |
| `src/components/cdp/SegmentBuilder/*` | Segment builder | Verify Unomi integration works |

### console-v2

| File | Purpose | Changes Needed |
|------|---------|----------------|
| `src/services/cdp.service.ts` | CDP API service | Fix endpoint paths, add missing methods |
| `src/constants/api-endpoints.ts` | Endpoint constants | Remove `/cdp/` prefix from all CDP paths |
| `src/hooks/api/use-cdp.ts` | CDP hooks | Fix calls to match updated service signatures |
| `src/features/cdp/hooks/use-segments.ts` | Segment hooks | Fix signature mismatches |
| `src/features/cdp/hooks/use-profile-search.ts` | Profile search hooks | Fix signature mismatches |
| `src/types/dto/cdp.dto.ts` | Request/response DTOs | Align with actual backend DTOs |
| `src/routes/_authenticated/segments/index.tsx` | Segments page | Wire to real hooks |
| `src/routes/_authenticated/profiles/index.tsx` | Profiles page | Wire to real hooks |

### Key Architectural Decisions

1. **Endpoint prefix**: Remove all `/cdp/` from frontend endpoint paths. Backend uses `api/v1/profiles`, `api/v1/segments`, `api/v1/events` — NOT `api/v1/cdp/profiles`.

2. **Labels & Consent**: These have no backend controllers. Pages should gracefully show "feature coming soon" rather than making API calls that will 404.

3. **Profile normalization**: Both frontends must transform Unomi format (`itemId`, `properties`) to their respective UI models. botbat-console already has normalization; console-v2 needs a transformer added.

4. **Segment operations**: Use Unomi-style endpoints for create/update. Toggle status via `PUT /segments/:id` with `metadata.enabled`. No dedicated recalculate/preview endpoints.

5. **Profile events**: Use `POST api/v1/events/search` with a profileId condition filter — there is no per-profile events endpoint.

## Development Workflow

1. **Start with endpoint fixes** (FR-008): Fix all service layer paths in both frontends. This unblocks everything else.
2. **Add missing console-v2 methods** (FR-009, FR-011): Implement the 11 missing service methods and fix 3 signature mismatches.
3. **Replace mock data** (FR-001): Connect Events, Labels, Consent pages to real APIs (or graceful fallbacks).
4. **Fix profile detail** (FR-010, FR-014): Ensure normalization works and all tabs show real data.
5. **Verify segment builder** (FR-002, FR-004): Test the full create/edit/preview/save flow.
6. **Add loading/error states** (FR-012): Ensure all pages handle loading and errors gracefully.

## Testing Strategy

- **Manual**: Navigate each CDP page, perform CRUD operations, verify data comes from API.
- **TypeScript compilation**: `tsc --noEmit` on both projects — zero CDP-related type errors.
- **Network inspection**: Check browser dev tools to verify correct endpoints are called (no 404s).
- **Edge cases**: Test with empty data, missing fields, API errors.
