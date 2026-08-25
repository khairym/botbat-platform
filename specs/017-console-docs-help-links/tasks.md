# Tasks: Console Documentation Help Links & Help Center Alignment

**Input**: Design documents from `/specs/017-console-docs-help-links/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Not explicitly requested — no test tasks generated. Validation script (T003) serves as the automated quality check.

**Organization**: Tasks grouped by user story. US3 (mapping validation) is foundational and must complete first, enabling US1 (page coverage) and US2 (Help Center).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Exact file paths included in descriptions

## Path Conventions

- **botbat-console**: `botbat-console/src/` (frontend SPA)
- **botbat-docs**: `botbat-docs/static/` (docs manifest source)

---

## Phase 1: Setup

**Purpose**: Verify existing infrastructure and establish working baseline

- [x] T001 Verify DocsDrawer and DocsDrawerContext are functional by running botbat-console locally and confirming the help menu in `botbat-console/src/components/navbar.tsx` opens the docs drawer
- [x] T002 Verify docs-manifest.json is accessible at `botbat-docs/static/docs-manifest.json` and contains 57 entries with docId, title, slug, module, keywords fields

---

## Phase 2: Foundational — Docs Mapping Audit & Validation (Blocking)

**Purpose**: Establish mapping correctness baseline. MUST complete before US1 page migration and US2 Help Center, because both depend on accurate mappings.

**CRITICAL**: No user story work can begin until this phase is complete.

- [x] T003 [US3] Create docs-mapping validation script at `botbat-console/scripts/validate-docs-mapping.ts` that reads all entries from `botbat-console/src/config/docs-mapping.ts`, compares each target slug against `botbat-docs/static/docs-manifest.json`, and reports: broken slugs, unmapped routes, generic fallback mappings. Exit code 1 on failures. Use the MappingValidationResult interface from `specs/017-console-docs-help-links/contracts/help-center-config.ts`
- [x] T004 [US3] Audit and update `botbat-console/src/config/docs-mapping.ts`: remove the three generic fallback entries for "support-center", "help", and "help-center" (currently mapped to "/getting-started/quickstart"). These routes will be handled by the new Help Center page
- [x] T005 [US3] Run the validation script from T003 and fix any broken mappings in `botbat-console/src/config/docs-mapping.ts` — ensure every remaining slug resolves to an existing docs-manifest.json entry. Target: 100% valid mappings (SC-002)

**Checkpoint**: Validation script passes with zero broken references. All route mappings point to real, published documentation pages.

---

## Phase 3: User Story 1 — Complete Page-Level Help Coverage (Priority: P1) MVP

**Goal**: Every console page displays a contextual help button that opens the docs drawer with the correct documentation. 100% page coverage (SC-001).

**Independent Test**: Navigate to every route in the console, verify (a) help button visible, (b) clicking opens drawer, (c) loaded doc is contextually relevant.

### Category A: Migrate pages from old PageHeader (~40 pages)

**Action**: Replace `import { PageHeader } from "@/components/shared/PageHeader"` with `import { PageHeader } from "@/components/ui/page-header"` and adapt props. The ui/page-header auto-detects docsSlug from the current route.

#### Build Module

- [x] T006 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/campaigns/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T007 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/templates/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T008 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/chatbots/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T009 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/chatbots/create.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T010 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/chatbots/[id].tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T011 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/chatbots/[id]/edit.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T012 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/workflows/create-workflow.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T013 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/channels/list/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T014 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/channels/create/add-channel.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T015 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/integrations/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`

#### Run Module

- [x] T016 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/tickets/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`

#### Customers (CDP) Module — 12 pages

- [x] T017 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/dashboard/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T018 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/people/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T019 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/segments/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T020 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/events/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T021 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/labels/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T022 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/consent/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T023 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/rules/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T024 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/definitions/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T025 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/goals/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T026 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/properties/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T027 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/personas/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T028 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/customers/lists/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`

#### Account & Admin Module

- [x] T029 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/files/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T030 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/users/list/list.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T031 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/roles/list/list.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T032 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/logs/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`

#### Contact Center & Sender Registrations

- [x] T033 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/contact-center/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T034 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/call-routing/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T035 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/call-recording/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T036 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/sender-registrations/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T037 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/sender-registrations/whatsapp/register/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T038 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/sender-registrations/sms/register/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T039 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/sender-registrations/whatsapp/details/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T040 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/sender-registrations/sms/details/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`

#### Social Listening & Meta Partner

