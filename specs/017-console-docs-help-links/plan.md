# Implementation Plan: Console Documentation Help Links & Help Center Alignment

**Branch**: `017-console-docs-help-links` | **Date**: 2026-02-12 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/017-console-docs-help-links/spec.md`

## Summary

Ensure every page in botbat-console displays a contextual help button linked to the correct documentation page, and build a new dedicated Help Center page that curates the most important documentation links by module with full-manifest search. The existing infrastructure (DocsDrawer, DocsDrawerContext, docs-mapping.ts, ui/PageHeader) is already functional — this feature is primarily a migration/wiring task (~40 pages using old PageHeader, ~15 pages with no PageHeader) plus building one new Help Center page.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode)
**Primary Dependencies**: React 18.2.0, React Router v6, MobX 6.x, Lucide React, Radix UI, react-i18next, Framer Motion
**Storage**: N/A (configuration-driven; docs manifest loaded at runtime from botbat-docs static build)
**Testing**: Manual route-by-route verification; docs-mapping validation script
**Target Platform**: Web (botbat-console SPA, Vite-bundled)
**Project Type**: Web application (frontend only for this feature)
**Performance Goals**: Help Center page loads within standard SPA navigation time; docs manifest search filters results in under 200ms for 59 entries
**Constraints**: Docs manifest is a static JSON file (59 entries); no backend changes required; iframe embedding via existing DocsDrawer
**Scale/Scope**: ~86 console routes to audit; ~40 pages to migrate from old PageHeader; ~15 pages needing new PageHeader; 1 new Help Center page; 59 docs manifest entries

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution is not yet customized for this project (template state). No specific gates to enforce. Proceeding with standard best practices:

- [x] **Simplicity**: This feature builds on existing infrastructure; no new abstractions or libraries introduced
- [x] **No over-engineering**: Migration of existing components, not a rewrite
- [x] **Test coverage**: Validation script for mapping accuracy (FR-010)
- [x] **Incremental delivery**: P1 (page help coverage) can ship independently from P2 (Help Center)

## Project Structure

### Documentation (this feature)

```text
specs/017-console-docs-help-links/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (via /speckit.tasks)
```

### Source Code (repository root)

```text
botbat-console/
├── src/
│   ├── components/
│   │   ├── ui/
│   │   │   └── page-header.tsx          # ✅ EXISTS - docs-integrated PageHeader (target component)
│   │   ├── shared/
│   │   │   └── PageHeader.tsx           # ⚠️ OLD - no docs support (migrate away from this)
│   │   ├── navigation/
│   │   │   └── PageHeader.tsx           # ⚠️ OLD - no docs support (migrate away from this)
│   │   ├── docs/
│   │   │   └── DocsDrawer.tsx           # ✅ EXISTS - iframe drawer component
│   │   └── navbar.tsx                   # ✅ EXISTS - help menu integrated
│   ├── config/
│   │   ├── docs-mapping.ts             # ✅ EXISTS - route-to-docs slug mapping (audit & update)
│   │   └── help-center-config.ts       # 🆕 NEW - curated Help Center module sections
│   ├── contexts/
│   │   └── DocsDrawerContext.tsx        # ✅ EXISTS - drawer state management
│   ├── pages/
│   │   ├── help-center/
│   │   │   └── index.tsx               # 🆕 NEW - dedicated Help Center page
│   │   ├── campaigns/                   # ⚠️ MIGRATE - old PageHeader → ui/page-header
│   │   ├── templates/                   # ⚠️ MIGRATE
│   │   ├── chatbots/                    # ⚠️ MIGRATE
│   │   ├── workflows/                   # ⚠️ MIGRATE
│   │   ├── channels/                    # ⚠️ MIGRATE
│   │   ├── customers/                   # ⚠️ MIGRATE (12 sub-pages)
│   │   ├── conversations/               # ⚠️ ADD PageHeader (no header currently)
│   │   ├── analytics/                   # ⚠️ ADD PageHeader (uses PageLayout)
│   │   ├── broadcasts/                  # ⚠️ ADD PageHeader (custom breadcrumb)
│   │   └── ...                          # All remaining pages
│   └── router/
│       └── routes.ts                    # ✅ EXISTS - route definitions (reference only)
│
├── scripts/
│   └── validate-docs-mapping.ts        # 🆕 NEW - validates all mappings against manifest
│
botbat-docs/
├── static/
│   └── docs-manifest.json             # ✅ EXISTS - consumed by Help Center (59 entries)
```

**Structure Decision**: Frontend-only changes within existing botbat-console project. One new page (Help Center), one new config file (help-center-config), one new validation script, and migration of ~55 existing pages to the docs-integrated PageHeader component.

## Complexity Tracking

No constitution violations. Feature uses existing infrastructure with no new abstractions.

## Detailed Design

### Work Stream 1: Docs Mapping Audit & Validation (P3 → enables P1)

**Goal**: Ensure every route-to-docs mapping points to a real, contextually appropriate documentation page.

**Current State Analysis**:
The existing `docs-mapping.ts` has 86 route entries. Key issues to fix:

| Route | Current Mapping | Problem | Correct Mapping |
|-------|----------------|---------|-----------------|
| `support-center` | `/getting-started/quickstart` | Generic fallback | Remove (replaced by new Help Center page) |
| `help` | `/getting-started/quickstart` | Generic fallback | Remove (replaced by new Help Center page) |
| `help-center` | `/getting-started/quickstart` | Generic fallback | Remove (replaced by new Help Center page) |
| `broadcasts` | `/campaigns/overview` | Points to campaigns, not broadcasts-specific | Keep (broadcasts are a type of campaign) |
| `customers/definitions` | `/customers/events` | Points to events, not definitions | Keep (definitions are event definitions) |

**Validation Script** (`scripts/validate-docs-mapping.ts`):
- Reads `docs-mapping.ts` route entries
- Reads `docs-manifest.json` from botbat-docs
- For each mapping: verifies the target slug exists in the manifest
- Reports: missing slugs, unmapped routes, generic fallback mappings
- Exit code 1 on validation failure (can be added to CI)

### Work Stream 2: PageHeader Migration (P1)

**Goal**: Every console page displays a contextual help button via the docs-integrated `ui/page-header.tsx`.

**Migration Categories**:

#### Category A: Pages using `components/shared/PageHeader` (~40 pages)
**Action**: Replace import from `@/components/shared/PageHeader` with `@/components/ui/page-header` and adapt props.

**Prop mapping**:
```
Old: <PageHeader title="..." description="..." icon={...} actions={...} />
New: <PageHeader title="..." description="..." icon={...} actions={...} />
```
The ui/page-header has a compatible API. The key addition is that it automatically resolves `docsSlug` from the current route via `getDocsSlugForPath()`. Explicit `docsSlug` override only needed if auto-detection picks the wrong doc.

**Pages to migrate** (grouped by module):
- **Campaigns**: `campaigns/index.tsx`
- **Templates**: `templates/index.tsx`
- **Channels**: `channels/list/index.tsx`, `channels/create/add-channel.tsx`
- **Tickets**: `tickets/index.tsx`
- **Chatbots**: `chatbots/index.tsx`, `chatbots/create.tsx`, `chatbots/[id].tsx`, `chatbots/[id]/edit.tsx`
- **Workflows**: `workflows/create-workflow.tsx`
- **Customers (CDP)**: `customers/dashboard/index.tsx`, `customers/people/index.tsx`, `customers/segments/index.tsx`, `customers/events/index.tsx`, `customers/labels/index.tsx`, `customers/consent/index.tsx`, `customers/rules/index.tsx`, `customers/definitions/index.tsx`, `customers/goals/index.tsx`, `customers/properties/index.tsx`, `customers/personas/index.tsx`, `customers/lists/index.tsx`
- **Files**: `files/index.tsx`
- **Integrations**: `integrations/index.tsx`
- **Contact Center**: `contact-center/index.tsx`, `call-routing/index.tsx`, `call-recording/index.tsx`
- **Social Listening**: `social-listening/index.tsx`
- **Sender Registrations**: `sender-registrations/index.tsx`, `sender-registrations/whatsapp/register/index.tsx`, `sender-registrations/sms/register/index.tsx`, `sender-registrations/whatsapp/details/index.tsx`, `sender-registrations/sms/details/index.tsx`
- **Meta Partner**: `meta-partner/list/index.tsx`, `meta-partner/onboarding/index.tsx`
- **Logs**: `logs/index.tsx`
- **Users**: `users/list/list.tsx`
- **Roles**: `roles/list/list.tsx`

#### Category B: Pages with no PageHeader (~15 pages)
**Action**: Add `ui/page-header.tsx` component to these pages.

| Page | Current State | Approach |
|------|--------------|----------|
| Home (`my-cave/index.tsx`) | AnimatedHero only | Add PageHeader below hero or integrate help button into existing hero |
| Analytics (`analytics/index.tsx`) | Uses PageLayout | Add docsSlug support to PageLayout or replace with PageHeader |
| Broadcasts (`broadcasts/list/index.tsx`) | Custom breadcrumb + title | Replace with PageHeader |
| Workflows list (`workflows/index.tsx`) | Uses PageShell | Add docsSlug support to PageShell or replace with PageHeader |
| Conversations (`conversations/index.tsx`) | Full-screen layout | Add floating help button or integrate into toolbar |
| Conversation detail (`conversations/[id].tsx`) | Full-screen chat | Add help button to chat toolbar |
| Ticket detail (`tickets/[id].tsx`) | Custom detail layout | Add PageHeader or help button |
| Campaign detail (`campaigns/[id].tsx`) | Custom detail layout | Add PageHeader or help button |
| Template detail (`templates/[id].tsx`) | Custom detail layout | Add PageHeader or help button |
| Template edit (`templates/[id]/edit.tsx`) | Wizard/form layout | Add help button to wizard header |
| Channel detail (`channels/detail/index.tsx`) | Custom detail layout | Add PageHeader or help button |
| Workflow studio (`workflows/studio/StudioPage.tsx`) | Full-screen editor | Add help button to editor toolbar |
| CDP profile (`cdp/profile/[id].tsx`) | Custom profile layout | Add PageHeader or help button |
| Account billing (`account/billing.tsx`) | Custom billing layout | Add PageHeader |
| Account settings (`account/settings`) | Custom settings layout | Add PageHeader |

**Design Decision for full-screen pages** (conversations, workflow studio): These pages cannot use the standard PageHeader without disrupting UX. Instead, add a small help icon button (using the same `useDocsDrawer()` hook) to their existing toolbar/header area.

#### Category C: Wrapper components (PageShell, PageLayout)
**Action**: If these wrappers are used by multiple pages, consider adding optional docs support to them as well, to reduce per-page changes. However, migrating individual pages to `ui/page-header` is preferred for consistency.

### Work Stream 3: Help Center Page (P2)

**Goal**: Build a new dedicated Help Center page at `/help-center` route.

#### Help Center Configuration (`src/config/help-center-config.ts`)

A static configuration defining the curated module sections. Structure:

```typescript
interface HelpCenterSection {
  id: string;
  title: string;           // e.g., "Getting Started"
  description: string;     // Brief section description
  icon: string;            // Lucide icon name
  featured: {
    slug: string;          // Docs manifest slug
    description: string;   // Why this article is important
  }[];
}
```

**Curated sections** (minimum 8 per SC-004):

1. **Getting Started** — Quickstart, Quick Paths (AI Chatbot Setup, Launch Campaign, Connect Channel)
2. **Campaigns** — Overview, Create, Analytics, Cloning
3. **Workflows** — Overview, Create, Approvals
4. **Chatbots** — Overview, Create, Manage
5. **Templates** — Overview, Create, WhatsApp Templates
6. **Channels** — Overview, WhatsApp, Other Channels
7. **Customers & CDP** — Overview, People, Segments, Identity Resolution
8. **Inbox & Conversations** — Overview, Conversations, Real-Time
9. **Account & Billing** — Users, Billing, Settings
10. **Developer** — API Reference, Webhooks

#### Help Center Page Component (`src/pages/help-center/index.tsx`)

**Layout**:
1. PageHeader with title "Help Center", description, and link to full docs site (FR-011)
2. Search bar at top — queries full docs manifest by title, keywords, module (FR-007)
3. "Quick Paths" hero section — prominently displays getting started guides (FR-005)
4. Module grid — card-based layout, each card shows section title, icon, and 2-4 featured doc links (FR-003, FR-004)
5. Each doc link click opens DocsDrawer (FR-006)

**Search Implementation**:
- Load `docs-manifest.json` at component mount (or cache in context)
- Client-side filtering by title, keywords, and module fields
- Display search results as a list with title, module badge, and description
- Click result → opens DocsDrawer with that slug

**Route Registration**:
- Add `/help-center` route in `routes.ts` pointing to new Help Center page
- Update existing `help`, `help-center`, `support-center/help` aliases to point to new page
- Keep `support-center/tickets` routes unchanged (separate Support Center concern)

### Work Stream 4: Error & Fallback States (FR-008, FR-009)

**Fallback when doc is unavailable (FR-008)**:
- DocsDrawer already listens for `not-found` PostMessage from docs iframe
- Enhance the handler to show: "Documentation coming soon for this page" message
- Include a link to the nearest parent module doc (resolve by stripping the last slug segment)
- Include a link to the full docs site

**Error when docs site unreachable (FR-009)**:
- DocsDrawer already has a loading state
- Add a timeout (10 seconds): if iframe doesn't send `docs-ready` PostMessage, show error state
- Error state includes: message, retry button (reloads iframe), and "Open docs externally" link

### Routing Changes

| Route | Current Target | New Target |
|-------|---------------|------------|
| `help-center` | HelpCenterPage (old, maps to quickstart) | HelpCenterPage (new dedicated page) |
| `help` | HelpCenterPage (old) | Redirect to `/help-center` |
| `support-center/help` | HelpCenterPage (old) | Redirect to `/help-center` |
| `support-center` | HelpCenterPage (old) | SupportCenterPage (tickets-only, or redirect to `/help-center`) |
| `support-center/tickets` | SupportTicketsPage | SupportTicketsPage (unchanged) |
| `support-center/tickets/new` | NewSupportTicketPage | NewSupportTicketPage (unchanged) |
| `support-center/tickets/:id` | SupportTicketDetailPage | SupportTicketDetailPage (unchanged) |

### Docs Mapping Updates

Remove generic fallback mappings for help routes (the Help Center page itself won't need a docs mapping since it IS the docs page):

```diff
- "support-center": "/getting-started/quickstart",
- "help": "/getting-started/quickstart",
- "help-center": "/getting-started/quickstart",
```

### Navbar Help Menu Update

The existing navbar help menu (`navbar.tsx`) already has:
- "Help" → opens DocsDrawer for current page
- "Documentation" → opens full docs site
- "API Documentation" → opens API reference

**Addition**: Add "Help Center" menu item that navigates to `/help-center` route.

## Implementation Order

1. **Docs mapping audit & validation script** (Work Stream 1) — establishes correctness baseline
2. **PageHeader migration — Category A** (Work Stream 2A) — bulk migration of ~40 pages (low risk, high coverage)
3. **PageHeader addition — Category B** (Work Stream 2B) — add help to ~15 pages without PageHeader
4. **Error & fallback states** (Work Stream 4) — improve DocsDrawer resilience
5. **Help Center page** (Work Stream 3) — build new page with curated sections and search
6. **Route updates & navbar** — wire Help Center into navigation
7. **Final validation** — run validation script, manual route-by-route check
