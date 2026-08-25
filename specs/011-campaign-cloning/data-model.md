# Data Model: Campaign Cloning

**Feature**: 011-campaign-cloning  
**Date**: 2026-02-07

## Entities

### Campaign (existing — no schema changes)

The clone feature does not introduce new database tables or columns. A cloned campaign is a standard `Campaign` entity created with `status: "DRAFT"` and configuration copied from the source.

**Fields copied from source to clone:**

| Field | Copied? | Notes |
|-------|---------|-------|
| `name` | Yes (modified) | Appended with " (Copy)", " (Copy 2)", etc. |
| `description` | Yes | Verbatim copy |
| `templateId` | Yes (validated) | Cleared if template no longer exists |
| `workflowId` | Yes (validated) | Cleared if workflow no longer exists |
| `channels` | Yes (validated) | Deactivated channels removed |
| `channelMappings` | Yes | Verbatim copy of all variable mappings |
| `targetAudience.source` | Yes | "CDP" or "FILE_UPLOAD" |
| `targetAudience.cdpSegmentId` | Yes | May be stale if segment deleted |
| `targetAudience.uploadKey` | Yes | May be stale if file expired |

**Fields NOT copied (set to defaults):**

| Field | Default Value | Reason |
|-------|---------------|--------|
| `id` | New UUID | New entity |
| `status` | `"DRAFT"` | Clone always starts as draft |
| `schedule` | `null` | User must explicitly schedule |
| `progress` | All zeros | No delivery history |
| `createdAt` | Current timestamp | New entity |
| `updatedAt` | Current timestamp | New entity |
| `createdBy` | Current user | Attribution to clone creator |
| `pausedReason` | `null` | Not applicable for drafts |

## API Response Extension

### CloneCampaignResponse

Extends the standard `Campaign` response with an optional warnings array:

```typescript
interface CloneCampaignResponse {
  campaign: Campaign;       // The newly created clone
  warnings?: string[];      // Resource validation warnings
  sourceId: string;         // ID of the campaign that was cloned
}
```

**Warning messages:**
- `"Template '{name}' is no longer available. Please select a new template."`
- `"Workflow '{name}' is no longer available. Please select a new workflow."`
- `"Channel '{name}' has been deactivated and was removed from the clone."`

## State Transitions

```
Source Campaign (any status) --[clone]--> New Campaign (DRAFT)
```

The source campaign is read-only during the clone operation. No state change occurs on the source.

The cloned campaign follows the standard campaign lifecycle from DRAFT:
```
DRAFT → SCHEDULED → ACTIVE → COMPLETED
                  ↘ PAUSED → ACTIVE
                           ↘ STOPPED
                  ↘ FAILED
                  ↘ STOPPED
```
