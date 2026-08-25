# Implementation Plan: BotBat Docs as Standalone + In-App Embedded Docs

**Branch**: `016-docusaurus-embedded-docs` | **Date**: 2026-02-11 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/016-docusaurus-embedded-docs/spec.md`

## Summary

Create a standalone Docusaurus v3 documentation site for BotBat that serves as both a public-facing documentation portal (docs.botbat.io) and an embeddable in-app help system for the BotBat console. The site uses a query-parameter-driven embed mode (`?embed=1`) to hide navigation chrome when rendered inside an iframe, preserves the embed parameter across internal navigation via a custom Link wrapper, and generates a `docs-manifest.json` at build time that the console consumes for contextual help search and linking. All doc pages follow a structured content template with stable slugs and unique doc IDs.

## Technical Context

**Language/Version**: TypeScript 5.3+ (strict mode) for configuration, scripts, and theme components; MDX for content  
**Primary Dependencies**: Docusaurus v3+ (`@docusaurus/preset-classic`), React 18+, `@easyops-cn/docusaurus-search-local` (Lunr.js), `gray-matter` + `fast-glob` (manifest generation)  
**Storage**: N/A — static site, no database. Generated `docs-manifest.json` serves as the data contract.  
**Testing**: Manual verification via dev server and build; manifest validation via build script (duplicate docId detection)  
**Target Platform**: Web (static hosting — Netlify, Vercel, S3+CloudFront, or Nginx)  
**Project Type**: Single project (static documentation site)  
**Performance Goals**: Build completes in under 60 seconds for up to 200 doc pages; pages load in under 2 seconds on 3G  
**Constraints**: Slugs are immutable once published; CSP must allow iframe embedding from `console.botbat.io`; embed mode minimum viewport width 320px  
**Scale/Scope**: Initial launch with ~20-50 doc pages across 7-9 modules; scalable to 200+ pages

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution is a blank template (no project-specific principles defined). No gate violations exist. The feature is a standalone documentation site with no impact on existing application code, services, or data stores.

**Pre-Phase 0 check**: PASS — no constitution constraints to evaluate.  
**Post-Phase 1 check**: PASS — the design introduces a single new project (the docs site) with no coupling to existing services beyond the manifest contract and iframe embedding.

## Project Structure

### Documentation (this feature)

```text
specs/016-docusaurus-embedded-docs/
├── plan.md                                    # This file
├── spec.md                                    # Feature specification
├── research.md                                # Phase 0: Technical research findings
├── data-model.md                              # Phase 1: Data model (frontmatter, manifest, postMessage)
├── quickstart.md                              # Phase 1: Developer quickstart guide
├── checklists/
│   └── requirements.md                        # Spec quality checklist
├── contracts/
│   ├── docs-manifest-schema.json              # JSON Schema for docs-manifest.json
│   ├── postmessage-protocol.md                # PostMessage protocol between docs ↔ console
│   └── embed-mode-contract.md                 # Embed mode activation and behavior contract
└── tasks.md                                   # Phase 2 output (NOT created by /speckit.plan)
```

### Source Code (new repository/directory)

```text
botbat-docs/
├── docs/                                      # Documentation content (MDX files)
│   ├── getting-started/
│   │   ├── _category_.json                    # Sidebar metadata: label, position
│   │   └── quickstart.mdx                     # /getting-started/quickstart
│   ├── inbox/
│   │   ├── _category_.json
│   │   └── overview.mdx                       # /inbox/overview
│   ├── contacts/
│   │   ├── _category_.json
│   │   └── segments.mdx                       # /contacts/segments
│   ├── campaigns/
│   │   ├── _category_.json
│   │   └── create.mdx                         # /campaigns/create
│   ├── workflows/
│   │   ├── _category_.json
│   │   └── approvals.mdx                      # /workflows/approvals
│   ├── analytics/
│   │   └── _category_.json
│   ├── settings/
│   │   └── _category_.json
│   ├── integrations/
│   │   └── _category_.json
│   └── developer/
│       └── _category_.json
├── src/
│   ├── css/
│   │   └── custom.css                         # Embed mode styles, theme overrides
│   ├── theme/
│   │   ├── Root.tsx                            # Embed mode detection, data-embed attribute, EmbedContext
│   │   └── Link.tsx                            # Query param preservation on internal links
│   ├── clientModules/
│   │   ├── embedPersist.ts                    # Embed mode persistence fallback (sessionStorage + replaceState)
│   │   └── iframeComm.ts                      # PostMessage communication with console parent
│   └── pages/
│       ├── index.tsx                          # Landing page / Help Center
│       └── 404.tsx                            # Custom 404 with embed mode support
├── plugins/
│   └── manifest-plugin.ts                     # Docusaurus postBuild plugin for manifest generation
├── scripts/
│   └── build-docs-manifest.ts                 # Standalone manifest generation + validation script
├── static/
│   ├── img/                                   # Image placeholders
│   ├── docs-manifest.json                     # Generated manifest (committed for dev use)
│   └── placeholders/
│       └── manifest.md                        # Screenshot placeholder tracking
├── docusaurus.config.ts                       # Main Docusaurus configuration
├── sidebars.ts                                # Sidebar configuration (autogenerated from filesystem)
├── tsconfig.json                              # TypeScript configuration (extends @docusaurus/tsconfig)
├── package.json
└── .gitignore
```

**Structure Decision**: Single project structure — this is a standalone Docusaurus static site with no backend. The `docs/` directory contains MDX content organized by module, `src/` contains theme customizations and client modules, `plugins/` holds the manifest generation plugin, and `scripts/` has the standalone manifest build script. The `static/` directory serves as the output for the generated manifest and image placeholders.

## Key Design Decisions

### 1. Embed Mode Architecture

The embed mode is implemented via three layers:

1. **Root component** (`src/theme/Root.tsx`): Detects `?embed=1` on every route change, sets `data-embed="true"` on `<html>`, and provides `EmbedContext` to child components.
2. **CSS** (`src/css/custom.css`): Hides navbar, footer, breadcrumbs via `html[data-embed='true']` attribute selectors. Pure CSS — no render cost.
3. **Link wrapper** (`src/theme/Link.tsx`): Intercepts all internal links and appends `embed=1` to the URL. External links get `target="_blank"`.

Fallback: A client module (`embedPersist.ts`) uses `sessionStorage` to persist embed state across direct navigations.

### 2. Manifest Generation

Dual approach:
- **Standalone script** (`scripts/build-docs-manifest.ts`): Uses `gray-matter` + `fast-glob` to parse all MDX frontmatter, validates uniqueness of `docId` and `slug`, outputs `static/docs-manifest.json`. Runnable independently.
- **Docusaurus plugin** (`plugins/manifest-plugin.ts`): Runs the same logic in `postBuild` lifecycle to ensure the manifest is always in the build output.

Both fail the build on duplicate `docId` values.

### 3. Console Integration

The console consumes docs via two mechanisms:
- **Manifest**: Fetched from `docs.botbat.io/docs-manifest.json` for search autocomplete and help button routing.
- **iframe**: Loads `docs.botbat.io/{slug}?embed=1` in a panel. Communication via `postMessage` (see `contracts/postmessage-protocol.md`).

CSP headers (`frame-ancestors`) configured at the deployment level to allow framing only from `console.botbat.io`.

### 4. Content Structure Enforcement

Content sections ("What it is", "When to use", "Steps", "Common pitfalls", "Screenshot checklist") are enforced by convention via a doc page template. Build-time validation of frontmatter fields (`docId`, `slug`, `module`, `keywords`) is handled by Docusaurus's `parseFrontMatter` hook in `docusaurus.config.ts`.

### 5. Search

Local search via `@easyops-cn/docusaurus-search-local` (Lunr.js engine). Works only on built site. Search UI hidden in embed mode via CSS. Algolia can be added later without structural changes.

## Complexity Tracking

No constitution violations to track. The feature is a single new project with clearly bounded scope.
