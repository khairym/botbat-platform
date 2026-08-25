# Feature Specification: BotBat Docs as Standalone + In-App Embedded Docs

**Feature Branch**: `016-docusaurus-embedded-docs`  
**Created**: 2026-02-11  
**Status**: Draft  
**Input**: User description: "Create a standalone documentation site (Docusaurus) for BotBat that can be hosted independently and rendered inside the BotBat console via embed mode, with stable URLs, a docs manifest for console integration, and structured content rules."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Standalone Documentation Browsing (Priority: P1)

A BotBat customer or prospect visits the public documentation site (e.g., docs.botbat.io) to learn about the platform. They browse through the full navigation, use search to find specific topics, read step-by-step guides, and share links with their team. The site has full SEO support so users can discover pages via search engines.

**Why this priority**: The standalone documentation site is the foundational deliverable. Without it, nothing else (embed mode, manifest, console integration) can exist. It delivers immediate value to all users — customers, prospects, and internal teams.

**Independent Test**: Can be fully tested by running the docs site locally (`npm run start`) and verifying that navigation, search, page rendering, and SEO metadata all work correctly. Delivers a complete, browsable documentation experience.

**Acceptance Scenarios**:

1. **Given** a user visits the docs site root URL, **When** the page loads, **Then** they see a landing page with top-level navigation, a sidebar with module-grouped pages, and a search bar.
2. **Given** a user navigates to a specific doc page (e.g., `/inbox/overview`), **When** the page loads, **Then** the page title, content sections ("What it is", "When to use", "Steps", "Common pitfalls"), and screenshot checklist are all visible.
3. **Given** a user shares a doc page URL with a colleague, **When** the colleague opens the link, **Then** they land on the exact same page with full navigation context.
4. **Given** a search engine crawls the site, **When** it indexes a page, **Then** the page has proper title, description, and Open Graph metadata.

---

### User Story 2 - Embedded Docs Inside the BotBat Console (Priority: P2)

A BotBat console user clicks a "Help" icon or documentation link within the product. The documentation loads inside a panel or iframe within the console, showing only the content — without the docs site's top navbar, footer, or heavy chrome. The user reads the relevant help content without leaving the console. All internal links within the embedded view stay in embed mode.

**Why this priority**: In-app contextual help is the primary differentiator of this feature. It directly reduces support tickets and improves user onboarding. It depends on the standalone site (P1) existing first.

**Independent Test**: Can be tested by appending `?embed=1` to any doc page URL and verifying that navbar/footer are hidden, content is readable in a narrow viewport, and internal link clicks preserve the `embed=1` parameter.

**Acceptance Scenarios**:

1. **Given** a doc page is loaded with `?embed=1` query parameter, **When** the page renders, **Then** the top navbar and footer are hidden, and content padding is reduced for narrow-panel readability.
2. **Given** a user is viewing an embedded doc page, **When** they click an internal link to another doc page, **Then** the destination page also loads in embed mode (the `embed=1` parameter is preserved in the URL).
3. **Given** a user is viewing an embedded doc page, **When** they click an external link (pointing outside the docs site), **Then** the link opens in a new browser tab (`target="_blank"`).
4. **Given** an embedded doc page is loaded in an iframe within the console, **When** the user scrolls, **Then** the content scrolls smoothly and heading anchors remain functional for deep-linking.
5. **Given** a page has an "In-app help hooks" section, **When** viewed in embed mode, **Then** the section is visible (rendered with subtle styling).

---

### User Story 3 - Console Integration via Docs Manifest (Priority: P3)

A BotBat console developer integrates the documentation into the console's help system. They consume a machine-readable manifest file (`docs-manifest.json`) that maps doc IDs to slugs, titles, modules, and keywords. The console uses this manifest to power in-app search autocomplete and to resolve which help page to open when a user clicks a contextual help button on a specific console screen.

**Why this priority**: The manifest is the integration contract between the docs site and the console. It enables programmatic linking and search. It depends on docs existing (P1) and embed mode working (P2) to be fully useful.

**Independent Test**: Can be tested by running the docs build and verifying that `static/docs-manifest.json` is generated, contains valid JSON, and every entry's `slug` and `docId` match the corresponding doc page's frontmatter.

**Acceptance Scenarios**:

1. **Given** the docs site is built (`npm run build`), **When** the build completes, **Then** a `docs-manifest.json` file exists in the build output's static directory.
2. **Given** the manifest file is loaded, **When** a consumer reads it, **Then** each entry contains `docId`, `title`, `slug`, `module`, and `keywords` fields.
3. **Given** a doc page exists with frontmatter `slug: /inbox/overview` and `docId: inbox.overview`, **When** the manifest is generated, **Then** the manifest contains an entry with matching `slug` and `docId` values.
4. **Given** the console reads the manifest, **When** a user types "inbox" in the in-app help search, **Then** the console can filter manifest entries by `keywords` and display matching doc titles.

