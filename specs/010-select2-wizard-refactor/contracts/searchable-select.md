# Component Contract: SearchableSelect

**Location**: `botbat-console/src/components/ui/searchable-select.tsx`
**Type**: React component (controlled)

## Public API

### Props

```typescript
interface SearchableSelectOption<T = string> {
  value: T;
  label: string;
  disabled?: boolean;
  metadata?: Record<string, unknown>;
}

interface SearchableSelectProps<T = string> {
  // Required
  options: SearchableSelectOption<T>[];
  value: T | null;
  onChange: (value: T | null) => void;

  // Optional — display
  placeholder?: string;           // Default: "Select..."
  emptyMessage?: string;          // Default: "No results found"
  className?: string;

  // Optional — states
  disabled?: boolean;             // Default: false
  loading?: boolean;              // Default: false
  error?: string | null;          // Default: null

  // Optional — customization
  renderOption?: (option: SearchableSelectOption<T>, isSelected: boolean) => React.ReactNode;
  renderValue?: (option: SearchableSelectOption<T>) => React.ReactNode;
  footerAction?: React.ReactNode;
  onRetry?: () => void;

  // Optional — behavior
  debounceMs?: number;            // Default: 300
  filterFn?: (option: SearchableSelectOption<T>, query: string) => boolean;
}
```

### Exports

```typescript
export { SearchableSelect, SearchableSelectOption, SearchableSelectProps };
```

## Behavior Contract

### Opening/Closing
- **Open**: Click trigger OR press Enter/Space when trigger is focused
- **Close**: Click outside, press Escape, select an option, press Tab
- **Search input**: Auto-focused when dropdown opens

### Search
- Filters options in real-time with debounced input (default 300ms)
- Default filter: case-insensitive substring match on `option.label`
- Custom filter via `filterFn` prop overrides default behavior
- Search query cleared when dropdown closes

### Selection
- Click an option to select it
- Keyboard: Arrow Up/Down to navigate, Enter to select highlighted
- Selected option shown in trigger via `renderValue` (or plain label text)
- `onChange(null)` never called by the component (no built-in clear)

### Keyboard Navigation
| Key | Action |
|-----|--------|
| Enter / Space | Open dropdown (when trigger focused) |
| Escape | Close dropdown |
| Arrow Down | Move highlight to next option |
| Arrow Up | Move highlight to previous option |
| Enter | Select highlighted option |
| Tab | Close dropdown |

### States

| State | Trigger Appearance | Dropdown Appearance |
|-------|-------------------|---------------------|
| Default (no selection) | Placeholder text, muted color | — |
| Selected | Selected option label (or custom `renderValue`) | — |
| Disabled | Grayed out, cursor-not-allowed | Cannot open |
| Loading | — | Spinner + "Loading..." in dropdown |
| Error | — | Error message + Retry button (if `onRetry` provided) |
| Empty (no matches) | — | `emptyMessage` text |

### Portal Rendering
- Dropdown rendered via `ReactDOM.createPortal()` to `document.body`
- Position calculated from trigger's `getBoundingClientRect()`
- Dropdown opens below trigger by default; opens above if insufficient space below

### Accessibility
- Trigger: `role="combobox"`, `aria-expanded`, `aria-haspopup="listbox"`
- Search input: `role="searchbox"`, `aria-label="Search options"`
- Dropdown list: `role="listbox"`
- Each option: `role="option"`, `aria-selected`, `aria-disabled`
- Active descendant tracking for keyboard navigation

## Usage Examples

### Basic Usage
```tsx
<SearchableSelect
  options={[
    { value: "1", label: "Option 1" },
    { value: "2", label: "Option 2" },
  ]}
  value={selectedValue}
  onChange={setSelectedValue}
  placeholder="Select an option"
/>
```

### With Custom Rendering (Template Selector)
```tsx
<SearchableSelect
  options={templates.map(t => ({
    value: t.id,
    label: t.name,
    metadata: { channelType: t.channelType, category: t.category, content: t.content },
  }))}
  value={selectedTemplateId}
  onChange={setSelectedTemplateId}
  placeholder="Search templates..."
  renderOption={(option) => (
    <div className="flex items-center gap-2">
      <span>{option.label}</span>
      <Badge>{option.metadata?.channelType}</Badge>
    </div>
  )}
  renderValue={(option) => (
    <div className="flex items-center gap-2">
      <span>{option.label}</span>
      <Badge size="sm">{option.metadata?.channelType}</Badge>
    </div>
  )}
  filterFn={(option, query) => {
    const q = query.toLowerCase();
    return option.label.toLowerCase().includes(q)
      || (option.metadata?.category as string)?.toLowerCase().includes(q)
      || (option.metadata?.content as string)?.toLowerCase().includes(q);
  }}
  footerAction={
    <button onClick={() => window.open("/templates/create", "_blank")}>
      + Create Template
    </button>
  }
  loading={isLoadingTemplates}
  error={templateError}
  onRetry={refetchTemplates}
/>
```

### With Workflow Selector (Optional Selection)
```tsx
<SearchableSelect
  options={activeWorkflows.map(w => ({
    value: w.id,
    label: w.name,
    metadata: { description: w.description, status: w.status },
  }))}
  value={selectedWorkflowId}
  onChange={setSelectedWorkflowId}
  placeholder="Select workflow (optional)"
  renderOption={(option) => (
    <div>
      <div className="font-medium">{option.label}</div>
      <div className="text-xs text-gray-500">{option.metadata?.description}</div>
    </div>
  )}
  emptyMessage="No active workflows found"
/>
```
