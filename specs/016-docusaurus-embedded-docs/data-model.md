# Data Model: BotBat Docs as Standalone + In-App Embedded Docs

**Feature Branch**: `016-docusaurus-embedded-docs`  
**Date**: 2026-02-11

## Overview

This feature is a static documentation site — there is no traditional database or runtime data persistence. The "data model" consists of:

1. **MDX frontmatter schema** — the structured metadata on every doc page
2. **Docs manifest schema** — the generated JSON contract consumed by the console
3. **Sidebar category metadata** — the `_category_.json` files for navigation
4. **PostMessage protocol** — the message schema for iframe communication

---

## Entity: Doc Page Frontmatter

Every `.mdx` file in the `docs/` directory MUST include this frontmatter:

```yaml
---
title: string              # Required. Page title, displayed in nav and <title> tag.
slug: string               # Required. Absolute path (leading /), kebab-case, module-grouped.
                           # Example: /inbox/overview
docId: string              # Required. Stable identifier, dot-notation.
                           # Example: inbox.overview
                           # Must be unique across all pages.
description: string        # Optional. SEO meta description. Auto-generated from title if omitted.
keywords: string[]         # Required. Array of search keywords for manifest and SEO.
                           # Example: [inbox, conversation, thread]
module: string             # Required. Module grouping name.
                           # Allowed values: getting-started, inbox, contacts, campaigns,
                           # workflows, analytics, settings, integrations, developer
sidebar_position: number   # Optional. Controls ordering within sidebar category.
---
```

### Validation Rules

| Field | Type | Required | Validation |
| ----- | ---- | -------- | ---------- |
| `title` | string | Yes | Non-empty, max 100 chars |
| `slug` | string | Yes | Must start with `/`, kebab-case, module prefix matches `module` field |
| `docId` | string | Yes | Dot-notation (`module.page`), globally unique |
| `description` | string | No | Max 160 chars (SEO best practice) |
| `keywords` | string[] | Yes | At least 1 keyword, lowercase |
| `module` | string | Yes | Must be one of the allowed module values |
| `sidebar_position` | number | No | Positive integer |

### Uniqueness Constraints

- `slug` — globally unique across all doc pages
- `docId` — globally unique across all doc pages
- Both validated at build time by the manifest generation script

---

## Entity: Docs Manifest Entry

The `docs-manifest.json` file is an array of these entries:

```typescript
interface DocsManifestEntry {
  /** Stable doc identifier (from frontmatter docId). Example: "inbox.overview" */
  docId: string;

  /** Page title (from frontmatter title). Example: "Inbox Overview" */
  title: string;

  /** URL slug (from frontmatter slug). Example: "/inbox/overview" */
  slug: string;

  /** Module grouping (from frontmatter module). Example: "Inbox" */
  module: string;

  /** Search keywords (from frontmatter keywords). Example: ["inbox", "conversation"] */
  keywords: string[];

  /** SEO description (from frontmatter description or auto-generated). */
  description: string;
}
```

### Example Manifest

```json
[
  {
    "docId": "getting-started.quickstart",
    "title": "Quickstart Guide",
    "slug": "/getting-started/quickstart",
    "module": "Getting Started",
    "keywords": ["quickstart", "setup", "onboarding", "first steps"],
    "description": "Get started with BotBat in under 5 minutes."
  },
  {
    "docId": "inbox.overview",
    "title": "Inbox Overview",
    "slug": "/inbox/overview",
    "module": "Inbox",
    "keywords": ["inbox", "conversation", "thread", "messaging"],
    "description": "Learn how the BotBat inbox works for managing conversations."
  }
]
```

### Manifest Constraints

- Every doc page with valid frontmatter MUST appear in the manifest
- No stale entries (pages that no longer exist MUST NOT appear)
- `docId` values MUST be unique — duplicate detection fails the build
- Generated at build time, placed in `static/docs-manifest.json` (copied to build output root)

---

## Entity: Sidebar Category Metadata

Each module directory contains a `_category_.json` file:

```json
{
  "label": "Inbox",
  "position": 2,
  "collapsed": false,
  "collapsible": true,
  "link": {
    "type": "generated-index",
    "description": "Everything about the BotBat inbox."
  }
}
```

### Fields

| Field | Type | Description |
| ----- | ---- | ----------- |
| `label` | string | Display name in sidebar |
| `position` | number | Order in sidebar (lower = higher) |
| `collapsed` | boolean | Whether category starts collapsed |
| `collapsible` | boolean | Whether category can be collapsed |
| `link` | object | Optional link config for category page |

---

## Entity: PostMessage Protocol

Messages exchanged between the docs iframe and the console parent window.

### Docs → Console Messages

```typescript
interface DocsMessage {
  source: 'botbat-docs';
  type: 'docs-ready' | 'route-change' | 'not-found';
  payload: DocsReadyPayload | RouteChangePayload | NotFoundPayload;
}

interface DocsReadyPayload {
  path: string;           // Current page path
}

interface RouteChangePayload {
  path: string;           // New page path
  title: string;          // New page title
}

interface NotFoundPayload {
  path: string;           // Requested path that was not found
}
```

### Console → Docs Messages

```typescript
interface ConsoleMessage {
  source: 'botbat-console';
  type: 'navigate' | 'get-current-path';
  payload: NavigatePayload | Record<string, never>;
}

interface NavigatePayload {
  path: string;           // Path to navigate to
}
```

### Security Rules

- Origin validation: docs only accepts messages from `https://console.botbat.io`
- Origin validation: console only accepts messages from `https://docs.botbat.io`
- All messages include a `source` field for identification
- Unknown message types are silently ignored

---

## Entity: Doc Page Content Structure

Every doc page MUST follow this content template (after frontmatter):

```markdown
## What it is
[Brief description of the feature/concept]

## When to use
[Scenarios and use cases]

## Steps
[Step-by-step instructions with numbered lists]

## Common pitfalls
[Known issues, mistakes to avoid, troubleshooting tips]

## In-app help hooks (internal)
- Suggested console entry points: [where in the console this page is linked]
- Related features: [other features that relate to this page]
- Permissions needed: `permission:action`

## Screenshot checklist

| # | Screenshot | UI State | Capture Instructions |
|---|-----------|----------|---------------------|
| 1 | [description] | [required state] | [how to capture] |
```

### Validation (Convention-based)

- "What it is", "When to use", "Steps", "Common pitfalls" sections are mandatory
- "Screenshot checklist" table is mandatory (even if empty with placeholder rows)
- "In-app help hooks" section is optional
- Validation is by authoring convention initially; build-time validation can be added later
