/**
 * Navigation Type Definitions
 *
 * These types define the contract for navigation items and breadcrumbs
 * derived from ModuleSpec configurations.
 *
 * @module contracts/navigation
 */

import { type LucideIcon } from 'lucide-react';
import { type ModuleStatus, type NavGroupId } from './module-spec';

/**
 * Rendered navigation item derived from ModuleSpec.
 * Used by the Sidebar component for rendering navigation.
 */
export interface NavItem {
  /** Module ID (used for React key and active state matching) */
  id: string;

  /** Navigation path (href for Link component) */
  to: string;

  /** Lucide icon component */
  icon: LucideIcon;

  /** Translated label (already resolved from i18n) */
  label: string;

  /** Development status for badge rendering */
  status: ModuleStatus;

  /** Translated description for tooltip */
  description?: string;

  /** Whether this item is disabled (e.g., coming-soon status) */
  disabled: boolean;

  /** Whether this item has a notification indicator */
  hasNotification?: boolean;

  /** Nested navigation items (for parent modules) */
  children?: NavItem[];
}

/**
 * Navigation group for sidebar sections.
 * Corresponds to visual sections in the sidebar (Build, Run, Observe, etc.)
 */
export interface NavGroup {
  /** Group identifier */
  id: NavGroupId;

  /** Translated group title */
  title: string;

  /** Navigation items in this group (already filtered by permissions) */
  items: NavItem[];
}

/**
 * Single breadcrumb segment in the navigation trail.
 */
export interface Breadcrumb {
  /** Translated label for this breadcrumb */
  label: string;

  /**
   * Navigation path for this breadcrumb.
   * Undefined for the current/last segment (not clickable).
   */
  path?: string;

  /** Module ID if this breadcrumb corresponds to a registered module */
  moduleId?: string;

  /** Optional icon (typically only for Home breadcrumb) */
  icon?: LucideIcon;
}

/**
 * Complete breadcrumb trail from Home to current page.
 * First element is always Home, last element is current page.
 */
export type BreadcrumbTrail = Breadcrumb[];

/**
 * Navigation group configuration for i18n.
 * Maps group IDs to translation keys.
 */
export const NAV_GROUP_I18N_KEYS: Record<NavGroupId, string> = {
  'home': 'nav.groups.home',
  'build': 'nav.groups.build',
  'run': 'nav.groups.run',
  'observe': 'nav.groups.observe',
  'customers': 'nav.groups.customers',
  'voice-contact-center': 'nav.groups.voiceContactCenter',
  'account': 'nav.groups.account',
};

/**
 * Default navigation group order.
 * Groups are displayed in this order in the sidebar.
 */
export const NAV_GROUP_ORDER: NavGroupId[] = [
  'home',
  'build',
  'run',
  'observe',
  'customers',
  'voice-contact-center',
  'account',
];
