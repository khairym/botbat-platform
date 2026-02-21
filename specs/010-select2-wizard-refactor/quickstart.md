# Quickstart: Select2 Wizard Refactor

**Feature**: 010-select2-wizard-refactor
**Date**: 2026-02-06

## Prerequisites

- Node.js 18+
- botbat-console dependencies installed (`npm install` in `botbat-console/`)
- Development server running (`npm run dev` in `botbat-console/`)
- Backend API running (botbat-apis) for template/workflow/channel data

## Quick Verification Steps

### 1. SearchableSelect Component

After creating `src/components/ui/searchable-select.tsx`:

```tsx
// Quick test: Import in any page and render with mock data
import { SearchableSelect } from "@/components/ui/searchable-select";

const options = [
  { value: "1", label: "Alpha" },
  { value: "2", label: "Beta" },
  { value: "3", label: "Gamma" },
];

// In component:
const [value, setValue] = useState<string | null>(null);

<SearchableSelect
  options={options}
  value={value}
  onChange={setValue}
  placeholder="Pick one..."
/>
```

**Verify**:
- [ ] Clicking trigger opens dropdown with search input focused
- [ ] Typing filters options in real-time
- [ ] Clicking an option selects it and closes dropdown
- [ ] Escape closes dropdown
- [ ] Arrow keys navigate options, Enter selects
- [ ] Click outside closes dropdown

### 2. Campaign Wizard — New Step Flow

Navigate to `/campaigns/create`:

**Step 1 — Campaign Setup**:
- [ ] Channel card grid appears first
- [ ] Selecting a channel shows template dropdown (filtered by channel type)
- [ ] Template SearchableSelect shows only matching templates
- [ ] Changing channel clears template selection
- [ ] Workflow SearchableSelect shows only active workflows
- [ ] Name and Description fields appear below selectors
- [ ] "Next" validates: channel required, template required, name required

**Step 2 — Target Audience** (unchanged):
- [ ] CDP segments and file upload work as before

**Step 3 — Variable Mapping** (simplified):
- [ ] Shows variable mapping for selected channels (channels already selected in Step 1)
- [ ] No channel selection UI here anymore

**Step 4 — Launch** (unchanged):
- [ ] Draft / Fire Now / Schedule options work as before
- [ ] Campaign submits successfully with correct payload

### 3. Edit Mode

Navigate to an existing campaign's detail page and click Edit:

- [ ] Wizard pre-populates all fields including channel, template, workflow
- [ ] Step flow works correctly in edit mode
- [ ] Saving changes works (update API call succeeds)

### 4. Edge Cases

- [ ] Organization with 1 channel: auto-selects it
- [ ] No templates for selected channel: empty state with "Create Template" link
- [ ] No active workflows: empty state message
- [ ] Template loading failure: error state with retry button
- [ ] 50+ templates: search narrows results, dropdown scrolls smoothly

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `src/components/ui/searchable-select.tsx` | CREATE | New reusable SearchableSelect component |
| `src/pages/campaigns/create.tsx` | MODIFY | Refactor wizard steps, integrate SearchableSelect |

## Common Issues

**Templates not filtering by channel**: Ensure `channelType` field on templates matches the channel's `channelType` property (e.g., "EMAIL" vs "email" — check case sensitivity).

**Dropdown clipped by parent**: The SearchableSelect uses `createPortal` to render in `document.body`. If dropdown isn't appearing, check that the portal mount point exists.

**MobX data not loaded**: Ensure `channelsStore.fetchAllChannels()` and `workflowStore.fetchData()` are called before the wizard renders. The wizard's `useEffect` should handle initial data loading.
