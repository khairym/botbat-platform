# Research: Console Documentation Help Links & Help Center Alignment

**Feature**: 017-console-docs-help-links
**Date**: 2026-02-12

## Research Summary

This feature builds entirely on existing infrastructure. No new technologies, libraries, or architectural patterns are needed. Research focused on understanding the current system state and identifying the optimal integration approach.

---

## Decision 1: PageHeader Migration Strategy

**Decision**: Migrate all pages to `@/components/ui/page-header.tsx` (the docs-integrated variant) rather than adding docs support to the old `shared/PageHeader` or `PageShell`/`PageLayout` wrappers.

**Rationale**:
- The `ui/page-header.tsx` already has full docs integration (docsSlug prop, auto-detection via route, DocsDrawerContext hook).
- The old `shared/PageHeader.tsx` has no docs support and a different internal structure.
- Migrating to a single component ensures consistency and reduces future maintenance burden.
- The prop API is largely compatible, minimizing migration risk.

**Alternatives Considered**:
- *Add docs support to `shared/PageHeader`*: Rejected because it creates two parallel implementations with docs support, increasing maintenance overhead.
- *Add docs support to `PageShell`/`PageLayout`*: Rejected because these wrappers are used by fewer pages and migrating to the canonical component is preferred.

---

## Decision 2: Full-Screen Page Help Integration

**Decision**: For full-screen pages (conversations, workflow studio, template editor) that cannot use the standard PageHeader without disrupting UX, add a standalone help icon button using the `useDocsDrawer()` hook directly.

**Rationale**:
- Full-screen pages (chat UI, visual editor, wizard forms) have specialized layouts where injecting a PageHeader would break the design.
- The `DocsDrawerContext` is already available globally (mounted in `navbar-sidebar.tsx` layout).
- A small icon button (consistent with the help icon in the navbar) can be placed in the existing toolbar/header of these pages.

**Alternatives Considered**:
- *Skip full-screen pages entirely*: Rejected because FR-001 requires 100% page coverage and SC-001 measures this.
- *Use a floating action button (FAB)*: Rejected as inconsistent with the existing UI patterns (no FABs in the console).

---

## Decision 3: Help Center Data Architecture

**Decision**: Use a static configuration file (`help-center-config.ts`) for curated sections, combined with runtime loading of the full `docs-manifest.json` for search.

**Rationale**:
- The curated "featured" links per module need editorial control — a static config is the simplest, most maintainable approach.
- The full docs manifest (59 entries) is small enough for client-side search without performance concerns.
- No backend API is needed — the manifest is a static JSON file served by the docs site.

**Alternatives Considered**:
- *Fully dynamic from manifest only*: Rejected because curation requires editorial judgment on which 2-4 articles matter most per module; the manifest doesn't contain priority information.
- *Backend API for help center content*: Rejected as over-engineering; 59 entries in a static JSON file don't warrant a server-side solution.
- *Hardcoded in JSX*: Rejected because a config file is easier to update without touching component code.

---

## Decision 4: Docs Manifest Loading Strategy

**Decision**: Fetch `docs-manifest.json` from the docs site URL (`https://docs.botbat.io/docs-manifest.json`) at Help Center page mount, with local caching.

**Rationale**:
- The manifest is generated as part of the botbat-docs build and served as a static file.
- Fetching at runtime ensures the Help Center always reflects the latest published documentation.
- The file is small (~15KB for 59 entries) so fetching on page load is acceptable.
- Cache in React state or context to avoid refetching during the session.

**Alternatives Considered**:
- *Bundle manifest at build time*: Rejected because it couples console and docs build pipelines; manifest changes would require console redeployment.
- *Import as a module*: Rejected for the same coupling reason.

---

## Decision 5: Docs Mapping Validation Approach

**Decision**: Create a TypeScript validation script (`scripts/validate-docs-mapping.ts`) that can be run manually and optionally added to CI.

**Rationale**:
- The script compares `docs-mapping.ts` entries against `docs-manifest.json` to detect broken references.
- A standalone script is simpler than build-time validation and can be run independently.
- Can be integrated into CI later as a PR check.

**Alternatives Considered**:
- *Runtime validation*: Rejected because validation should happen before deployment, not at user request time.
- *Unit tests for each mapping*: Rejected as brittle; a single validation script is more maintainable.

---

## Decision 6: Help Center Route Structure

**Decision**: Use `/help-center` as the primary route. Redirect `help` and `support-center/help` to `/help-center`. Keep `support-center/tickets/*` routes unchanged.

**Rationale**:
- Clear separation: `/help-center` = documentation browsing; `/support-center/tickets` = support tickets.
- Existing `support-center` route currently points to the old HelpCenterPage which is being replaced.
- Redirects ensure existing bookmarks/links continue working.

**Alternatives Considered**:
- *Keep `/support-center` as the primary route*: Rejected because the Help Center is now a separate concept from the Support Center (per clarification Q1).
- *Nest under `/docs`*: Rejected because `/docs` could conflict with the external docs site URL pattern.

---

## No Unresolved Items

All NEEDS CLARIFICATION items from the technical context have been resolved through codebase analysis. No external research was required. The feature is a well-scoped integration task using existing infrastructure.
