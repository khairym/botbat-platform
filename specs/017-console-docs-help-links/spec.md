# Feature Specification: Console Documentation Help Links & Help Center Alignment

**Feature Branch**: `017-console-docs-help-links`  
**Created**: 2026-02-12  
**Status**: Draft  
**Input**: User description: "Ensure every page in botbat-console references the correct documentation with embedding and a help link, and the help center references the most important pages from the docs accordingly."

## Clarifications

### Session 2026-02-12

- Q: Should the Help Center be a new dedicated page or enhance/replace the existing Support Center? → A: New dedicated Help Center page focused solely on documentation browsing, separate from Support Center/tickets.
- Q: Should Help Center search filter only curated links or search the full docs manifest? → A: Search queries the full docs manifest, surfacing any documentation page even if not featured on the Help Center.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Complete Page-Level Help Coverage Audit & Fix (Priority: P1)

A console user navigates to any page within the botbat-console application. Regardless of which page they are on — whether it's a top-level module page, a create/edit form, or a detail view — they see a contextual help button that links to the correct, relevant documentation page. Currently, the docs-mapping exists but some pages may lack the PageHeader help button, reference incorrect documentation, or point to generic fallback pages instead of specific content. This story ensures 100% coverage: every console page surfaces the right help content.

**Why this priority**: This is the core ask — ensuring every page correctly references documentation. Without accurate, complete mappings, the help system provides a degraded experience and erodes user trust.

**Independent Test**: Can be fully tested by navigating to every route in the console and verifying that (a) a help button is present, (b) clicking it opens the docs drawer, and (c) the loaded documentation is contextually relevant to the current page.

**Acceptance Scenarios**:

1. **Given** a user is on any page in the console, **When** they look at the page header area, **Then** they see a help button (icon or text link) that is specific to that page's content.
2. **Given** a user clicks the help button on the Campaigns list page, **When** the docs drawer opens, **Then** it loads the Campaigns Overview documentation, not a generic fallback.
3. **Given** a user clicks the help button on the Campaign Create/Edit page, **When** the docs drawer opens, **Then** it loads the Campaign Creation guide specifically.
4. **Given** a user is on a page that currently has no help button (e.g., a settings sub-page, role creation, or sender registration detail), **When** they look at the page header, **Then** they now see a help button linked to the most relevant documentation.
5. **Given** a user clicks a help button on any page, **When** the documentation loads in the drawer, **Then** the content is directly relevant to the page they are viewing (not a parent-level overview unless no child-specific doc exists).

---

### User Story 2 - Help Center Page with Prioritized Documentation Links (Priority: P2)

A console user navigates to the Help Center page — a new, dedicated page focused solely on documentation browsing (separate from the existing Support Center which handles tickets). Instead of seeing a generic landing page or a simple redirect, they see a curated, well-organized help center that highlights the most important documentation pages grouped by module. The help center serves as a starting point for users who want to explore documentation proactively rather than through contextual help buttons.

**Why this priority**: The Help Center is the central hub for self-service support. It complements the per-page contextual help by providing a browsable directory of the most important topics.

**Independent Test**: Can be fully tested by navigating to the Help Center route and verifying it displays categorized documentation links with clear groupings and descriptions.

**Acceptance Scenarios**:

1. **Given** a user navigates to the Help Center page, **When** the page loads, **Then** they see documentation links organized by module (e.g., Getting Started, Campaigns, Workflows, Chatbots, Channels, Customers, etc.).
2. **Given** the Help Center page is displayed, **When** a user looks at any module section, **Then** they see the 2-4 most important documentation pages for that module, each with a title and brief description.
3. **Given** a user clicks a documentation link on the Help Center, **When** the action completes, **Then** the docs drawer opens showing the embedded documentation for that topic.
4. **Given** a user visits the Help Center, **When** they scan the page, **Then** the "Getting Started" / "Quick Paths" section is prominently displayed at the top, followed by module-specific sections.
5. **Given** the Help Center page is displayed, **When** a user searches for a topic (e.g., "identity resolution"), **Then** the search queries the full docs manifest and displays matching results, including documentation pages not featured in the curated module sections.

---

### User Story 3 - Docs Mapping Accuracy Verification & Correction (Priority: P3)

A product owner or QA engineer runs a verification process to confirm that every route-to-documentation mapping is accurate and up-to-date. Routes that were added after the initial mapping, routes that point to generic fallback pages, and routes with outdated documentation references are identified and corrected. The mapping stays in sync as new pages or documentation are added.

**Why this priority**: Mapping accuracy is the foundation for both P1 (page-level help) and P2 (help center). Inaccurate mappings actively mislead users.

**Independent Test**: Can be tested by comparing the console route list against the docs-mapping configuration and verifying each mapping points to a real, contextually appropriate documentation page.

**Acceptance Scenarios**:

1. **Given** the full list of console routes, **When** compared against the docs-mapping configuration, **Then** every route has a corresponding mapping entry.
2. **Given** a route mapping points to a documentation slug, **When** that slug is resolved against the docs manifest, **Then** the slug exists and the referenced page is published.
3. **Given** a route mapping exists for a page like "support-center" currently mapped to "/getting-started/quickstart", **When** the mapping is reviewed, **Then** it is updated to point to the most contextually relevant documentation page (not a generic fallback).
4. **Given** new routes are added to the console in the future, **When** a developer adds the route, **Then** there is a clear process or checklist for adding the corresponding docs mapping.

