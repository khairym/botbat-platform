/**
 * Module Spec Type Definitions
 *
 * These types define the contract for module specifications in botbat-console.
 * Each module must provide a spec file conforming to the ModuleSpec interface.
 *
 * @module contracts/module-spec
 */

import { type LucideIcon } from 'lucide-react';

/**
 * CASL permission actions supported by the application.
 */
export type PermissionAction =
  | 'manage'
  | 'create'
  | 'read'
  | 'update'
  | 'delete'
  | 'execute'
  | 'publish'
  | 'configure'
  | 'import'
  | 'export';

/**
 * CASL permission subjects (resources) in the application.
 */
export type PermissionSubject =
  | 'all'
  | 'organization'
  | 'workflow'
  | 'campaign'
  | 'channel'
  | 'cdp'
  | 'integration'
  | 'conversation'
  | 'user'
  | 'role'
  | 'analytics'
  | 'billing'
  | 'apiKey'
  | 'webhook';

/**
 * Navigation group identifiers matching sidebar sections.
 */
export type NavGroupId =
  | 'home'
  | 'build'
  | 'run'
  | 'observe'
  | 'customers'
  | 'voice-contact-center'
  | 'account';

/**
 * Module development/release status.
 */
export type ModuleStatus = 'active' | 'in-development' | 'coming-soon';

/**
 * Permission configuration for module access control.
 * Integrates with CASL ability checks.
 */
export interface ModulePermission {
  /** The action required to access this module */
  action: PermissionAction;
  /** The subject/resource this permission applies to */
  subject: PermissionSubject;
}

/**
 * Navigation configuration for sidebar and routing.
 */
export interface ModuleNavigation {
  /**
   * Route path for this module.
   * Must start with '/'.
   * @example '/workflows'
   * @example '/customers/people'
   */
  path: string;

  /**
   * Parent module ID for nested navigation.
   * If set, this module appears as a child of the parent in navigation.
   * @example 'customers' for '/customers/people'
   */
  parent?: string;

  /**
   * Navigation group this module belongs to.
   * Determines which sidebar section the module appears in.
   */
  group: NavGroupId;

  /**
   * Sort order within the navigation group.
   * Lower numbers appear first.
   * @default 100
   */
  order: number;

  /**
   * Whether this module should appear as a top-level navigation item.
   * If false and parent is set, appears as nested item.
   * @default true
   */
  isTopLevel?: boolean;
}

/**
 * Internationalization configuration for module labels.
 */
export interface ModuleI18n {
  /**
   * i18n namespace for module translations.
   * Corresponds to a file in /public/locales/{lang}/{namespace}.json
   * @example 'workflows'
   * @example 'customers'
   */
  namespace: string;

  /**
   * Translation key for module title.
   * Looked up as `{namespace}:{titleKey}` or just `{titleKey}` within namespace.
   * @default 'title'
   */
  titleKey?: string;

  /**
   * Translation key for navigation label.
   * Falls back to titleKey if not specified.
   * @default titleKey
   */
  navLabelKey?: string;

  /**
   * Translation key for module description (used in tooltips).
   */
  descriptionKey?: string;
}

/**
 * Module metadata for UI rendering and feature control.
 */
export interface ModuleMeta {
  /**
   * Development status of the module.
   * - 'active': Fully released, no badge shown
   * - 'in-development': Being developed, shows "Dev" badge
   * - 'coming-soon': Planned feature, shows "Soon" badge, navigation disabled
   */
  status: ModuleStatus;

  /**
   * Feature flag name controlling module visibility.
   * If set, module is only visible when this flag is enabled.
   * @example 'SOCIAL_LISTENING_ENABLED'
   */
  featureFlag?: string;

  /**
   * Static description for tooltips.
   * Used as fallback if i18n descriptionKey is not set or translation missing.
   */
  description?: string;
}

/**
 * Complete module specification.
 *
 * Each module in the application must have a corresponding spec file
 * that exports a ModuleSpec object. This specification is used to:
 * - Generate navigation items
 * - Render page headers with correct icons and titles
 * - Build breadcrumb trails
 * - Enforce access control
 * - Control feature visibility via flags
 *
 * @example
 * ```typescript
 * // src/modules/specs/workflows.spec.ts
 * import { Sparkles } from 'lucide-react';
 * import type { ModuleSpec } from '../types';
 *
 * export const workflowsSpec: ModuleSpec = {
 *   id: 'workflows',
 *   icon: Sparkles,
 *   i18n: {
 *     namespace: 'workflows',
 *     titleKey: 'title',
 *   },
 *   nav: {
 *     path: '/workflows',
 *     group: 'build',
 *     order: 10,
 *   },
 *   permission: {
 *     action: 'read',
 *     subject: 'workflow',
 *   },
 *   meta: {
 *     status: 'active',
 *   },
 * };
 * ```
 */
export interface ModuleSpec {
  /**
   * Unique module identifier.
   * Must be kebab-case, max 50 characters.
   * Used for lookups, keys, and route matching.
   * @example 'workflows'
   * @example 'customer-people'
   */
  id: string;

  /**
   * Lucide icon component for this module.
   * Displayed in navigation, page headers, and breadcrumbs.
   */
  icon: LucideIcon;

  /**
   * Internationalization configuration.
   */
  i18n: ModuleI18n;

  /**
   * Navigation configuration.
   * If not provided, module is not shown in navigation.
   */
  nav?: ModuleNavigation;

  /**
   * Permission requirements for accessing this module.
   * If not provided, module is accessible to all authenticated users.
   */
  permission?: ModulePermission;

  /**
   * Module metadata.
   */
  meta: ModuleMeta;
}

/**
 * Type guard to check if an object is a valid ModuleSpec.
 */
export function isModuleSpec(obj: unknown): obj is ModuleSpec {
  if (!obj || typeof obj !== 'object') return false;
  const spec = obj as Record<string, unknown>;

  return (
    typeof spec.id === 'string' &&
    typeof spec.icon === 'function' &&
    typeof spec.i18n === 'object' &&
    typeof spec.meta === 'object'
  );
}
