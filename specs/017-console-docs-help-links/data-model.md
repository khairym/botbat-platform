# Data Model: Console Documentation Help Links & Help Center Alignment

**Feature**: 017-console-docs-help-links
**Date**: 2026-02-12

## Overview

This feature does not introduce new database entities or persistent storage. All data structures are frontend configuration objects and runtime types. The "data model" consists of TypeScript interfaces for the Help Center configuration and the docs manifest consumption.

---

## Entity 1: Route-to-Docs Mapping Entry

**Source**: `botbat-console/src/config/docs-mapping.ts` (existing)

```typescript
// Existing — no changes to structure, only content updates
type RouteDocsMap = Record<string, string>;
// Key: console route path (e.g., "campaigns", "campaigns/:id/edit")
// Value: docs slug (e.g., "/campaigns/overview", "/campaigns/create")
```

**Validation Rules**:
- Every key must correspond to a registered console route
- Every value must be a valid slug present in the docs manifest
- Keys with `:param` segments are matched via pattern matching at runtime
- No duplicate keys

---

## Entity 2: Docs Manifest Entry

**Source**: `botbat-docs/static/docs-manifest.json` (existing, consumed at runtime)

```typescript
interface DocsManifestEntry {
  docId: string;        // Unique identifier (e.g., "campaigns.overview")
  title: string;        // Display title (e.g., "Campaign Overview")
  slug: string;         // URL path (e.g., "/campaigns/overview")
  module: string;       // Module grouping (e.g., "campaigns")
  keywords: string[];   // Search terms (e.g., ["campaign", "marketing", "send"])
  description?: string; // Brief description for search results
}

type DocsManifest = DocsManifestEntry[];
```

**Validation Rules**:
- `docId` must be unique across all entries
- `slug` must be unique and kebab-case with leading slash
- `module` must be a recognized module name
- `keywords` must be a non-empty array

**Current State**: 59 entries across 18 modules

---

## Entity 3: Help Center Section Configuration

**Source**: `botbat-console/src/config/help-center-config.ts` (new)

```typescript
interface HelpCenterFeaturedLink {
  slug: string;         // Must match a docs manifest slug
  description: string;  // Editorial description of why this article matters
}

interface HelpCenterSection {
  id: string;                    // Unique section identifier (e.g., "getting-started")
  title: string;                 // Display title (e.g., "Getting Started")
  description: string;           // Brief section description
  iconName: string;              // Lucide icon name (e.g., "rocket", "megaphone")
  featured: HelpCenterFeaturedLink[];  // 2-4 curated doc links
}

type HelpCenterConfig = HelpCenterSection[];
```

**Validation Rules**:
- Each `id` must be unique
- Each `featured[].slug` must exist in the docs manifest
- Each section must have 2-4 featured links (per FR-004)
- First section should be "Getting Started" or "Quick Paths" (per FR-005)

**Relationships**:
- `HelpCenterFeaturedLink.slug` → references `DocsManifestEntry.slug`

---

## Entity 4: Help Center Search Result

**Source**: Runtime type (derived from docs manifest filtering)

```typescript
interface HelpCenterSearchResult {
  docId: string;
  title: string;
  slug: string;
  module: string;
  description?: string;
  matchType: "title" | "keyword" | "module";  // How the result was matched
}
```

**Derivation**: Filtered from `DocsManifest` at runtime based on user search query matching against `title`, `keywords`, and `module` fields.

---

## Entity Relationship Diagram

```
┌─────────────────────┐     references     ┌─────────────────────┐
│   RouteDocsMap       │──────────────────→ │  DocsManifestEntry  │
│   (docs-mapping.ts)  │     slug match     │  (docs-manifest.json)│
└─────────────────────┘                     └─────────────────────┘
                                                      ↑
┌─────────────────────┐     references                │
│  HelpCenterSection   │──────────────────────────────┘
│  (help-center-config)│     featured[].slug
└─────────────────────┘

┌─────────────────────┐     filtered from
│ HelpCenterSearchResult│←─────────────────  DocsManifestEntry[]
│  (runtime)            │     client-side
└─────────────────────┘
```

---

## State Transitions

No state machines in this feature. The DocsDrawer has two states (open/closed) managed by the existing `DocsDrawerContext`, with no changes needed.

## Data Volume

- Route-to-docs mappings: ~86 entries (static config)
- Docs manifest: 59 entries (static JSON, ~15KB)
- Help Center sections: 8-10 entries with 2-4 links each (static config)
- No database storage, no API calls for data persistence
