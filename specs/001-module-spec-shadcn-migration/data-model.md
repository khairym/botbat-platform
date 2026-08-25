# Data Model: shadcn/ui Component Migration

**Feature**: Frontend Module Spec Pattern & shadcn/ui Migration  
**Date**: 2026-01-31  
**Scope**: botbat-console project only

## Overview

This document defines the TypeScript interfaces and type definitions for the UI component migration. The goal is to maintain API compatibility while switching to shadcn/ui implementations.

---

## Core Component Interfaces

### Button

```typescript
// src/components/ui/button.tsx (shadcn/ui extended)

import { cva, type VariantProps } from "class-variance-authority"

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
        // Custom extensions (preserve existing API)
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
```

---

### Card

```typescript
// src/components/ui/card.tsx (shadcn/ui extended)

import { cva, type VariantProps } from "class-variance-authority"

const cardVariants = cva(
  "rounded-lg border transition-colors duration-200",
  {
    variants: {
      variant: {
        default: "bg-white border-gray-200",
        outline: "bg-transparent border-gray-200",
        filled: "bg-gray-50 border-gray-200",
        elevated: "bg-white border-gray-200 shadow-lg",
      },
      padding: {
        none: "p-0",
        sm: "p-4",
        md: "p-6",
        lg: "p-8",
      },
    },
    defaultVariants: {
      variant: "default",
      padding: "none", // shadcn/ui default - padding on subcomponents
    },
  }
)

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}
export interface CardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}
export interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {}
```

---

### Input / Textarea / Label

```typescript
// src/components/ui/input.tsx (shadcn/ui extended)

import { cva, type VariantProps } from "class-variance-authority"

const inputVariants = cva(
  "flex w-full rounded-md border bg-white px-3 py-2 text-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "border-gray-300 focus-visible:ring-primary-500",
        error: "border-red-500 focus-visible:ring-red-500",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    VariantProps<typeof inputVariants> {}

const textareaVariants = cva(
  "flex min-h-[80px] w-full rounded-md border bg-white px-3 py-2 text-sm transition-colors placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "border-gray-300 focus-visible:ring-primary-500",
        error: "border-red-500 focus-visible:ring-red-500",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {}

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}
```

---

### Badge

```typescript
// src/components/ui/badge.tsx (shadcn/ui extended)

import { cva, type VariantProps } from "class-variance-authority"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        // shadcn/ui defaults
        default: "border-transparent bg-primary-100 text-primary-800",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        destructive: "border-transparent bg-destructive text-destructive-foreground",
        outline: "text-foreground border-gray-300",
        // Custom semantic variants
        success: "border-transparent bg-success-100 text-success-800",
        warning: "border-transparent bg-warning-100 text-warning-800",
        danger: "border-transparent bg-error-100 text-error-800",
        info: "border-transparent bg-primary-100 text-primary-800",
        gray: "border-transparent bg-gray-100 text-gray-800",
      },
      size: {
        sm: "px-2 py-0.5 text-xs",
        md: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}
```

---

### Dialog (Modal Compatibility Layer)

```typescript
// src/components/ui/dialog.tsx (shadcn/ui - already exists)
// src/components/ui/Modal.tsx (compatibility wrapper)

// Dialog is the base shadcn/ui component (Radix-based)
export interface DialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

// Modal is the backward-compatible wrapper
export interface ModalProps {
  isOpen: boolean
  onClose: () => void
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
  children: React.ReactNode
  className?: string
}

export interface ModalHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface ModalTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}
export interface ModalDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}
export interface ModalBodyProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface ModalFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

// Size mapping for DialogContent
const modalSizeClasses = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  full: "max-w-full mx-4",
}
```

---

### DropdownMenu (Dropdown Compatibility Layer)

```typescript
// src/components/ui/dropdown-menu.tsx (shadcn/ui)
// src/components/ui/Dropdown.tsx (compatibility wrapper)

// shadcn/ui DropdownMenu exports
export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuGroup,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
}

// Backward-compatible Dropdown wrapper
export interface DropdownProps {
  trigger: React.ReactNode
  children: React.ReactNode
  className?: string
  placement?: 'top' | 'bottom' | 'left' | 'right'
  align?: 'start' | 'center' | 'end'
  minWidth?: string
}

export interface DropdownItemProps {
  children: React.ReactNode
  onClick?: () => void
  className?: string
  icon?: React.ReactNode
  disabled?: boolean
}

// Mapping to Radix props
const placementToSide = {
  top: 'top',
  bottom: 'bottom',
  left: 'left',
  right: 'right',
} as const

const alignToAlign = {
  start: 'start',
  center: 'center',
  end: 'end',
} as const
```

