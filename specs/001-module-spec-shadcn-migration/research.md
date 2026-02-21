# Research: shadcn/ui Component Migration

**Feature**: Frontend Module Spec Pattern & shadcn/ui Migration  
**Date**: 2026-01-31  
**Scope**: botbat-console project only

## Executive Summary

This research documents the component-by-component migration strategy from custom CVA-based UI components to shadcn/ui equivalents. All NEEDS CLARIFICATION items have been resolved through codebase analysis.

---

## Component Migration Mapping

### P1: High Priority Components (Core UI)

#### 1. Button Component

**Current Implementation**: `src/components/ui/Button.tsx`
- CVA-based with variants: primary, secondary, outline, ghost, danger, success, warning
- Sizes: xs, sm, md, lg, xl
- Features: loading state (spinner), leftIcon, rightIcon support
- forwardRef enabled

**shadcn/ui Equivalent**: `Button`
- Base variants: default, destructive, outline, secondary, ghost, link
- Sizes: default, sm, lg, icon

**Migration Strategy**:
- Install shadcn/ui Button: `npx shadcn@latest add button`
- Extend with custom variants to match existing API
- Map variants:
  - `primary` → `default`
  - `secondary` → `secondary`
  - `outline` → `outline`
  - `ghost` → `ghost`
  - `danger` → `destructive`
  - `success` → custom (add to variants)
  - `warning` → custom (add to variants)
- Add loading, leftIcon, rightIcon support to shadcn/ui version
- Update adapter at `src/components/ui/adapters/button.tsx`

**Breaking Changes**: None - adapter layer preserves external API

---

#### 2. Card Component

**Current Implementation**: `src/components/ui/Card.tsx`
- CVA-based Card with CardHeader, CardContent, CardFooter, CardTitle, CardDescription
- Variants: default, outline, filled, elevated
- Padding options: none, sm, md, lg

**shadcn/ui Equivalent**: `Card`
- Components: Card, CardHeader, CardContent, CardFooter, CardTitle, CardDescription
- No variant prop (styling via className)

**Migration Strategy**:
- Install shadcn/ui Card: `npx shadcn@latest add card`
- Current implementation already matches shadcn/ui pattern closely
- Preserve variant prop by extending shadcn/ui Card with CVA
- Keep existing exports to avoid breaking imports

**Breaking Changes**: None

---

#### 3. Input Component

**Current Implementation**: `src/components/ui/Input.tsx`
- Input, Textarea, Label components
- CVA variants: default, error
- Standard HTML attributes forwarded

**shadcn/ui Equivalent**: `Input`, `Textarea`, `Label`
- Three separate components
- No variant prop (error styling via className)

**Migration Strategy**:
- Install: `npx shadcn@latest add input textarea label`
- Extend Input with error variant using CVA
- Keep Textarea and Label in same file or split as needed
- Preserve className-based error border styling pattern

**Breaking Changes**: None

---

#### 4. Badge Component

**Current Implementation**: `src/components/ui/Badge.tsx`
- CVA-based with variants: default, secondary, destructive, outline, success, warning, danger, info, gray
- Sizes: sm, md, lg

**shadcn/ui Equivalent**: `Badge`
- Variants: default, secondary, destructive, outline

**Migration Strategy**:
- Install shadcn/ui Badge: `npx shadcn@latest add badge`
- Extend with semantic variants (success, warning, danger, info, gray)
- Add size variants
- Current implementation is nearly shadcn/ui-compatible already

**Breaking Changes**: None

---

#### 5. Modal → Dialog

**Current Implementation**: `src/components/ui/Modal.tsx`
- Custom portal-based modal with useEffect click-outside handling
- Components: Modal, ModalHeader, ModalTitle, ModalDescription, ModalBody, ModalFooter
- Sizes: sm, md, lg, xl, 2xl, full
- Focus trap and Escape key handling

**shadcn/ui Equivalent**: `Dialog`
- Radix-based: Dialog, DialogTrigger, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription, DialogClose
- Built-in accessibility (focus trap, Escape key)