- [x] T041 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/social-listening/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T042 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/meta-partner/list/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`
- [x] T043 [P] [US1] Migrate PageHeader import in `botbat-console/src/pages/meta-partner/onboarding/index.tsx` from `@/components/shared/PageHeader` to `@/components/ui/page-header`

### Category B: Add help to pages with no PageHeader (~15 pages)

**Action**: Add `ui/page-header` component or a standalone help button using `useDocsDrawer()` hook for full-screen pages.

#### Standard pages (add PageHeader)

- [x] T044 [P] [US1] Add PageHeader from `@/components/ui/page-header` to `botbat-console/src/pages/my-cave/index.tsx` (home/dashboard) — integrate help button into existing hero section or add PageHeader below it
- [x] T045 [P] [US1] Add PageHeader from `@/components/ui/page-header` to `botbat-console/src/pages/analytics/index.tsx` — replace or augment existing PageLayout with docs-integrated PageHeader
- [x] T046 [P] [US1] Add PageHeader from `@/components/ui/page-header` to `botbat-console/src/pages/broadcasts/list/index.tsx` — replace custom breadcrumb+title with PageHeader
- [x] T047 [P] [US1] Add PageHeader from `@/components/ui/page-header` to `botbat-console/src/pages/workflows/index.tsx` — replace or augment existing PageShell with docs-integrated PageHeader
- [x] T048 [P] [US1] Add PageHeader from `@/components/ui/page-header` to `botbat-console/src/pages/account/billing.tsx` — add PageHeader to custom billing layout
- [x] T049 [P] [US1] Add PageHeader from `@/components/ui/page-header` to `botbat-console/src/pages/account/settings` — add PageHeader to custom settings layout

#### Detail/edit pages (add PageHeader or help button to existing layout)

- [x] T050 [P] [US1] Add help button to `botbat-console/src/pages/campaigns/[id].tsx` (campaign detail) — add PageHeader or standalone help icon using `useDocsDrawer()` with slug `/campaigns/overview`
- [x] T051 [P] [US1] Add help button to `botbat-console/src/pages/templates/[id].tsx` (template detail) — add standalone help icon using `useDocsDrawer()` with slug `/templates/overview`
- [x] T052 [P] [US1] Add help button to `botbat-console/src/pages/templates/[id]/edit.tsx` (template editor) — add help icon to wizard header using `useDocsDrawer()` with slug `/templates/create`
- [x] T053 [P] [US1] Add help button to `botbat-console/src/pages/tickets/[id].tsx` (ticket detail) — add standalone help icon using `useDocsDrawer()` with slug `/tickets/overview`
- [x] T054 [P] [US1] Add help button to `botbat-console/src/pages/channels/detail/index.tsx` (channel detail) — add standalone help icon using `useDocsDrawer()` with slug `/channels/overview`
- [x] T055 [P] [US1] Add help button to `botbat-console/src/pages/cdp/profile/[id].tsx` (CDP profile) — add standalone help icon using `useDocsDrawer()` with slug `/customers/people`

#### Full-screen pages (add standalone help icon button to existing toolbar)

- [x] T056 [P] [US1] Add help icon button to `botbat-console/src/pages/conversations/index.tsx` (conversations list) — use `useDocsDrawer()` hook with slug `/inbox/overview`, place icon in existing toolbar
- [x] T057 [P] [US1] Add help icon button to `botbat-console/src/pages/conversations/[id].tsx` (conversation detail) — use `useDocsDrawer()` hook with slug `/inbox/conversations`, place icon in chat toolbar
- [x] T058 [P] [US1] Add help icon button to `botbat-console/src/pages/workflows/studio/StudioPage.tsx` (workflow editor) — use `useDocsDrawer()` hook with slug `/workflows/create`, place icon in editor toolbar

### Error & Fallback States

- [x] T059 [US1] Enhance DocsDrawer not-found handler in `botbat-console/src/components/docs/DocsDrawer.tsx` to show "Documentation coming soon for this page" message with a link to the nearest parent module doc (resolve by stripping the last slug segment) and a link to the full docs site (FR-008)
- [x] T060 [US1] Add timeout-based error state to `botbat-console/src/components/docs/DocsDrawer.tsx`: if iframe does not send `docs-ready` PostMessage within 10 seconds, show error message with retry button (reloads iframe) and "Open docs externally" link (FR-009)

**Checkpoint**: Every console page has a visible help button. Clicking it opens the docs drawer with contextually relevant documentation. Error and fallback states handle edge cases gracefully. SC-001 achieved.

---

## Phase 4: User Story 2 — Help Center Page with Prioritized Documentation Links (Priority: P2)

**Goal**: New dedicated Help Center page at `/help-center` displaying curated docs by module with full-manifest search.

**Independent Test**: Navigate to `/help-center`, verify module sections display with 2-4 doc links each, search works across full manifest, clicking a link opens the docs drawer.

### Configuration

- [x] T061 [P] [US2] Create Help Center configuration file at `botbat-console/src/config/help-center-config.ts` with 10 curated sections (Getting Started, Campaigns, Workflows, Chatbots, Templates, Channels, Customers & CDP, Inbox & Conversations, Account & Billing, Developer) — each section with id, title, description, iconName, and 2-4 featured links with slugs matching docs-manifest.json entries. Use the HelpCenterSection interface from `specs/017-console-docs-help-links/contracts/help-center-config.ts`
- [x] T062 [P] [US2] Create DocsManifestEntry TypeScript type file at `botbat-console/src/types/docs-manifest.ts` exporting the DocsManifestEntry and HelpCenterSearchResult interfaces from `specs/017-console-docs-help-links/contracts/help-center-config.ts`

### Help Center Page Component

- [x] T063 [US2] Create Help Center page component at `botbat-console/src/pages/support-center/help-center/index.tsx` with: (1) Hero section with title "How can we help you?" and "Open full docs site" link (FR-011), (2) search bar that fetches and queries `docs-manifest.json` from DOCS_BASE_URL by title/keywords/module fields (FR-007), (3) "Quick Paths" section at top linking to getting-started guides (FR-005), (4) module grid with card-based layout reading from help-center-config (FR-003, FR-004), (5) each doc link click calls `openDocs(slug)` from DocsDrawerContext (FR-006)
- [x] T064 [US2] Implement search functionality within Help Center page: fetch `docs-manifest.json` from `${DOCS_BASE_URL}/docs-manifest.json` on mount, cache in component state, filter by user input against title, keywords, and module fields, display results as a list with title, module badge, and description, click result calls `openDocs(slug)` (FR-007)

### Route Registration & Navigation

- [x] T065 [US2] Register Help Center route in `botbat-console/src/router/routes.ts`: add `/help-center`, `/help`, `/support-center`, `/support-center/help` routes all pointing to Help Center page. Keep `support-center/tickets/*` routes unchanged
- [x] T066 [US2] Add "Help Center" menu item to navbar help dropdown in `botbat-console/src/components/navbar.tsx` — navigate to `/help-center` route using React Router

**Checkpoint**: Help Center page is accessible at `/help-center` with 10 module sections, full-manifest search, and docs drawer integration. SC-004 and SC-005 achieved.

---

## Phase 5: User Story 3 — Docs Mapping Accuracy Verification & Correction (Priority: P3)

**Goal**: Formalize the validation process and ensure ongoing mapping accuracy.

**Independent Test**: Run validation script, confirm zero broken references and zero unmapped routes.

> Note: Core mapping audit work (T003-T005) was completed in Phase 2 (Foundational). This phase formalizes the process for ongoing use.

- [x] T067 [US3] Add a "docs mapping" section to `botbat-console/scripts/validate-docs-mapping.ts` that also cross-checks every route from `botbat-console/src/router/routes.ts` against docs-mapping.ts to report any console routes that have no mapping entry (unmapped routes detection)
- [x] T068 [US3] Update `botbat-console/src/config/docs-mapping.ts` to add inline comments documenting the mapping convention: route pattern format, how to add new mappings, and a reference to the validation script. This serves as the developer checklist for adding new route mappings (spec acceptance scenario US3-4)

**Checkpoint**: Validation script detects both broken slugs AND unmapped routes. Developer documentation in docs-mapping.ts provides clear process for future additions. SC-002 and SC-003 achieved.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, cleanup, and cross-cutting improvements

- [x] T069 Run the validation script (`botbat-console/scripts/validate-docs-mapping.ts`) and confirm zero broken references, zero unmapped routes, and zero generic fallback mappings
- [ ] T070 Manually verify 5 representative pages from each module group (campaigns, chatbots, customers, conversations, account) — confirm help button opens correct documentation in the drawer
- [ ] T071 Verify Help Center page at `/help-center` displays all 10 module sections with correct links, search returns results from full manifest, and "Open full docs site" link works
- [ ] T072 Verify edge cases: test DocsDrawer behavior when navigating to a non-existent docs slug (should show fallback message), test DocsDrawer behavior when docs site is unreachable (should show error with retry)
- [x] T073 Run `botbat-console` TypeScript check (`tsc --noEmit`) to verify no compilation errors introduced by the PageHeader migrations or feature work

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — verify existing infrastructure
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories (mapping accuracy is prerequisite)
- **US1 (Phase 3)**: Depends on Phase 2 — can start after mapping audit
- **US2 (Phase 4)**: Depends on Phase 2 — can run in parallel with US1
- **US3 (Phase 5)**: Depends on Phase 2 — can run in parallel with US1 and US2
- **Polish (Phase 6)**: Depends on US1, US2, and US3 completion

### User Story Dependencies

- **US1 (P1 — Page Coverage)**: Independent after Phase 2. Can start immediately after mapping audit.
- **US2 (P2 — Help Center)**: Independent after Phase 2. Can run in parallel with US1.
- **US3 (P3 — Validation Process)**: Core work done in Phase 2. Phase 5 tasks are additive and can run in parallel with US1/US2.

### Within US1 (Phase 3)

- All Category A migrations (T006-T043) are parallel — each touches a different file
- All Category B additions (T044-T058) are parallel — each touches a different file
- Error/fallback states (T059-T060) depend on no other US1 tasks but should be done after a few migrations to test against

### Within US2 (Phase 4)

- T061 and T062 are parallel (config file and type file)
- T063 depends on T061 and T062 (page component uses both)
- T064 depends on T063 (search is part of the page)
- T065 depends on T063 (route needs the page component)
- T066 depends on T065 (navbar links to the route)

### Parallel Opportunities

```
After Phase 2 completes, THREE parallel tracks can begin:

Track A (US1 - Page Coverage):
  T006-T043 (all parallel) → T044-T058 (all parallel) → T059-T060

Track B (US2 - Help Center):
  T061+T062 (parallel) → T063 → T064 → T065 → T066

Track C (US3 - Validation):
  T067 → T068
```

---

## Parallel Example: US1 Category A Migration

```bash
# All 38 Category A migration tasks can run simultaneously:
Task: "Migrate PageHeader in campaigns/index.tsx"
Task: "Migrate PageHeader in templates/index.tsx"
Task: "Migrate PageHeader in chatbots/index.tsx"
# ... all touch different files with identical migration pattern
```

## Parallel Example: US2 Setup

```bash
# Config and types can be created simultaneously:
Task: "Create help-center-config.ts"     # T061
Task: "Create docs-manifest types"        # T062
# Then sequentially: page component → search → route → navbar
```

---

## Implementation Strategy

### MVP First (US1 Only — Page Coverage)

1. Complete Phase 1: Setup verification
2. Complete Phase 2: Mapping audit & fixes (T003-T005)
3. Complete Phase 3: US1 — all PageHeader migrations + error states
4. **STOP and VALIDATE**: Every page has a working help button
5. Deploy — immediate value for all console users

### Incremental Delivery

1. Phase 1 + Phase 2 → Mapping accuracy established
2. Add US1 (Phase 3) → 100% page help coverage → **Deploy (MVP!)**
3. Add US2 (Phase 4) → Help Center with curated docs + search → Deploy
4. Add US3 (Phase 5) → Formalized validation process → Deploy
5. Phase 6 → Final polish and verification

### Parallel Team Strategy

With 2-3 developers:

1. All complete Phase 1 + Phase 2 together
2. Once Phase 2 is done:
   - Developer A: US1 Category A migrations (T006-T043) — bulk, repetitive
   - Developer B: US1 Category B additions (T044-T058) — requires more judgment
   - Developer C: US2 Help Center (T061-T066) — new page development
3. All reconvene for Phase 6 polish

---

## Summary

| Metric | Count |
|--------|-------|
| **Total tasks** | 73 |
| **Phase 1 (Setup)** | 2 |
| **Phase 2 (Foundational)** | 3 |
| **Phase 3 (US1 — Page Coverage)** | 53 |
| **Phase 4 (US2 — Help Center)** | 6 |
| **Phase 5 (US3 — Validation)** | 2 |
| **Phase 6 (Polish)** | 5 |
| **Parallelizable tasks** | 57 |
| **Sequential-only tasks** | 16 |

## Notes

- [P] tasks = different files, no dependencies — safe to run in parallel
- [Story] label maps each task to its user story for traceability
- Category A migrations (T006-T043) follow an identical pattern: change one import path per file
- Category B additions (T044-T058) require reading each page's layout to determine best help button placement
- Commit after each logical group (e.g., all CDP pages, all sender-registration pages)
- The Help Center page (T063) is the most complex single task — consider breaking into sub-components during implementation
