# Research: BotBat Docs as Standalone + In-App Embedded Docs

**Feature Branch**: `016-docusaurus-embedded-docs`  
**Date**: 2026-02-11

## R-001: Embed Mode Detection and HTML Data Attribute

**Decision**: Use a custom `src/theme/Root.tsx` component that reads `?embed=1` from the URL and sets `data-embed="true"` on the `<html>` element.

**Rationale**: Docusaurus v3 has a built-in `docusaurus-data-<key>=<value>` query parameter mechanism, but it requires the longer URL format `?docusaurus-data-embed=true`. The custom Root component supports the shorter `?embed=1` format specified in the feature requirements, which is cleaner for console integration and manual use. The Root component never unmounts across navigations, making it ideal for persistent state. It also provides a React context (`EmbedContext`) that child components can consume for conditional rendering.

**Alternatives considered**:
- Built-in `docusaurus-data-embed=true` query param — zero code, but longer URL, not matching spec requirements
- Client-side module with `onRouteDidUpdate` — works but runs after render, causing a flash

## R-002: Hiding Navbar and Footer in Embed Mode

**Decision**: Use pure CSS selectors targeting `html[data-embed='true']` to hide `.navbar`, `footer.footer`, breadcrumbs, and optionally the TOC sidebar. No JavaScript-based conditional rendering needed.

**Rationale**: Docusaurus v3 provides stable CSS class names (`.navbar`, `footer.footer`, `.theme-doc-toc-desktop`, `.theme-doc-breadcrumbs`, `.main-wrapper`) that can be targeted with CSS attribute selectors. This is the lightest approach with zero rendering overhead — the DOM elements exist but are hidden via `display: none`. CSS is applied instantly during page load after the Root component sets the data attribute.

**Alternatives considered**:
- Theme component swizzling (wrapping Navbar/Footer) — more complex, fragile across upgrades
- Removing components from DOM via conditional rendering — requires swizzling multiple components

## R-003: Preserving `embed=1` Query Parameter on Internal Navigation

**Decision**: Use a custom `src/theme/Link.tsx` wrapper around Docusaurus's `<Link>` component that appends `embed=1` to internal links when embed mode is active. Combine with a `clientModule` fallback that uses `sessionStorage` and `history.replaceState` for edge cases (direct navigation, bookmarks).

**Rationale**: The Link wrapper catches all internal links site-wide — sidebar, breadcrumbs, pagination, and MDX content links. It is the cleanest SPA approach. The client module fallback handles cases where the Link wrapper is bypassed (e.g., browser back/forward, direct URL entry).

**Alternatives considered**:
- Remark/rehype plugin — only affects MDX content links, not sidebar/breadcrumbs/pagination; runs at build time so cannot conditionally apply based on runtime query parameter
- Client module only — uses `history.replaceState` which can cause a brief flash of non-embed mode

## R-004: External Links in Embed Mode

**Decision**: Rely on Docusaurus's default behavior (external links already get `target="_blank" rel="noopener noreferrer"`) and add a client module that enforces this on raw `<a>` tags in MDX content.

**Rationale**: Docusaurus's `<Link>` component already handles external links correctly. The client module catches edge cases where MDX authors use raw HTML `<a>` tags instead of markdown links.

**Alternatives considered**:
- Rehype plugin to add `target="_blank"` at build time — works but applies to all modes, not just embed

## R-005: Local Search Plugin

**Decision**: Use `@easyops-cn/docusaurus-search-local` with Lunr.js engine.

**Rationale**: Most mature local search plugin for Docusaurus v3. Declared as a theme (not plugin), supports English, generates search index at build time, works fully offline. The search bar can be hidden in embed mode via CSS (`html[data-embed='true'] .navbar__search { display: none; }`).

**Alternatives considered**:
- `@cmfcmf/docusaurus-search-local` — v3-native, uses Algolia autocomplete UI, but less community adoption
- `@orama/plugin-docusaurus-v3` — Orama engine with typo tolerance, but heavier bundle
- `docusaurus-lunr-search` — partial v3 support, less actively maintained

## R-006: Docs Manifest Generation

**Decision**: Use a dual approach: (1) a standalone Node.js script (`scripts/build-docs-manifest.ts`) using `gray-matter` + `fast-glob` for development and CI use, and (2) a Docusaurus plugin with `postBuild` hook that generates the manifest as part of the build output.

**Rationale**: The standalone script allows generating the manifest independently (useful for development, CI validation, and pre-build checks). The plugin ensures the manifest is always present in production builds. Both use `gray-matter` for frontmatter parsing — the same library Docusaurus uses internally. The script validates for duplicate `docId` values and fails with a clear error.