---

### Edge Cases

- What happens when a console page has no corresponding documentation page? The help button should either link to the nearest parent module documentation or display a "Documentation coming soon" message in the drawer rather than showing a broken/empty state.
- What happens when a documentation page referenced in the mapping is deleted or moved? The system should gracefully handle missing documentation by showing a fallback message and logging the issue for review.
- How does the help system behave when the docs site is unreachable (network error, downtime)? The docs drawer should display a user-friendly error message with a retry option and a link to open the full docs site in a new tab.
- What happens when the user is on a deeply nested route (e.g., a specific workflow step editor)? The mapping should resolve to the most specific documentation available, falling back to the parent module doc only if no specific doc exists.
- How are routes with dynamic parameters handled (e.g., `/campaigns/:id/edit`)? Dynamic segments should be stripped and the route pattern matched against the mapping, as currently implemented.
- What happens if the docs manifest and the route mapping get out of sync? A validation check should flag mappings that reference non-existent manifest entries.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every page in botbat-console MUST display a contextual help button in the page header that opens the docs drawer with documentation relevant to that specific page.
- **FR-002**: The route-to-documentation mapping MUST be audited and updated to ensure every console route maps to the most specific and relevant documentation page available (not a generic fallback unless no specific page exists).
- **FR-003**: The Help Center MUST be a new, dedicated page focused solely on documentation browsing, separate from the existing Support Center (which handles tickets). It MUST display a curated list of the most important documentation pages, organized by module category (Getting Started, Build, Run, Observe, Customers, Account).
- **FR-004**: Each module section in the Help Center MUST highlight the 2-4 most important documentation pages with their title and a brief description of what the user will learn.
- **FR-005**: The Help Center MUST feature a "Getting Started" or "Quick Paths" section prominently at the top, linking to onboarding and quick-start guides.
- **FR-006**: Clicking any documentation link in the Help Center MUST open the docs drawer with the embedded documentation, keeping the user within the console.
- **FR-007**: The Help Center MUST include a search capability that queries the full docs manifest, allowing users to find any published documentation page — including pages not featured in the curated module sections.
- **FR-008**: The system MUST provide a fallback experience when documentation for a specific page is unavailable — showing a "Documentation coming soon" message with a link to the nearest relevant parent topic.
- **FR-009**: The system MUST provide a graceful error state when the documentation site is unreachable, including an error message, a retry option, and a link to open the docs site externally.
- **FR-010**: Route-to-documentation mappings that reference non-existent documentation slugs MUST be flagged during a validation process so they can be corrected before deployment.
- **FR-011**: The Help Center MUST include a prominent link to open the full documentation site in a new tab for users who prefer the standalone experience.

### Key Entities

- **Route-to-Docs Mapping**: A configuration that associates each console route path with its corresponding documentation slug. Each entry contains a route pattern and a documentation slug.
- **Help Center Module Section**: A grouping of curated documentation links within the Help Center page, organized by product module (e.g., Campaigns, Workflows, Chatbots). Each section contains 2-4 prioritized documentation links with titles and descriptions.
- **Contextual Help Button**: A UI element present on every console page header that, when clicked, opens the docs drawer with the page-specific embedded documentation.
- **Docs Manifest Entry**: A record from the generated `docs-manifest.json` containing a documentation page's ID, title, slug, module, and keywords — used by the Help Center for search and display.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of console pages in botbat-console display a contextual help button that opens relevant documentation (zero pages without help access).
- **SC-002**: 100% of route-to-documentation mappings point to existing, published documentation pages (zero broken or stale references).
- **SC-003**: 95% or more of route mappings point to page-specific documentation rather than a generic parent or fallback page.
- **SC-004**: The Help Center page displays documentation links for all major product modules (minimum 8 module sections covering: Getting Started, Campaigns, Workflows, Chatbots, Templates, Channels, Customers/CDP, and Account/Billing).
- **SC-005**: Users can find relevant documentation from the Help Center within 2 clicks or 1 search query.
- **SC-006**: Reduction in support tickets related to "how do I use [feature]" questions by 25% within 3 months of deployment.
- **SC-007**: Users who interact with the help system complete their intended task 80% of the time without needing further support.

## Assumptions

- The documentation site (botbat-docs) and embed mode are already implemented and functional per feature 016-docusaurus-embedded-docs.
- The docs drawer component, PageHeader with help button, and route-to-docs mapping infrastructure already exist in botbat-console and are working.
- The docs manifest (`docs-manifest.json`) is generated and available, providing metadata for all published documentation pages.
- Documentation content exists for all major product modules. Where content gaps exist, the help button will link to the most relevant available page.
- The Help Center page will consume the docs manifest to dynamically display available documentation, supplemented by a curated priority configuration for featured topics.
- New console routes added in the future will follow a convention of including a docs mapping entry as part of the route creation process.

## Dependencies

- **Feature 016 (Docusaurus Embedded Docs)**: The standalone docs site, embed mode, and docs manifest must be operational.
- **botbat-docs content**: Documentation pages for all major modules must be authored and published.
## Constraints

- The Help Center content prioritization must be maintainable — the curated list of "most important" pages per module should be easy to update as new documentation is added.
- Route-to-docs mappings must be kept in sync with both console route changes and documentation slug changes — this is a continuous maintenance concern.