**Migration Strategy**:
- Install shadcn/ui Dialog: `npx shadcn@latest add dialog`
- Create Modal wrapper that maps to Dialog components:
  - `Modal` → `Dialog`
  - `ModalHeader` → `DialogHeader`
  - `ModalTitle` → `DialogTitle`
  - `ModalDescription` → `DialogDescription`
  - `ModalBody` → `DialogContent` (styled)
  - `ModalFooter` → `DialogFooter`
- Add size prop support via className in DialogContent
- Keep Modal exports for backward compatibility

**Breaking Changes**: API structure differs - need adapter

---

#### 6. Dropdown → DropdownMenu

**Current Implementation**: `src/components/ui/Dropdown.tsx`
- Custom portal-based with position calculation
- Components: Dropdown, DropdownItem
- Placement: top, bottom, left, right
- Alignment: start, center, end
- Custom click-outside handling

**shadcn/ui Equivalent**: `DropdownMenu`
- Radix-based: DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, etc.
- Built-in positioning via Radix

**Migration Strategy**:
- Install shadcn/ui DropdownMenu: `npx shadcn@latest add dropdown-menu`
- Create Dropdown wrapper for backward compatibility:
  - `trigger` prop → `DropdownMenuTrigger` child
  - `children` → `DropdownMenuContent` children
  - `DropdownItem` → `DropdownMenuItem`
- Map placement/align to Radix side/align props

**Breaking Changes**: Minor - trigger/children pattern differs

---

### P2: Medium Priority Components

#### 7. Alert Component

**Current Implementation**: `src/components/ui/Alert.tsx`
- AlertTitle, AlertDescription
- Variants: default, destructive

**shadcn/ui Equivalent**: `Alert`
- Components: Alert, AlertTitle, AlertDescription
- Variants: default, destructive

**Migration Strategy**:
- Install: `npx shadcn@latest add alert`
- Nearly identical API - direct replacement possible

**Breaking Changes**: None

---

#### 8. Table Component

**Current Implementation**: `src/components/ui/table.tsx`
- Already follows shadcn/ui pattern exactly
- Components: Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableFooter, TableCaption

**Status**: **No migration needed** - already compatible

---

#### 9. Select Component

**Current Implementation**: `src/components/ui/select.tsx`
- Already Radix-based (@radix-ui/react-select)
- Full component set: Select, SelectTrigger, SelectContent, SelectItem, etc.

**Status**: **No migration needed** - already Radix-based

---

#### 10. Tabs Component

**Current Implementation**: `src/components/ui/tabs.tsx`
- Already Radix-based (@radix-ui/react-tabs)
- Components: Tabs, TabsList, TabsTrigger, TabsContent

**Status**: **No migration needed** - already Radix-based

---

### P3: Components to Extract from AdvancedComponents.tsx

The file `src/components/ui/AdvancedComponents.tsx` (37KB) contains multiple components that should be extracted:

| Component | Action | shadcn/ui Equivalent |
|-----------|--------|---------------------|
| Switch | Extract, replace | `npx shadcn@latest add switch` |
| Checkbox | Extract, replace | `npx shadcn@latest add checkbox` |
| Radio | Extract, replace | `npx shadcn@latest add radio-group` |
| Tooltip | Extract, replace | `npx shadcn@latest add tooltip` |
| Progress | Extract, replace | `npx shadcn@latest add progress` |
| Collapse | Extract, replace | `npx shadcn@latest add collapsible` |
| Steps | Keep custom | No equivalent |
| Segmented | Keep custom | No equivalent |
| Drawer | Keep custom or use `npx shadcn@latest add drawer` |
| Popconfirm | Keep custom | Use AlertDialog pattern |
| Space | Remove (use Tailwind gap) | N/A |
| Typography | Keep custom | No equivalent |
| TimePicker | Keep custom | No equivalent |
| DatePicker | Keep custom | `npx shadcn@latest add calendar` + custom |
| List | Keep custom | No equivalent |
| Upload | Keep custom | No equivalent |