**Alternatives considered**:
- Plugin only — manifest not available during development without full build
- Script only — easy to forget running it before build; not integrated into the build pipeline
- Docusaurus internal APIs — complex dependency chains, not designed for standalone use

## R-007: Custom Frontmatter Fields (`docId`, `module`, `keywords`)

**Decision**: Use Docusaurus's native frontmatter support with custom fields. Validate custom fields at build time via `parseFrontMatter` hook in `docusaurus.config.ts`. Access at runtime via `useDoc().frontMatter`.

**Rationale**: Docusaurus's Joi schema uses `.unknown()`, meaning arbitrary frontmatter fields are silently preserved. The `parseFrontMatter` hook provides build-time validation without external tooling. The `keywords` field is actually a built-in Docusaurus field that auto-generates `<meta name="keywords">` tags.

**Alternatives considered**:
- External validation script — additional tooling, not integrated into build
- `sidebar_custom_props` — only accessible in sidebar components, not in page content

## R-008: Slug Strategy and Sidebar Organization

**Decision**: Use explicit absolute slugs (with leading `/`) in frontmatter for all doc pages. Use filesystem-based sidebar organization with `_category_.json` files for module grouping. The `slug` field completely overrides the URL path under the docs `routeBasePath`.

**Rationale**: Absolute slugs ensure URL stability regardless of file reorganization. Filesystem-based sidebar organization is the simplest approach and matches Docusaurus defaults. The `_category_.json` files provide labels and ordering for sidebar categories.

**Alternatives considered**:
- Custom `sidebarItemsGenerator` reading frontmatter `module` field — more complex, harder to maintain
- Manual `sidebars.ts` configuration — more control but requires manual updates for every new page

## R-009: iframe Embedding and CSP Configuration

**Decision**: Configure `Content-Security-Policy: frame-ancestors 'self' https://console.botbat.io` as an HTTP response header on the docs deployment. Use `X-Frame-Options: SAMEORIGIN` as a fallback for legacy browsers.

**Rationale**: `frame-ancestors` is the modern standard supported by all current browsers. It cannot be set via `<meta>` tags — it must be an HTTP header. The `X-Frame-Options: SAMEORIGIN` fallback is safe because browsers that support `frame-ancestors` ignore `X-Frame-Options`. Deployment-specific configuration (Netlify `_headers`, Vercel `vercel.json`, CloudFront response headers policy, or Nginx) will set these headers.

**Alternatives considered**:
- `X-Frame-Options: ALLOW-FROM` — not supported by Chrome or Safari
- No restrictions (allow all framing) — security risk, clickjacking vulnerability

## R-010: Cross-Origin Communication (Parent-Child)

**Decision**: Implement `window.postMessage` communication between the docs iframe and the console parent with strict origin validation. The docs site sends `docs-ready`, `route-change`, and `not-found` events. The console can send `navigate` commands.

**Rationale**: `postMessage` is the standard secure mechanism for cross-origin iframe communication. Strict origin validation prevents message spoofing. The communication protocol enables the console to track which doc page the user is viewing, handle 404s gracefully, and programmatically navigate the docs iframe.

**Alternatives considered**:
- No communication — console cannot track user's position in docs
- Shared cookies/localStorage — not available cross-origin without additional infrastructure

## R-011: Custom 404 Page with Embed Mode

**Decision**: Create a custom `src/pages/404.tsx` that detects embed mode (via query parameter or iframe detection) and renders a minimal layout without navbar/footer. In embed mode, the 404 page sends a `not-found` postMessage to the parent console.

**Rationale**: The embed mode CSS already handles hiding navbar/footer on the 404 page. The postMessage notification allows the console to handle the 404 gracefully (e.g., show a fallback or redirect the user).

**Alternatives considered**:
- Default Docusaurus 404 with CSS-only embed handling — works but console cannot detect the 404 state

## R-012: Docusaurus Project Type and Structure

**Decision**: Use Docusaurus v3+ with TypeScript configuration (`docusaurus.config.ts`, `sidebars.ts`). Project structure follows the spec-defined layout with `docs/`, `src/theme/`, `src/css/`, `scripts/`, `static/`, and `plugins/` directories. Disable blog. Use `@docusaurus/preset-classic`.

**Rationale**: TypeScript configuration provides type safety and autocompletion. The preset-classic includes docs, pages, and theme in a single package. Disabling blog reduces unused code. The structure matches the repo layout specified in the feature requirements.

**Alternatives considered**:
- JavaScript configuration — less type safety
- Custom preset — unnecessary complexity for this use case