---

### User Story 4 - Structured Content Authoring (Priority: P4)

A documentation author creates or updates a doc page. They follow the content template which requires specific sections ("What it is", "When to use", "Steps", "Common pitfalls") and a screenshot checklist at the bottom. They also include an "In-app help hooks" metadata section that documents which console screens link to this page and what permissions are relevant. All images reference a CDN URL pattern with local placeholders.

**Why this priority**: Content consistency ensures quality and maintainability. It's important but is an authoring-time concern rather than a user-facing runtime feature.

**Independent Test**: Can be tested by creating a new doc page following the template and verifying the build succeeds, the page renders all required sections, and the screenshot checklist is present.

**Acceptance Scenarios**:

1. **Given** an author creates a new doc page, **When** they follow the content template, **Then** the page includes all mandatory sections: "What it is", "When to use", "Steps", "Common pitfalls", and "Screenshot checklist".
2. **Given** a doc page has an "In-app help hooks" section, **When** the page is rendered in standalone mode, **Then** the section is visible but styled subtly (e.g., muted text, collapsible).
3. **Given** a doc page references images, **When** it uses the CDN URL pattern (`https://cdn.botbat.io/docs/<img_name>.png`), **Then** the image renders correctly when the CDN is available, and a local placeholder path (`static/img/<img_name>.png`) is documented in the screenshot checklist.
4. **Given** a doc page's screenshot checklist, **When** an author reviews it, **Then** each entry describes: what screenshot is expected, what UI state to capture, and how to capture it.

---

### User Story 5 - Stable URL and Slug Management (Priority: P5)

A product manager or developer deep-links to a specific doc page from a support ticket, email, or in-app tooltip. Months later, the link still works because slugs are immutable once published. If a page must be moved, a redirect is in place so old URLs still resolve.

**Why this priority**: URL stability is a long-term trust and reliability concern. It's essential for production use but is a governance/process constraint rather than a standalone feature to build.

**Independent Test**: Can be tested by verifying every doc page has a `slug` in frontmatter, all slugs follow the kebab-case module-grouped pattern, and no two pages share the same slug.

**Acceptance Scenarios**:

1. **Given** a doc page has frontmatter with `slug: /contacts/segments`, **When** a user visits that URL, **Then** the page loads correctly.
2. **Given** all published doc pages, **When** checking their slugs, **Then** every slug is unique, kebab-case, and grouped by module prefix (e.g., `/getting-started/`, `/inbox/`, `/contacts/`, `/campaigns/`, `/workflows/`).
3. **Given** a doc page's slug has been published, **When** the page is moved or renamed, **Then** a redirect from the old slug to the new slug is configured so existing links continue to work.

---

### Edge Cases

- What happens when a user loads a doc page with `?embed=1` but also manually types in the top navbar URL? The navbar should still be hidden; embed mode is controlled solely by the query parameter.
- How does the system handle a doc page that is referenced in the manifest but has been deleted? The manifest generation script should only include pages that exist at build time; stale entries should not appear.
- What happens if a user navigates to a non-existent slug? The docs site should display a standard 404 page. In embed mode, the 404 page should also respect embed styling (no navbar/footer).
- How does embed mode behave when JavaScript is disabled? The embed mode relies on CSS driven by a data attribute set via JavaScript. Without JavaScript, the full standalone view should be shown as a graceful fallback.
- What happens when two doc pages accidentally have the same `docId`? The manifest generation script should detect duplicate `docId` values and fail the build with a clear error message.
- How does the site handle very long pages in embed mode within a narrow panel? Content should be scrollable, images should be responsive (max-width: 100%), and tables should scroll horizontally if needed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The documentation site MUST build and serve as a standalone website with full navigation, search, and SEO support.
- **FR-002**: Every doc page MUST have a stable `slug` (kebab-case, module-grouped) and a stable `docId` defined in its frontmatter.
- **FR-003**: The site MUST support an embed mode activated by the `?embed=1` query parameter that hides the top navbar and footer, and reduces content padding for narrow-panel display.
- **FR-004**: In embed mode, all internal navigation links MUST preserve the `embed=1` query parameter when navigating between pages.
- **FR-005**: In embed mode, all external links (pointing outside the docs domain) MUST open in a new browser tab (`target="_blank"`).
- **FR-006**: The docs build process MUST generate a `docs-manifest.json` file containing an array of entries, each with `docId`, `title`, `slug`, `module`, and `keywords` fields.
- **FR-007**: The manifest generation MUST validate that no two pages share the same `docId` and MUST fail the build if duplicates are found.
- **FR-008**: Every doc page MUST include the following content sections: "What it is", "When to use", "Steps", "Common pitfalls", and a "Screenshot checklist" table at the bottom.
- **FR-009**: Every doc page MUST optionally include an "In-app help hooks" section documenting suggested console entry points, related features, and required permissions.
- **FR-010**: Images in doc pages MUST reference CDN URLs following the pattern `https://cdn.botbat.io/docs/<img_name>.png`, with corresponding placeholder entries documented in the screenshot checklist.
- **FR-011**: The screenshot checklist at the bottom of each page MUST describe for each image: what screenshot is expected, what UI state to capture, and how to capture it.
- **FR-012**: The 404 error page MUST respect embed mode styling when `?embed=1` is present.
- **FR-013**: The site MUST support local search functionality for finding content across all doc pages.
- **FR-014**: If a published slug must change, the site MUST support redirect configuration so old URLs continue to resolve.
- **FR-015**: The left sidebar MUST be optionally hideable in embed mode (e.g., via an additional query parameter or CSS class).

