# Quickstart: BotBat Docs Site

**Feature Branch**: `016-docusaurus-embedded-docs`  
**Date**: 2026-02-11

## Prerequisites

- Node.js 18+ (LTS recommended)
- npm 9+

## Setup

```bash
# Navigate to the docs directory
cd botbat-docs

# Install dependencies
npm install

# Start development server
npm run start
```

The site opens at `http://localhost:3000`.

## Key Commands

| Command | Description |
| ------- | ----------- |
| `npm run start` | Start dev server with hot reload |
| `npm run build` | Production build (generates manifest) |
| `npm run serve` | Serve production build locally |
| `npm run generate-manifest` | Generate docs-manifest.json only |

## Test Embed Mode

Open any page with `?embed=1`:

```
http://localhost:3000/inbox/overview?embed=1
```

The navbar and footer should be hidden.

## Add a New Doc Page

1. Create a new `.mdx` file in the appropriate module directory:

```bash
docs/
  inbox/
    overview.mdx        # existing
    conversations.mdx   # new page
```

2. Add required frontmatter:

```yaml
---
title: Managing Conversations
slug: /inbox/conversations
docId: inbox.conversations
keywords: [inbox, conversations, messaging, threads]
module: inbox
sidebar_position: 2
---
```

3. Add required content sections:

```markdown
## What it is
[Description]

## When to use
[Use cases]

## Steps
1. Step one
2. Step two

## Common pitfalls
- Pitfall one
- Pitfall two

## In-app help hooks (internal)
- Suggested console entry points: Inbox page → Conversations tab → Help icon
- Related features: Conversation routing, Agent assignment
- Permissions needed: `inbox:read`

## Screenshot checklist

| # | Screenshot | UI State | Capture Instructions |
|---|-----------|----------|---------------------|
| 1 | Conversations list | Inbox open, 3+ conversations visible | Navigate to Inbox, ensure test data exists |
```

4. Run the build to validate and generate the manifest:

```bash
npm run build
```

5. Verify your page appears in `static/docs-manifest.json`.

## Project Structure

```
botbat-docs/
├── docs/                          # Documentation content (MDX)
│   ├── getting-started/
│   │   ├── _category_.json
│   │   └── quickstart.mdx
│   ├── inbox/
│   │   ├── _category_.json
│   │   └── overview.mdx
│   ├── contacts/
│   ├── campaigns/
│   └── workflows/
├── src/
│   ├── css/
│   │   └── custom.css             # Embed mode styles + theme customization
│   ├── theme/
│   │   ├── Root.tsx               # Embed mode detection + context
│   │   └── Link.tsx               # Query param preservation on internal links
│   ├── clientModules/
│   │   ├── embedPersist.ts        # Embed mode persistence fallback
│   │   └── iframeComm.ts          # PostMessage communication with console
│   └── pages/
│       └── index.tsx              # Landing page
├── plugins/
│   └── manifest-plugin.ts         # Build-time manifest generation
├── scripts/
│   └── build-docs-manifest.ts     # Standalone manifest generation script
├── static/
│   ├── img/                       # Image placeholders
│   └── docs-manifest.json         # Generated manifest (committed for dev use)
├── docusaurus.config.ts           # Main configuration
├── sidebars.ts                    # Sidebar configuration
├── tsconfig.json
└── package.json
```

## Verify Checklist

After setup, verify:

- [ ] `npm run start` opens the docs site at localhost:3000
- [ ] Sidebar shows module-grouped navigation
- [ ] `?embed=1` hides navbar and footer
- [ ] Internal links in embed mode preserve `?embed=1`
- [ ] `npm run build` succeeds with exit code 0
- [ ] `docs-manifest.json` exists in build output
- [ ] Search works on the built site (`npm run serve`)
