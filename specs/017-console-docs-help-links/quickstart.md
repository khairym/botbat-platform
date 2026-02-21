# Quickstart: Console Documentation Help Links & Help Center Alignment

**Feature**: 017-console-docs-help-links
**Date**: 2026-02-12

## Prerequisites

- botbat-console project set up and running locally
- botbat-docs site built (for docs-manifest.json)
- Node.js and Yarn installed

## Development Setup

```bash
# 1. Ensure you're on the feature branch
cd /home/turbo/Documents/botbat/platform
git checkout 017-console-docs-help-links

# 2. Start botbat-console
cd botbat-console
yarn install
yarn dev

# 3. (Optional) Start botbat-docs locally for embed testing
cd ../botbat-docs
yarn install
yarn start
```

## Key Files to Know

| File | Purpose |
|------|---------|
| `botbat-console/src/components/ui/page-header.tsx` | Target PageHeader component (use this one) |
| `botbat-console/src/components/shared/PageHeader.tsx` | Old PageHeader (migrate away from this) |
| `botbat-console/src/config/docs-mapping.ts` | Route-to-docs slug mapping |
| `botbat-console/src/config/help-center-config.ts` | NEW: Help Center curated sections |
| `botbat-console/src/contexts/DocsDrawerContext.tsx` | Drawer state management |
| `botbat-console/src/components/docs/DocsDrawer.tsx` | Iframe drawer component |
| `botbat-docs/static/docs-manifest.json` | Documentation manifest (59 entries) |

## How to Migrate a Page (Category A — Old PageHeader)

**Before** (typical page using old shared/PageHeader):
```tsx
import { PageHeader } from "@/components/shared/PageHeader";
import { Megaphone } from "lucide-react";

export default function CampaignsPage() {
  return (
    <div>
      <PageHeader
        title="Campaigns"
        description="Manage your marketing campaigns"
        icon={Megaphone}
        actions={<Button>Create Campaign</Button>}
      />
      {/* page content */}
    </div>
  );
}
```

**After** (migrated to docs-integrated ui/page-header):
```tsx
import { PageHeader } from "@/components/ui/page-header";
import { Megaphone } from "lucide-react";

export default function CampaignsPage() {
  return (
    <div>
      <PageHeader
        title="Campaigns"
        description="Manage your marketing campaigns"
        icon={Megaphone}
        actions={<Button>Create Campaign</Button>}
      />
      {/* page content — help button auto-appears based on route */}
    </div>
  );
}
```

The key change is the import path. The `ui/page-header` component auto-detects the docs slug from the current route via `getDocsSlugForPath()`. No `docsSlug` prop needed unless the auto-detection picks the wrong doc.

## How to Add Help to a Full-Screen Page (Category B)

For pages like conversations or workflow studio that can't use PageHeader:

```tsx
import { useDocsDrawer } from "@/contexts/DocsDrawerContext";
import { HelpCircle } from "lucide-react";

function ConversationToolbar() {
  const { openDocs } = useDocsDrawer();

  return (
    <div className="toolbar">
      {/* existing toolbar items */}
      <button
        onClick={() => openDocs("/inbox/conversations")}
        title="Help"
        className="p-1.5 rounded hover:bg-gray-100"
      >
        <HelpCircle size={16} />
      </button>
    </div>
  );
}
```

## How to Add a Help Center Section

Edit `src/config/help-center-config.ts`:

```typescript
{
  id: "campaigns",
  title: "Campaigns",
  description: "Create and manage marketing campaigns across channels",
  iconName: "megaphone",
  featured: [
    { slug: "/campaigns/overview", description: "Learn the basics of campaign management" },
    { slug: "/campaigns/create", description: "Step-by-step guide to creating a campaign" },
    { slug: "/campaigns/analytics", description: "Understand your campaign performance metrics" },
  ],
}
```

## How to Verify a Mapping

```bash
# Run the validation script
cd botbat-console
npx ts-node scripts/validate-docs-mapping.ts

# Expected output:
# ✓ 86 mappings checked
# ✓ 84 valid, 2 removed (help routes)
# ✗ 0 broken references
# ✗ 0 unmapped routes
```

## Quick Verification Checklist

After making changes:

1. Navigate to the modified page in the console
2. Verify the help button (book icon) appears in the page header
3. Click it — the docs drawer should open on the right
4. Verify the loaded documentation is relevant to the current page
5. Close the drawer (ESC or X button)
6. Navigate to `/help-center` — verify the Help Center page loads with module sections
7. Try the search — type a keyword and verify results appear from the full manifest