### Key Entities

- **Doc Page**: A single documentation page with frontmatter (`title`, `slug`, `docId`), structured content sections, and a screenshot checklist. Grouped by module (Inbox, Contacts, Campaigns, Workflows, etc.).
- **Docs Manifest**: A generated JSON file mapping all doc pages to their metadata (`docId`, `title`, `slug`, `module`, `keywords`). Serves as the integration contract between the docs site and the BotBat console.
- **Module**: A logical grouping of doc pages (e.g., "Getting Started", "Inbox", "Contacts", "Campaigns", "Workflows"). Determines the slug prefix and sidebar organization.
- **Screenshot Checklist Entry**: A table row describing an expected screenshot — what it shows, the UI state required, and capture instructions. Present at the bottom of every doc page.
- **In-App Help Hook**: Metadata within a doc page that documents which console screens link to this page, related features, and required permissions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The documentation site builds successfully and serves all pages without errors (`npm run build` exits with code 0).
- **SC-002**: 100% of doc pages are accessible via their defined slug, and each slug is unique across the entire site.
- **SC-003**: Embed mode (`?embed=1`) correctly hides navbar and footer on 100% of doc pages, verified by visual inspection or automated screenshot comparison.
- **SC-004**: Internal links in embed mode preserve the `embed=1` parameter on 100% of navigation actions (no link drops the parameter).
- **SC-005**: The `docs-manifest.json` contains an entry for every doc page in the site, with zero missing or stale entries.
- **SC-006**: 100% of doc pages include all mandatory content sections ("What it is", "When to use", "Steps", "Common pitfalls", "Screenshot checklist").
- **SC-007**: The manifest build script detects and rejects duplicate `docId` values, preventing invalid manifests from being published.
- **SC-008**: Users can find relevant documentation within 3 clicks from the landing page or within 1 search query.
- **SC-009**: Embedded doc pages render correctly in viewports as narrow as 320px width, with responsive images and horizontally-scrollable tables.
- **SC-010**: Reduction in context-switching: console users can access relevant help documentation without leaving the console interface.

## Assumptions

- The docs site will be a separate repository (`botbat-docs/`) or a separate directory within the monorepo, not embedded within existing application code.
- Docusaurus v3+ is the chosen static site generator, providing built-in support for MDX, sidebars, search, versioning, and theming.
- The BotBat console will consume the docs via iframe embedding as the primary mechanism; native HTML fetching is a future enhancement.
- CDN hosting for images (`cdn.botbat.io`) is already available or will be provisioned separately; the docs site only references these URLs.
- Content authoring will follow a template-driven approach; enforcement of required sections is a documentation convention (not a build-time validation initially).
- The docs site will be deployed independently from the BotBat console, with its own CI/CD pipeline.
- Versioning of docs is deferred to a future iteration; the initial release supports a single "current" version.
- Local search (not Algolia) will be used for the initial release; Algolia integration can be added later.
- Role-based documentation tags (Admin, Agent, Developer) are a recommended enhancement but not required for the initial release.

## Constraints

- Slugs, once published, are immutable. Any changes require redirect configuration.
- The `docs-manifest.json` format is the integration contract — changes to its schema require coordination with the console team.
- Embed mode must work within an iframe context, which means the docs site's Content Security Policy must allow framing by the BotBat console domain.
- The "In-app help hooks" section is for internal documentation purposes and should not expose sensitive system architecture details to end users.

## Dependencies

- BotBat console team must implement the iframe/panel integration to consume the docs in embed mode (out of scope for this feature).
- CDN infrastructure for hosting documentation images must be available (or placeholder images are acceptable for initial launch).
- DNS configuration for `docs.botbat.io` must be provisioned for standalone hosting.
