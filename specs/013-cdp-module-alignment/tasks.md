# Tasks: CDP Module Frontend Alignment

**Input**: Design documents from `/specs/013-cdp-module-alignment/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cdp-api-endpoints.md, quickstart.md

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **botbat-console**: `botbat-console/src/`
- **console-v2**: `console-v2/src/`
- **Backend (read-only reference)**: `botbat-apis/src/modules/cdp/`

---

## Phase 1: Setup

**Purpose**: Verify current state and establish baseline

- [x] T001 Verify botbat-console builds without errors by running `cd botbat-console && npm run build` and documenting any existing CDP-related TypeScript errors
- [x] T002 Verify console-v2 builds without errors by running `cd console-v2 && npm run build` and documenting any existing CDP-related TypeScript errors

---

## Phase 2: Foundational — Service Layer Endpoint Fixes (FR-008)

**Purpose**: Fix all API endpoint paths in both frontend service layers to match actual backend routes. This is the blocking prerequisite for ALL user stories — no page can function until the service layer calls the correct endpoints.

**CRITICAL**: No user story work can begin until this phase is complete.

### botbat-console Service Layer

- [ ] T003 Fix profile endpoint paths in `botbat-console/src/services/cdp.service.ts`: change `getProfiles()` from `GET /cdp/profiles` to `GET /profiles` with offset/size query params; change `createProfile()` from `POST /cdp/profiles` to `POST /profiles`; change `updateProfile()` from `PATCH /cdp/profiles/{id}` to `PUT /profiles/{id}` (fix both path and HTTP method); keep `getProfile()`, `deleteProfile()`, `searchProfiles()` unchanged (paths already correct)
- [ ] T004 Fix segment endpoint paths in `botbat-console/src/services/cdp.service.ts`: change `getSegment()` from `GET /cdp/segments/{id}` to `GET /segments/{id}`; change `createSegment()` from `POST /cdp/segments` to `POST /segments`; change `updateSegment()` from `PATCH /cdp/segments/{id}` to `PUT /segments/{id}` (fix path and method); change `deleteSegment()` from `DELETE /cdp/segments/{id}` to `DELETE /segments/{id}`; keep `getSegments()` and Unomi methods unchanged (paths already correct)
- [ ] T005 Fix remaining endpoint paths in `botbat-console/src/services/cdp.service.ts`: change `getAttributes()` from `GET /cdp/attributes` to `GET /Profiles-properties/properties` (note exact casing); change `getProfileStats()` from `GET /cdp/profiles/stats` to `GET /profiles/count` and update response shape; change `toggleSegmentStatus()` to use `PUT /segments/{id}` with `metadata.enabled` toggle instead of non-existent `POST /cdp/segments/{id}/toggle`
- [ ] T006 Mark unavailable service methods in `botbat-console/src/services/cdp.service.ts`: for methods with no backend support (all label methods, all consent methods, bulk operations, analytics insights, recalculateSegment, previewSegment), add a comment and throw a descriptive "not yet available" error or return empty results gracefully
- [ ] T007 Fix profile events and tracking methods in `botbat-console/src/services/cdp.service.ts`: change `getProfileEvents()` from `GET /cdp/profiles/{id}/events` to use `POST /events/search` with a Unomi condition filtering by profileId; change `trackEvent()` from `POST /cdp/profiles/{id}/events` to `POST /events/eventcollector` with the EventsRequestDto format

### console-v2 Service Layer

- [ ] T008 [P] Fix CDP endpoint constants in `console-v2/src/constants/api-endpoints.ts`: remove `/cdp/` segment from all CDP paths — `CDP.PROFILES.LIST` from `/api/v1/cdp/profiles` to `/api/v1/profiles`; `CDP.PROFILES.SEARCH` to `/api/v1/profiles/search`; `CDP.SEGMENTS.LIST` to `/api/v1/segments`; all segment sub-routes similarly; mark `CDP.LABELS.*` and `CDP.CONSENT.*` endpoints with a comment noting no backend controller exists
- [ ] T009 Update service method paths in `console-v2/src/services/cdp.service.ts` to use the corrected endpoint constants from T008 — verify each method references the updated `API_ENDPOINTS.CDP.*` constants rather than hardcoded paths

**Checkpoint**: Both service layers now call correct backend routes. All subsequent phases can proceed.

---

## Phase 3: User Story 1 — CDP Profile Management Works End-to-End (Priority: P1)

**Goal**: Users can search, view, create, update, and delete customer profiles using the live backend API. Profile detail tabs display real data.

**Independent Test**: Create a profile, search for it, view its details (all tabs), update an attribute, delete it — all producing real API responses with no mock data.

### Implementation for User Story 1

- [ ] T010 [US1] Verify and fix profile normalization in `botbat-console/src/pages/cdp/profile/[id].tsx`: ensure the `normalizeProfile()` function correctly maps all Unomi fields (`itemId` → `id`, `properties.firstName` → `firstName`, `systemProperties.lastUpdated` → `lastActivity`, etc.) per the transformation table in data-model.md; handle missing/null fields gracefully with fallback defaults
- [ ] T011 [US1] Replace mock labels data in profile detail Labels tab in `botbat-console/src/pages/cdp/profile/[id].tsx`: remove hardcoded `mockLabels` array (lines ~200-207) and replace with an empty state showing "Labels feature coming soon" since no backend labels controller exists
- [ ] T012 [US1] Replace mock consents data in profile detail Consents tab in `botbat-console/src/pages/cdp/profile/[id].tsx`: remove hardcoded `mockConsents` array (lines ~209-229) and instead read from the profile's `consents` field from the Unomi API response (which is already fetched); map the `consents` Record to the ConsentRecord UI format; show empty state if no consents exist
- [ ] T013 [US1] Replace mock events data in profile detail Events tab in `botbat-console/src/pages/cdp/profile/[id].tsx`: remove hardcoded `mockEvents` array (lines ~231-336) and instead call the updated `cdpService.getProfileEvents(profileId)` method (fixed in T007) which uses `POST /events/search` with profileId filter; transform Unomi Event format (`itemId` → `id`, `eventType` → `type`, `timeStamp` → `timestamp`) to the CustomerEvent UI model
- [ ] T014 [US1] Add loading states to profile detail page tabs in `botbat-console/src/pages/cdp/profile/[id].tsx`: show loading spinners while API calls are in flight for each tab (Labels, Consents, Events); show error messages if API calls fail; show empty states when data arrays are empty
- [ ] T015 [US1] Verify People list page API integration in `botbat-console/src/pages/cdp/people/index.tsx`: confirm `searchProfiles()` calls the correct endpoint (`POST /profiles/search`) and results render correctly; confirm profile row click navigates to `/cdp/profile/{id}` and the detail page loads the correct profile; confirm delete operation uses the correct endpoint and refreshes the list
- [ ] T016 [US1] Verify create/update profile operations in `botbat-console/src/pages/cdp/people/index.tsx` and `botbat-console/src/pages/cdp/profile/[id].tsx`: confirm create profile form submits to `POST /profiles` (corrected in T003); confirm update profile saves to `PUT /profiles/{id}` (corrected in T003); verify the request body uses the Unomi `{ properties: { ... } }` format

**Checkpoint**: Profile management is fully functional end-to-end in botbat-console. All CRUD operations work against the live API. Profile detail tabs show real data.

---

## Phase 4: User Story 2 — Segment Builder and Management Functions Correctly (Priority: P1)

**Goal**: Users can create, edit, preview, and manage segments using the segment builder. CRUD operations connect to the live API using Unomi format.

**Independent Test**: Create a segment with conditions, save it, verify it appears in the list with a profile count, edit conditions, verify update persists.

### Implementation for User Story 2

- [ ] T017 [US2] Verify segment builder Unomi integration in `botbat-console/src/hooks/useSegmentBuilder.ts`: confirm `handleSubmit()` calls `cdpService.createSegmentWithUnomi()` which now correctly hits `POST /segments` (path verified in T004); confirm edit mode calls `cdpService.updateSegmentWithUnomi()` hitting `PUT /segments/{id}`; confirm `handlePreview()` handles the missing preview endpoint gracefully (use segment query as fallback or show informational message)
- [ ] T018 [US2] Verify QueryBuilderWrapper renders correctly in `botbat-console/src/components/cdp/SegmentBuilder/QueryBuilderWrapper.tsx`: confirm `PROFILE_PROPERTIES` config loads from `botbat-console/src/config/profileProperties.ts` with all 25 properties; confirm field selectors, operator selectors, and value inputs render for each property type; confirm `transformRQBToUnomi()` produces valid Unomi conditions with correct `type` and `parameterValues`
- [ ] T019 [US2] Verify segment list operations in `botbat-console/src/pages/customers/segments/index.tsx` (or equivalent): confirm segment listing calls corrected `GET /segments` endpoint with offset/size params; confirm segment toggle uses corrected approach via `PUT /segments/{id}` with `metadata.enabled` field (corrected in T005); confirm segment deletion calls corrected `DELETE /segments/{id}` (corrected in T004)
- [ ] T020 [US2] Fix segment profile count retrieval: since the segment list response from `GET /segments` does not include profile counts directly, add a mechanism to fetch counts using `GET /segments/{id}/profiles?offset=0&limit=0` for displayed segments (or accept that counts may not be available from the list endpoint and show "N/A" until segment detail is loaded)
- [ ] T021 [US2] Handle segment recalculation gracefully in segments list UI: since `POST /segments/{id}/recalculate` does not exist in the backend, either remove the recalculate button from the UI, or replace its action with re-fetching the segment to get updated data from `GET /segments/{id}`

**Checkpoint**: Segment builder creates and edits segments correctly using Unomi format. Segment list shows real data with toggle and delete working.

---

## Phase 5: User Story 3 — Events, Labels, and Consent Pages Use Live Data (Priority: P2)

**Goal**: Events page shows real event data from the API. Labels and Consent pages gracefully indicate their backend is not yet available.

**Independent Test**: Navigate to Events page and see real events from the API with working filters. Navigate to Labels and Consent pages and see "coming soon" state instead of mock data.

### Implementation for User Story 3

- [ ] T022 [US3] Replace mock data in Events page in `botbat-console/src/pages/cdp/events/index.tsx`: remove the entire `setTimeout` + `mockEvents` + `mockStats` pattern; add API calls using `cdpService` — call `POST /events/search` (via the axios client) to fetch events with Unomi conditions constructed from filter state (category, source, eventType, userId, dateRange); transform Unomi Event response to CustomerEvent UI model
- [ ] T023 [US3] Add event type filter dropdown data in `botbat-console/src/pages/cdp/events/index.tsx`: fetch event types from `GET /events/types/all` to populate the event type filter dropdown instead of hardcoding options
- [ ] T024 [US3] Compute event statistics from API response in `botbat-console/src/pages/cdp/events/index.tsx`: compute `totalEvents` from search `totalSize`; compute `eventsToday` by filtering results or making a second search with today's date condition; compute `uniqueUsers` and `avgEventsPerUser` from the loaded event list; update stats cards to show real computed values instead of hardcoded numbers
- [ ] T025 [P] [US3] Replace mock data in Labels page in `botbat-console/src/pages/cdp/labels/index.tsx`: remove the hardcoded `labels` array and `categories` array; replace with a "Labels management coming soon" empty state that preserves the existing UI structure (header, search bar) but shows an informational message in the content area explaining the feature is under development
- [ ] T026 [P] [US3] Replace mock data in Consent page in `botbat-console/src/pages/cdp/opt-in-out/index.tsx`: remove all mock consent records and stats; replace with a "Consent management coming soon" empty state; optionally note that per-profile consents can be viewed in the profile detail page (which reads from the profile's `consents` Unomi field)
- [ ] T027 [US3] Add loading and error states to Events page in `botbat-console/src/pages/cdp/events/index.tsx`: show loading skeleton while events are being fetched; show error message if the API call fails; show empty state with "No events found" message when the search returns zero results

**Checkpoint**: Events page displays real data with working filters. Labels and Consent pages show graceful "coming soon" state.

---

## Phase 6: User Story 4 — API Endpoint Alignment Between Frontends (Priority: P2)

**Goal**: Both botbat-console and console-v2 service layers map to the same valid backend routes. No 404 errors occur during normal CDP operations.

**Independent Test**: Audit every CDP service method in both frontends and verify each maps to a real backend controller route. Run both apps and confirm no network 404s on CDP pages.

### Implementation for User Story 4

- [ ] T028 [US4] Create endpoint alignment audit: compare every method in `botbat-console/src/services/cdp.service.ts` against every method in `console-v2/src/services/cdp.service.ts` and the contracts in `specs/013-cdp-module-alignment/contracts/cdp-api-endpoints.md`; document any remaining mismatches after Phase 2 fixes
- [ ] T029 [US4] Fix any remaining endpoint mismatches found in T028 audit in both `botbat-console/src/services/cdp.service.ts` and `console-v2/src/services/cdp.service.ts` — ensure profile search, segment CRUD, events search, and profile properties endpoints are identical between both frontends
- [ ] T030 [US4] Verify console-v2 API client configuration in `console-v2/src/lib/api/client.ts`: confirm base URL from `VITE_API_BASE_URL` env variable aligns with botbat-console's base URL from `botbat-console/src/core/axios.ts`; confirm both include required headers (`Content-Type`, `Authorization`, `X-Organization-ID`)

**Checkpoint**: Both frontends call identical backend routes for the same operations. No 404 errors on CDP endpoints.

---

## Phase 7: User Story 5 — Profile Data Model Consistency (Priority: P2)

**Goal**: Profile data from the API renders correctly in both frontends with no field mapping mismatches.

**Independent Test**: Fetch a profile from the backend, compare its Unomi format to both frontends' type definitions, verify every field renders correctly in the UI.

### Implementation for User Story 5

- [ ] T031 [US5] Review and fix botbat-console Profile type definition in `botbat-console/src/services/cdp.service.ts` (lines ~4-47): ensure the Profile interface includes all Unomi fields (`itemId`, `itemType`, `version`, `properties`, `systemProperties`, `segments`, `scores`, `consents`, `mergedWith`, `anonymousProfile`) alongside the UI convenience fields; document which fields come from normalization vs direct API response
- [ ] T032 [US5] Add Unomi-to-Domain profile transformer in `console-v2/src/services/cdp.service.ts`: create a `transformUnomiProfile()` function that maps the backend Unomi response to the console-v2 Profile domain type per the transformation table in data-model.md (`itemId` → `id`, `properties` → `attributes`, `properties.email` → `identifiers[0]`, etc.); apply this transformer in `getProfile()`, `getProfiles()`, `searchProfiles()`, `createProfile()`, and `updateProfile()` response handlers
- [ ] T033 [US5] Update console-v2 Profile domain type if needed in `console-v2/src/types/domain/profile.ts`: ensure the type can accommodate all fields from the Unomi response after transformation; add optional fields for data that may not always be present (e.g., `score`, `lastActivityAt`)
- [ ] T034 [US5] Update console-v2 CDP DTOs in `console-v2/src/types/dto/cdp.dto.ts`: align `SearchProfilesRequest` with backend `SearchProfilesDto` (add `offset`, `limit`, `condition` as Unomi condition object, `sortby`); align `CreateProfileRequest` with backend `CreateProfileDto` (use `properties` Record instead of `identifiers` + `attributes`); align `UpdateProfileRequest` similarly

**Checkpoint**: Profile data from the API maps correctly to both frontend type systems. No blank fields or missing data in the UI.

---

## Phase 8: User Story 6 — Console-v2 Missing Service Methods (Priority: P3)

**Goal**: All console-v2 hooks that reference CDP service methods have corresponding implementations. Zero TypeScript compilation errors related to missing methods.

**Independent Test**: Run `tsc --noEmit` on console-v2. Invoke each CDP hook and verify no "method not found" errors. Verify API calls use correct endpoints.

### Implementation for User Story 6

- [ ] T035 [P] [US6] Implement `deleteProfile(id)` in `console-v2/src/services/cdp.service.ts`: call `DELETE /api/v1/profiles/{id}` — straightforward mapping to existing backend endpoint
- [ ] T036 [P] [US6] Implement `exportProfiles(params)` in `console-v2/src/services/cdp.service.ts`: call `POST /api/v1/profiles/export` with the ExportProfilesDto; return Blob response for file download
- [ ] T037 [P] [US6] Implement `getProfileEvents(profileId, params)` in `console-v2/src/services/cdp.service.ts`: call `POST /api/v1/events/search` with a Unomi condition that filters by profileId; map offset/limit from params; transform response events from Unomi format to ProfileEvent domain type
- [ ] T038 [P] [US6] Implement `getSegmentMembers(segmentId, params)` in `console-v2/src/services/cdp.service.ts`: call `GET /api/v1/segments/{id}/profiles` with offset and limit query params mapped from page/limit; transform response profiles from Unomi format using the transformer from T032
- [ ] T039 [P] [US6] Implement `duplicateSegment(id)` in `console-v2/src/services/cdp.service.ts`: fetch segment via `getSegment(id)`, then call `createSegment()` with a new ID (`seg-{timestamp}-{random}`) and the copied name (appended with " (Copy)"), description, and conditions
- [ ] T040 [P] [US6] Implement stub methods for unsupported operations in `console-v2/src/services/cdp.service.ts`: add `mergeProfiles()` that throws "Profile merging is not yet available"; add `importProfiles()` that throws "Profile import is not yet available"; add `addProfileTags()` and `removeProfileTags()` that use `PUT /api/v1/profiles/{id}` to update the profile's properties tags field; add `refreshSegment()` that aliases `getSegment()` (re-fetch); add `refreshSegmentCount()` that calls `GET /api/v1/segments/{id}/profiles?offset=0&limit=0` and returns the count
- [ ] T041 [US6] Fix `getSegments()` signature mismatch in `console-v2/src/services/cdp.service.ts`: add optional params `{ search?: string; page?: number; limit?: number }` to the method signature; map `page`/`limit` to `offset`/`size` query params on `GET /api/v1/segments`; pass search as query param if supported or filter client-side
- [ ] T042 [US6] Fix `previewSegment()` signature mismatch in `console-v2/src/services/cdp.service.ts`: change from `(id, request)` to accept a conditions/definition object; since no backend preview endpoint exists, implement using `POST /api/v1/segments/query` with the conditions as a test query, or return a "preview not available" response
- [ ] T043 [US6] Fix `searchProfiles()` signature mismatch in `console-v2/src/services/cdp.service.ts` and `console-v2/src/types/dto/cdp.dto.ts`: update `SearchProfilesRequest` to accept `query` (string search), `page`, `limit`, and optional filters; map `query` to a Unomi text condition, `page`/`limit` to `offset`/`limit` for the backend `SearchProfilesDto`
- [ ] T044 [US6] Update hook files to align with fixed service signatures: fix `console-v2/src/features/cdp/hooks/use-segments.ts` to pass correct params to updated `getSegments()` and `previewSegment()`; fix `console-v2/src/features/cdp/hooks/use-profile-search.ts` to pass correct params to updated `searchProfiles()` and use new `getProfileEvents()`; fix `console-v2/src/hooks/api/use-cdp.ts` to align mutation calls with the new/updated service methods
- [ ] T045 [US6] Verify TypeScript compilation in console-v2 by running `cd console-v2 && npx tsc --noEmit` — confirm zero errors related to CDP service methods, hooks, or type definitions

**Checkpoint**: All console-v2 CDP hooks compile and have working service method implementations. TypeScript reports zero CDP-related errors.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Loading states, error handling, navigation verification, and final validation across all stories.

- [ ] T046 Add loading spinners and error boundaries to all CDP pages in botbat-console: ensure `botbat-console/src/pages/cdp/people/index.tsx`, `botbat-console/src/pages/customers/segments/index.tsx`, `botbat-console/src/pages/cdp/events/index.tsx`, `botbat-console/src/pages/cdp/labels/index.tsx`, and `botbat-console/src/pages/cdp/opt-in-out/index.tsx` all show loading state during API fetch and a user-friendly error message on API failure
- [ ] T047 Add empty states to all CDP pages in botbat-console: ensure each page handles zero-result responses gracefully — People page shows "No profiles found", Segments page shows "No segments created yet", Events page shows "No events recorded", all with appropriate illustrations or icons
- [ ] T048 [P] Verify navigation and routing in `botbat-console/src/config/sidebarConfig.ts`: confirm all 5 CDP sidebar entries (People, Segments, Events, Labels, Consent) route correctly; verify legacy `/cdp` redirect in `botbat-console/src/pages/cdp/index.tsx` redirects to `/customers/people`; verify `/cdp/profile/:id` route loads the profile detail page; verify all routes require `{ action: "read", subject: "cdp" }` permission
- [ ] T049 [P] Verify console-v2 CDP routes in `console-v2/src/routes/_authenticated/profiles/index.tsx` and `console-v2/src/routes/_authenticated/segments/index.tsx`: confirm profile and segment pages are accessible and render the correct components with hooks wired to real service methods
- [ ] T050 Run final build verification: execute `cd botbat-console && npm run build` and `cd console-v2 && npm run build` — confirm both projects build without errors; document any remaining warnings
- [ ] T051 Run quickstart.md validation: follow the testing strategy in `specs/013-cdp-module-alignment/quickstart.md` — navigate each CDP page, perform CRUD operations, check browser network tab for correct endpoints and no 404s

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 — **BLOCKS all user stories**
- **Phase 3 (US1 Profiles)**: Depends on Phase 2 completion
- **Phase 4 (US2 Segments)**: Depends on Phase 2 completion — can run in parallel with Phase 3
- **Phase 5 (US3 Events/Labels/Consent)**: Depends on Phase 2 completion — can run in parallel with Phases 3-4
- **Phase 6 (US4 Endpoint Alignment)**: Depends on Phases 2, 3, 4 (needs both service layers finalized)
- **Phase 7 (US5 Data Model)**: Depends on Phase 2 — can run in parallel with Phases 3-5
- **Phase 8 (US6 Missing Methods)**: Depends on Phase 2 and Phase 7 (needs updated types/DTOs)
- **Phase 9 (Polish)**: Depends on all previous phases

### User Story Dependencies

- **US1 (P1 Profiles)**: After Phase 2 — no dependency on other stories
- **US2 (P1 Segments)**: After Phase 2 — no dependency on other stories
- **US3 (P2 Events/Labels/Consent)**: After Phase 2 — no dependency on other stories
- **US4 (P2 Endpoint Alignment)**: After Phase 2 + needs US1/US2 service fixes complete
- **US5 (P2 Data Model)**: After Phase 2 — no dependency on other stories
- **US6 (P3 Missing Methods)**: After Phase 2 + US5 (needs updated DTOs from T034)

### Parallel Opportunities

Within Phase 2 (Foundational):
- T003-T007 (botbat-console) can run in parallel with T008-T009 (console-v2)

Within Phase 5 (US3):
- T025 (Labels page) and T026 (Consent page) can run in parallel with T022-T024 (Events page)

Within Phase 8 (US6):
- T035-T040 (new service methods) can all run in parallel since they modify different methods in the same file

After Phase 2 completes:
- Phase 3 (US1), Phase 4 (US2), Phase 5 (US3), and Phase 7 (US5) can all start in parallel

---

## Parallel Example: Phase 2 (Foundational)

```
# botbat-console fixes (T003-T007) in parallel with console-v2 fixes (T008-T009):
Agent A: T003 → T004 → T005 → T006 → T007  (botbat-console/src/services/cdp.service.ts)
Agent B: T008 → T009                          (console-v2/src/constants/ + services/)
```

## Parallel Example: After Phase 2

```
# All P1/P2 stories can start simultaneously:
Agent A: Phase 3 (US1 — Profiles)     T010-T016
Agent B: Phase 4 (US2 — Segments)     T017-T021
Agent C: Phase 5 (US3 — Events etc.)  T022-T027
Agent D: Phase 7 (US5 — Data Model)   T031-T034
```

## Parallel Example: Phase 8 (Missing Methods)

```
# All new service methods can be written in parallel:
T035 (deleteProfile) || T036 (exportProfiles) || T037 (getProfileEvents) || T038 (getSegmentMembers) || T039 (duplicateSegment) || T040 (stubs)
# Then sequential signature fixes:
T041 → T042 → T043 → T044 → T045
```

---

## Implementation Strategy

### MVP First (User Story 1 + User Story 2)

1. Complete Phase 1: Setup (T001-T002)
2. Complete Phase 2: Foundational endpoint fixes (T003-T009)
3. Complete Phase 3: US1 Profiles (T010-T016)
4. Complete Phase 4: US2 Segments (T017-T021)
5. **STOP and VALIDATE**: Test profile CRUD and segment builder independently
6. Deploy/demo if ready — core CDP is functional

### Incremental Delivery

1. Phase 1 + 2 → Service layers corrected
2. Add US1 (Profiles) → Profile management works → **MVP**
3. Add US2 (Segments) → Segment builder works → **Enhanced MVP**
4. Add US3 (Events/Labels/Consent) → All pages functional → **Feature complete (botbat-console)**
5. Add US4 (Endpoint alignment) → Both frontends verified
6. Add US5 (Data model) → console-v2 profile rendering fixed
7. Add US6 (Missing methods) → console-v2 fully functional → **Feature complete (both frontends)**
8. Polish → Loading states, error handling, final verification

---

## Notes

- No backend changes are in scope — all work is in frontend service layers, pages, and hooks
- Labels and Consent pages have no backend controllers — these get graceful "coming soon" states, not API integrations
- The backend uses Apache Unomi format for profiles and segments — all data transformations must handle this format
- `Profiles-properties` controller uses case-sensitive PascalCase-kebab naming — service calls must use exact casing
- Profile events must be fetched via `POST /events/search` with profileId filter, not a per-profile endpoint
- Segment preview has no backend endpoint — implement as fallback or "not available"
- Commit after each task or logical group
