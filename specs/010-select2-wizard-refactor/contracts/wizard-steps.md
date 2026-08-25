# Contract: Campaign Wizard Step Reorganization

**Location**: `botbat-console/src/pages/campaigns/create.tsx`
**Type**: Page component refactor

## Step Definitions

### Before (Current)

| Step | ID | Title | Content |
|------|----|-------|---------|
| 1 | basic-info | Basic Info | Name, Description, Template cards, Workflow cards |
| 2 | audience | Audience | CDP segments / File upload |
| 3 | mapping | Channel & Mapping | Channel card grid, Variable mapping |
| 4 | schedule | Launch | Launch mode (Draft/Fire Now/Schedule) |

### After (New)

| Step | ID | Title | Content |
|------|----|-------|---------|
| 1 | campaign-setup | Campaign Setup | Channel cards, Template SearchableSelect, Workflow SearchableSelect, Name, Description |
| 2 | audience | Target Audience | CDP segments / File upload (unchanged) |
| 3 | mapping | Variable Mapping | Variable mapping only (unchanged logic) |
| 4 | launch | Launch | Launch mode (Draft/Fire Now/Schedule) (unchanged) |

## Step 1 Field Order

1. **Channel Selection** — Card grid (multi-select, existing pattern moved from Step 3)
2. **Template Selection** — SearchableSelect (filtered by selected channel type)
3. **Workflow Selection** — SearchableSelect (optional, shows active workflows only)
4. **Campaign Name** — Text input (required)
5. **Campaign Description** — Textarea (optional)

## Step 1 Validation Rules

| Field | Required | Validation |
|-------|----------|------------|
| Channel | Yes | `channels.length > 0` |
| Template | Yes | `templateId` is non-empty |
| Template (WhatsApp) | Conditional | If WhatsApp, `metaApprovalStatus === "APPROVED"` (warning only, not blocking) |
| Workflow | No | If provided, must be a valid workflow ID |
| Name | Yes | Non-empty string, max 255 chars |
| Description | No | Max 1000 chars |

## Channel → Template Cascade

```
User selects channel(s)
  ↓
Extract channelType from first selected channel
  ↓
Filter templates: template.channelType === selectedChannelType
  ↓
Display filtered templates in SearchableSelect
  ↓
If channel changes:
  → Clear templateId
  → Clear channelMappings (will be re-built in Step 3)
  → Re-filter template list
```

## Auto-Select Behavior

- **Single channel**: If only 1 active channel exists, auto-select it
- **Template**: No auto-select (user must explicitly choose)
- **Workflow**: No auto-select (optional field)

## Data Flow (unchanged backend contract)

The final `CreateCampaignDto` payload structure remains identical:

```typescript
{
  name: string;
  description?: string;
  templateId: string;
  workflowId?: string;          // Optional
  channels: string[];
  targetAudience: { ... };
  channelMappings: ChannelMapping[];
  schedule?: { ... };
  publishImmediately: boolean;
}
```

No backend API changes required.