---

### Table (Already Compatible)

```typescript
// src/components/ui/table.tsx (already shadcn/ui pattern)

export interface TableProps extends React.HTMLAttributes<HTMLTableElement> {}
export interface TableHeaderProps extends React.HTMLAttributes<HTMLTableSectionElement> {}
export interface TableBodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {}
export interface TableFooterProps extends React.HTMLAttributes<HTMLTableSectionElement> {}
export interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {}
export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {}
export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {}
export interface TableCaptionProps extends React.HTMLAttributes<HTMLTableCaptionElement> {}
```

---

### Alert

```typescript
// src/components/ui/alert.tsx (shadcn/ui)

import { cva, type VariantProps } from "class-variance-authority"

const alertVariants = cva(
  "relative w-full rounded-lg border p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground",
  {
    variants: {
      variant: {
        default: "bg-background text-foreground",
        destructive: "border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

export interface AlertTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}
export interface AlertDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}
```

---

## Adapter Interface Pattern

All adapters follow this pattern:

```typescript
// src/components/ui/adapters/{component}.tsx

/**
 * {Component} Adapter
 *
 * Provides a consistent API for {Component} components.
 * Wraps shadcn/ui {Component} with backward-compatible props.
 */

import * as React from 'react';
import { 
  {ShadcnComponent} as Base{Component}, 
  {componentProps} 
} from '../{component}';

// Re-export with any prop transformations needed
export interface {Component}Props extends {componentProps} {
  /** @deprecated Use `newProp` instead */
  oldProp?: SomeType;
}

const {Component} = React.forwardRef<HTMLElement, {Component}Props>(
  ({ oldProp, newProp, ...props }, ref) => {
    return (
      <Base{Component}
        ref={ref}
        newProp={newProp ?? oldProp}
        {...props}
      />
    );
  }
);

{Component}.displayName = '{Component}';

export { {Component} };
```

---

## File Structure After Migration

```
src/components/ui/
├── adapters/
│   ├── button.tsx      # Wraps shadcn/ui button
│   ├── card.tsx        # Wraps shadcn/ui card
│   ├── input.tsx       # Wraps shadcn/ui input
│   ├── badge.tsx       # Wraps shadcn/ui badge
│   ├── dialog.tsx      # Wraps shadcn/ui dialog
│   ├── dropdown.tsx    # Wraps shadcn/ui dropdown-menu
│   └── alert.tsx       # Wraps shadcn/ui alert
├── deprecated/         # Old implementations (to be removed)
│   └── warn.ts
├── button.tsx          # shadcn/ui button (extended)
├── card.tsx            # shadcn/ui card (extended)
├── input.tsx           # shadcn/ui input (extended)
├── textarea.tsx        # shadcn/ui textarea
├── label.tsx           # shadcn/ui label
├── badge.tsx           # shadcn/ui badge (extended)
├── dialog.tsx          # shadcn/ui dialog (already exists)
├── dropdown-menu.tsx   # shadcn/ui dropdown-menu
├── alert.tsx           # shadcn/ui alert
├── select.tsx          # Already Radix-based (keep)
├── tabs.tsx            # Already Radix-based (keep)
├── table.tsx           # Already compatible (keep)
├── separator.tsx       # Keep as-is
├── Modal.tsx           # Compatibility wrapper around Dialog
├── Dropdown.tsx        # Compatibility wrapper around DropdownMenu
└── index.ts            # Re-exports all components
```

---

## Validation Rules

All existing validation patterns are preserved:

```typescript
// Form validation pattern (unchanged)
const [errors, setErrors] = useState<Record<string, string>>({});

const validateForm = (): boolean => {
  const newErrors: Record<string, string> = {};
  
  if (!formData.name) {
    newErrors.name = t('validation.required');
  }
  
  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};

// Input with error display (unchanged pattern)
<Input
  value={formData.name}
  onChange={(e) => handleChange('name', e.target.value)}
  className={errors.name ? 'border-red-500' : ''}
/>
{errors.name && (
  <p className="text-sm text-red-600">{errors.name}</p>
)}
```

---

## State Transitions

No state model changes required. Components remain stateless/controlled by parent components as before.
