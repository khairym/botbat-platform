# Quickstart: Campaign Cloning

**Feature**: 011-campaign-cloning  
**Date**: 2026-02-07

## Overview

Campaign cloning allows users to duplicate an existing campaign's configuration into a new DRAFT campaign, pre-populated in the edit wizard for quick customization and re-launch.

## Implementation Scope

### Files to Create
- None (no new pages or components needed)

### Files to Modify

| File | Change |
|------|--------|
| `botbat-console/src/services/campaigns.service.ts` | Add `cloneCampaign(id)` method |
| `botbat-console/src/pages/campaigns/[id].tsx` | Add Clone button + confirmation modal |
| `botbat-console/src/pages/campaigns/index.tsx` | Add Clone option to actions dropdown |
| `botbat-console/public/locales/en/campaigns.json` | Add translation keys for clone UI |
| `botbat-console/public/locales/ar/campaigns.json` | Add Arabic translations for clone UI |

### Backend Dependency
- `POST /campaigns/:id/clone` endpoint must exist (or be created in `botbat-apis`)

## Verification Steps

### Step 1: Clone from Detail Page
1. Navigate to any campaign's detail page
2. Click the Actions dropdown
3. Click "Clone"
4. Confirm in the dialog
5. Verify: redirected to edit wizard with all fields pre-populated
6. Verify: campaign name shows "(Copy)" suffix
7. Verify: no schedule is set (defaults to Draft mode)

### Step 2: Clone from List Page
1. Navigate to the campaigns list
2. Click the three-dot menu on any campaign row
3. Click "Clone"
4. Confirm in the dialog
5. Verify: same behavior as Step 1

### Step 3: Resource Validation
1. Clone a campaign whose template has been deleted
2. Verify: clone is created with empty template field
3. Verify: warning notification appears about missing template

### Step 4: Name Disambiguation
1. Clone a campaign named "Test Campaign"
2. Verify: clone is named "Test Campaign (Copy)"
3. Clone the same campaign again
4. Verify: second clone is named "Test Campaign (Copy 2)"

### Step 5: Rapid Click Prevention
1. Click "Clone" and rapidly click "Confirm" multiple times
2. Verify: only one clone is created

## Common Issues

| Issue | Solution |
|-------|----------|
| Clone button not appearing | Check that `can("create", "campaign")` permission is granted |
| 404 on clone API call | Ensure backend `/campaigns/:id/clone` endpoint is deployed |
| Template missing after clone | Expected behavior — template was deleted since original campaign |
| Edit wizard shows empty fields | Check that the edit page's `loadCampaignData` function handles the clone's data shape correctly |
| "(Copy)" name not unique | Backend should handle disambiguation — check server logs |

## Translation Keys Required

```json
{
  "common": {
    "clone-campaign": "Clone Campaign",
    "clone-campaign-confirm-title": "Clone Campaign",
    "clone-campaign-confirm-message": "Create a copy of \"{{name}}\"? The clone will be saved as a draft.",
    "clone-campaign-confirm-button": "Clone",
    "clone-campaign-success": "Campaign cloned successfully",
    "clone-campaign-error": "Failed to clone campaign. Please try again.",
    "clone-campaign-warning-template": "The original template is no longer available. Please select a new template.",
    "clone-campaign-warning-workflow": "The original workflow is no longer available. Please select a new workflow.",
    "clone-campaign-warning-channel": "Channel \"{{channel}}\" has been deactivated and was removed from the clone."
  }
}
```
