# Quickstart: shadcn/ui Component Migration

**Feature**: Frontend Module Spec Pattern & shadcn/ui Migration  
**Date**: 2026-01-31  
**Scope**: botbat-console project only

## Overview

This guide explains how to migrate components to shadcn/ui in the botbat-console project. The migration uses an adapter pattern that preserves existing APIs while switching to shadcn/ui implementations.

---

## Prerequisites

Ensure you're in the botbat-console directory:

```bash
cd /home/turbo/Documents/botbat/platform/botbat-console
```

Verify shadcn/ui is configured:

```bash
# Check components.json exists
cat components.json
```

---

## Migration Steps (Per Component)

### Step 1: Install shadcn/ui Component

```bash
# Example: Install Button
npx shadcn@latest add button

# This creates: src/components/ui/button.tsx
```

### Step 2: Rename Existing Component

```bash
# Backup existing component
mv src/components/ui/Button.tsx src/components/ui/Button.legacy.tsx
```

### Step 3: Extend shadcn/ui Component with Custom Variants

Edit the newly created shadcn/ui component to include existing variants:

```typescript
// src/components/ui/button.tsx

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        // shadcn/ui defaults
        default: "bg-primary-600 text-white shadow-button hover:bg-primary-700",
        destructive: "bg-error-600 text-white shadow-button hover:bg-error-700",
        outline: "border border-primary-600 text-primary-600 bg-transparent hover:bg-primary-50",
        secondary: "bg-gray-100 text-gray-900 border border-gray-300 hover:bg-gray-200",
        ghost: "text-gray-700 bg-transparent hover:bg-gray-100",
        link: "text-primary-600 underline-offset-4 hover:underline",
        // Custom extensions (from existing Button.tsx)
        primary: "bg-primary-600 text-white shadow-button hover:bg-primary-700",
        danger: "bg-error-600 text-white shadow-button hover:bg-error-700",
        success: "bg-success-600 text-white shadow-button hover:bg-success-700",
        warning: "bg-warning-600 text-white shadow-button hover:bg-warning-700",
      },
      size: {
        default: "px-4 py-2 text-sm",
        xs: "px-2 py-1 text-xs",
        sm: "px-3 py-1.5 text-sm",
        md: "px-4 py-2 text-sm",
        lg: "px-6 py-3 text-base",
        xl: "px-8 py-4 text-lg",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading, leftIcon, rightIcon, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    const isDisabled = disabled || loading
    
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={isDisabled}
        {...props}
      >
        {loading && (
          <svg className="mr-2 h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {!loading && leftIcon && <span className="mr-2">{leftIcon}</span>}
        {children}
        {!loading && rightIcon && <span className="ml-2">{rightIcon}</span>}
      </Comp>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
```

### Step 4: Update the Adapter

```typescript
// src/components/ui/adapters/button.tsx

import * as React from 'react';
import { Button as ShadcnButton, ButtonProps as ShadcnButtonProps, buttonVariants } from '../button';

export interface ButtonProps extends ShadcnButtonProps {
  /** @deprecated Use `loading` instead */
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ isLoading, loading, ...props }, ref) => {
    return (
      <ShadcnButton
        ref={ref}
        loading={loading ?? isLoading}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';

export { Button, buttonVariants };
```

### Step 5: Remove Legacy Component

After verifying everything works:

```bash
rm src/components/ui/Button.legacy.tsx
```

---

## Component Migration Checklist

### Button ⬜
```bash
npx shadcn@latest add button
```
- [ ] Install shadcn/ui button
- [ ] Add custom variants (primary, danger, success, warning)
- [ ] Add loading, leftIcon, rightIcon support
- [ ] Update adapter
- [ ] Test all forms using Button

### Card ⬜
```bash
npx shadcn@latest add card
```
- [ ] Install shadcn/ui card
- [ ] Add variant prop (default, outline, filled, elevated)
- [ ] Add padding prop
- [ ] Update adapter
- [ ] Test all card usages

### Input/Textarea/Label ⬜
```bash
npx shadcn@latest add input textarea label
```
- [ ] Install shadcn/ui components
- [ ] Add error variant to Input and Textarea
- [ ] Update adapter
- [ ] Test all forms - verify validation still works

### Badge ⬜
```bash
npx shadcn@latest add badge
```
- [ ] Install shadcn/ui badge
- [ ] Add semantic variants (success, warning, danger, info, gray)
- [ ] Add size prop
- [ ] Test status indicators

### Dialog (for Modal) ⬜
```bash
npx shadcn@latest add dialog
```
- [ ] Install shadcn/ui dialog
- [ ] Create Modal wrapper component
- [ ] Map Modal props to Dialog
- [ ] Test all modals/dialogs

### DropdownMenu (for Dropdown) ⬜
```bash
npx shadcn@latest add dropdown-menu
```
- [ ] Install shadcn/ui dropdown-menu
- [ ] Create Dropdown wrapper component
- [ ] Map placement/align to side/align
- [ ] Test all dropdown menus

### Alert ⬜
```bash
npx shadcn@latest add alert
```
- [ ] Install shadcn/ui alert
- [ ] Verify variants match
- [ ] Test alert displays

---

## Verifying Migration

### 1. Build Check

```bash
npm run build
# Should complete without errors
```

### 2. Type Check

```bash
npm run type-check  # or: npx tsc --noEmit
# Should complete without errors
```

### 3. Visual Inspection

Test these pages after each component migration:
- `/chatbots` - Uses Button, Card, Badge
- `/chatbots/create` - Uses Button, Input, Textarea, Card
- `/workflows` - Uses Table, Button, Badge
- `/templates` - Uses Modal, Dropdown, Input

### 4. Form Validation Test

1. Navigate to any create/edit page
2. Submit with empty required fields
3. Verify error messages display correctly
4. Verify input borders turn red on error

---

## Troubleshooting

### Import Errors

If you see import errors after migration:

```typescript
// Wrong - old path
import { Button } from '../../components/ui/Button';

// Correct - use index or adapters
import { Button } from '../../components';
// or
import { Button } from '../../components/ui/adapters/button';
```

### Missing Variants

If a variant is missing, add it to the CVA definition in the shadcn/ui component:

```typescript
const buttonVariants = cva("...", {
  variants: {
    variant: {
      // Add missing variant here
      myVariant: "bg-custom text-white",
    },
  },
});
```

### Styling Differences

If styles don't match, check:
1. CSS variables in `src/styles/index.css` match component usage
2. Tailwind config includes necessary colors
3. Focus rings use correct color (primary-500)

---

## Files to Update

After migrating each component, update these files:

1. **Component file**: `src/components/ui/{component}.tsx`
2. **Adapter file**: `src/components/ui/adapters/{component}.tsx`
3. **Index exports**: `src/components/index.ts` (if needed)
4. **UI index**: `src/components/ui/index.ts` (if needed)

---

## Don't Migrate These

These components are already compatible or custom:

| Component | Reason |
|-----------|--------|
| `table.tsx` | Already shadcn/ui pattern |
| `select.tsx` | Already Radix-based |
| `tabs.tsx` | Already Radix-based |
| `dialog.tsx` | Already Radix-based |
| `separator.tsx` | Keep as-is |
| `label.tsx` | Keep as-is |
| TipTap editors | Custom business logic |
| Chart components | Custom business logic |