---

## Decisions & Rationale

### Decision 1: Use Adapter Pattern for Migration

**Decision**: Continue using existing adapter layer at `src/components/ui/adapters/`

**Rationale**: 
- Already exists and is working
- Allows swapping underlying implementation without changing consumers
- Enables incremental migration per-component

**Alternatives Considered**:
- Direct replacement: Rejected - too risky, breaks all imports at once
- Codemod/find-replace: Rejected - misses edge cases, no rollback path

---

### Decision 2: Extend shadcn/ui Components with Custom Variants

**Decision**: After installing shadcn/ui components, extend them with existing CVA variants to maintain API compatibility

**Rationale**:
- Existing code uses variants like `success`, `warning`, `danger`
- shadcn/ui base doesn't include all variants
- CVA extension is the intended pattern for customization

**Alternatives Considered**:
- Rename all variant usages: Rejected - too many changes, high risk
- Create parallel component set: Rejected - code duplication

---

### Decision 3: Keep Modal Wrapper Around Dialog

**Decision**: Create a Modal component that wraps Dialog for backward compatibility

**Rationale**:
- Existing code uses Modal with specific props (isOpen, onClose, size)
- Dialog uses different pattern (open state, compound components)
- Wrapper allows gradual migration

**Alternatives Considered**:
- Force-migrate all Modal usages: Rejected - high effort, risky
- Keep custom Modal: Rejected - misses accessibility benefits

---

### Decision 4: Preserve Form Validation Pattern

**Decision**: Keep existing manual validation pattern (useState for errors, validateForm function)

**Rationale**:
- Pattern is consistent across all forms in the codebase
- Works well with current Input error variant
- No dependency on react-hook-form or Zod currently
- shadcn/ui Input accepts className for error styling

**Alternatives Considered**:
- Migrate to react-hook-form + Zod: Rejected - out of scope, major refactor
- Add form wrapper component: Rejected - would break existing forms

---

### Decision 5: Decompose AdvancedComponents.tsx

**Decision**: Extract each component from AdvancedComponents.tsx into separate files

**Rationale**:
- 37KB file is too large for maintainability
- Each component should be independently importable
- Enables selective shadcn/ui replacement

**Implementation**:
1. Create individual files in `src/components/ui/`
2. Update AdvancedComponents.tsx to re-export from individual files
3. This maintains backward compatibility for existing imports

---

## Installation Commands

```bash
# Core components (P1)
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add input
npx shadcn@latest add textarea
npx shadcn@latest add label
npx shadcn@latest add badge
npx shadcn@latest add dialog
npx shadcn@latest add dropdown-menu

# Secondary components (P2)
npx shadcn@latest add alert

# AdvancedComponents replacements (P3)
npx shadcn@latest add switch
npx shadcn@latest add checkbox
npx shadcn@latest add radio-group
npx shadcn@latest add tooltip
npx shadcn@latest add progress
npx shadcn@latest add collapsible
```

---

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Breaking form bindings | Low | High | Test all forms after each component migration |
| Style inconsistencies | Medium | Low | Use existing CSS variables, test in RTL mode |
| Missing variant support | Low | Medium | Extend components with CVA before updating adapters |
| Build failures | Low | High | Migrate one component at a time, verify build |
| Accessibility regressions | Low | High | shadcn/ui improves accessibility; test with keyboard |

---

## Migration Order (Recommended)

1. **Button** - Most used, establishes pattern
2. **Input/Textarea/Label** - Forms are critical
3. **Card** - Layout component, low risk
4. **Badge** - Simple, already compatible
5. **Dialog** (for Modal) - Complex but well-tested in Radix
6. **DropdownMenu** (for Dropdown) - Replace portal-based with Radix
7. **Alert** - Simple replacement
8. **Extract AdvancedComponents** - Individual components one at a time
