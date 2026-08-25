/**
 * Component Interface Contracts
 *
 * These interfaces define the public API for UI components.
 * All implementations must conform to these interfaces.
 *
 * Feature: Frontend Module Spec Pattern & shadcn/ui Migration
 * Scope: botbat-console project only
 */

import type { VariantProps } from 'class-variance-authority';
import type * as React from 'react';

// ============================================================================
// Button Component Contract
// ============================================================================

export type ButtonVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'link'
  | 'destructive'
  | 'danger'
  | 'success'
  | 'warning';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'icon' | 'default';

export interface IButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  asChild?: boolean;
}

// ============================================================================
// Card Component Contract
// ============================================================================

export type CardVariant = 'default' | 'outline' | 'filled' | 'elevated';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface ICardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
}

export interface ICardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
}

export interface ICardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
}

export interface ICardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
}

export interface ICardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}
export interface ICardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}

// ============================================================================
// Input Component Contract
// ============================================================================

export type InputVariant = 'default' | 'error';

export interface IInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: InputVariant;
}

export interface ITextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  variant?: InputVariant;
}

export interface ILabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}

// ============================================================================
// Badge Component Contract
// ============================================================================

export type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'gray';

export type BadgeSize = 'sm' | 'md' | 'lg';

export interface IBadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
}

// ============================================================================
// Modal/Dialog Component Contract
// ============================================================================

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';

export interface IModalProps {
  isOpen: boolean;
  onClose: () => void;
  size?: ModalSize;
  children: React.ReactNode;
  className?: string;
}

export interface IModalHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface IModalTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}
export interface IModalDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}
export interface IModalBodyProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface IModalFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

// Dialog (shadcn/ui native) - for new code
export interface IDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

// ============================================================================
// Dropdown Component Contract
// ============================================================================

export type DropdownPlacement = 'top' | 'bottom' | 'left' | 'right';
export type DropdownAlign = 'start' | 'center' | 'end';

export interface IDropdownProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  placement?: DropdownPlacement;
  align?: DropdownAlign;
  minWidth?: string;
}

export interface IDropdownItemProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

// ============================================================================
// Alert Component Contract
// ============================================================================

export type AlertVariant = 'default' | 'destructive';

export interface IAlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
}

export interface IAlertTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}
export interface IAlertDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}

// ============================================================================
// Table Component Contract (Already Compatible)
// ============================================================================

export interface ITableProps extends React.HTMLAttributes<HTMLTableElement> {}
export interface ITableHeaderProps extends React.HTMLAttributes<HTMLTableSectionElement> {}
export interface ITableBodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {}
export interface ITableFooterProps extends React.HTMLAttributes<HTMLTableSectionElement> {}
export interface ITableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {}
export interface ITableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {}
export interface ITableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {}
export interface ITableCaptionProps extends React.HTMLAttributes<HTMLTableCaptionElement> {}

// ============================================================================
// Select Component Contract (Already Radix-based)
// ============================================================================

export interface ISelectProps {
  value?: string;
  onValueChange?: (value: string) => void;
  defaultValue?: string;
  disabled?: boolean;
  children: React.ReactNode;
}

export interface ISelectTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {}
export interface ISelectContentProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface ISelectItemProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  disabled?: boolean;
}

// ============================================================================
// Tabs Component Contract (Already Radix-based)
// ============================================================================

export interface ITabsProps {
  value?: string;
  onValueChange?: (value: string) => void;
  defaultValue?: string;
  children: React.ReactNode;
}

export interface ITabsListProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface ITabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}
export interface ITabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}
