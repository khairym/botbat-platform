# Data Model: Select2 Wizard Refactor

**Feature**: 010-select2-wizard-refactor
**Date**: 2026-02-06

## Overview

This feature is frontend-only. No database schema changes are required. This document defines the TypeScript interfaces and state shapes used by the new SearchableSelect component and the refactored wizard.

## Entity: SearchableSelectOption

The generic option type used by the SearchableSelect component.

```typescript
interface SearchableSelectOption<T = string> {
  /** Unique value for this option (used as key and selection identifier) */
  value: T;
  /** Display label for the option (used in trigger and as search target) */
  label: string;
  /** Whether this option is disabled/non-selectable */
  disabled?: boolean;
  /** Arbitrary metadata passed to custom renderers */
  metadata?: Record<string, unknown>;
}
```

**Validation Rules**:
- `value` must be unique within the options array
- `label` must be a non-empty string
- `disabled` defaults to `false`

## Entity: SearchableSelectProps

The component's public API contract.

```typescript
interface SearchableSelectProps<T = string> {
  /** Array of options to display */
  options: SearchableSelectOption<T>[];
  /** Currently selected value (controlled) */
  value: T | null;
  /** Callback when selection changes */
  onChange: (value: T | null) => void;
  /** Placeholder text when nothing is selected */
  placeholder?: string;
  /** Whether the component is disabled */
  disabled?: boolean;
  /** Whether the component is in a loading state */
  loading?: boolean;
  /** Error message to display (enables error state) */
  error?: string | null;
  /** Message shown when no options match the search */
  emptyMessage?: string;
  /** Debounce delay for search input in milliseconds */
  debounceMs?: number;
  /** Custom render function for each option in the dropdown */
  renderOption?: (option: SearchableSelectOption<T>, isSelected: boolean) => React.ReactNode;
  /** Custom render function for the selected value in the trigger */
  renderValue?: (option: SearchableSelectOption<T>) => React.ReactNode;
  /** Action element rendered at the bottom of the dropdown (e.g., "Create new" button) */
  footerAction?: React.ReactNode;
  /** Callback when retry is clicked in error state */
  onRetry?: () => void;
  /** Additional CSS class for the trigger element */
  className?: string;
  /** Search filter function override (defaults to case-insensitive label match) */
  filterFn?: (option: SearchableSelectOption<T>, query: string) => boolean;
}
```

## Entity: Channel (existing — used in wizard)

```typescript
interface ChannelConfig {
  id: string;
  name: string;
  channelType: "EMAIL" | "WHATSAPP" | "SMS" | "TELEGRAM" | "MESSENGER" | "INSTAGRAM" | "TWILIO" | "BYOC";
  logo?: string;
  status: "active" | "inactive";
  provider?: string;
  isConfigured: boolean;
}
```

**Used in**: Step 1 channel card grid. Loaded from `channelsStore.allChannels`.

## Entity: Template (existing — used in SearchableSelect)

```typescript
interface Template {
  id: string;
  name: string;
  content: string;
  channelType: string;
  category: string;
  status: string;
  language?: string;
  metaApprovalStatus?: string;  // For WhatsApp templates
  variables?: TemplateVariable[];
  createdAt: string;
  updatedAt: string;
}
```

**Used in**: Step 1 template SearchableSelect. Loaded from `TemplatesService.getTemplates()`.

**Filtering**: When a channel is selected, templates are filtered by `template.channelType === selectedChannel.channelType`.

## Entity: Workflow (existing — used in SearchableSelect)

```typescript
interface Workflow {
  id: string;
  name: string;
  description?: string;
  status: "Active" | "Archived";
  nodesStatus: "Draft" | "Published";
  createdAt: string;
  updatedAt: string;
}
```

**Used in**: Step 1 workflow SearchableSelect. Loaded from `workflowStore.data`.

**Filtering**: Only workflows with `status === "Active"` are shown.

## Entity: CampaignWizardState (refactored)

The in-memory state shape for the wizard. No structural changes to the final payload — only the step ordering changes.

```typescript
interface CampaignWizardState {
  // Step 1: Campaign Setup
  name: string;
  description: string;
  channels: string[];           // Array of selected channel IDs
  templateId: string;           // Selected template ID
  workflowId: string;           // Selected workflow ID (optional)

  // Step 2: Target Audience (unchanged)
  targetAudience: {
    source: "CDP" | "FILE_UPLOAD";
    cdpSegmentId: string;
    uploadKey: string;
    contactCount: number;
    fileConfig?: {
      source: "library";
      fileId: string;
      fileName: string;
      fileSize: number;
      contactCount: number;
      columnMapping?: Record<string, string>;
    };
  };

  // Step 3: Variable Mapping (unchanged, moved from old Step 3)
  channelMappings: ChannelMapping[];

  // Step 4: Launch Mode & Schedule (unchanged)
  schedule: {
    startDate: string;
    startTime: string;
    timezone: string;
  };
  publishImmediately: boolean;
}
```

**State Transitions**:
- Step 1 → Step 2: Requires `channels.length > 0`, `templateId` non-empty, `name` non-empty
- Step 2 → Step 3: Requires audience source configured
- Step 3 → Step 4: Requires required variable mappings filled
- Step 4 → Submit: If scheduled, requires `startDate` and `startTime`

## Relationships

```
Channel (1) ──filters──> Template (many)
  │                         │
  │ selected in Step 1      │ selected in Step 1
  │                         │
  └─── both feed into ──> CampaignWizardState
                              │
                              ├── Workflow (optional, selected in Step 1)
                              ├── TargetAudience (Step 2)
                              ├── VariableMappings (Step 3)
                              └── Schedule (Step 4)
```
