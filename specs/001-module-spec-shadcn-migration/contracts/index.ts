/**
 * Module Spec Contracts
 *
 * This module exports all type definitions for the Module Spec pattern.
 * Import from this index for all module-related types.
 *
 * @example
 * ```typescript
 * import {
 *   ModuleSpec,
 *   NavItem,
 *   IModuleRegistry
 * } from '@/modules/types';
 * ```
 *
 * @module contracts
 */

// Module Spec types
export {
  type PermissionAction,
  type PermissionSubject,
  type NavGroupId,
  type ModuleStatus,
  type ModulePermission,
  type ModuleNavigation,
  type ModuleI18n,
  type ModuleMeta,
  type ModuleSpec,
  isModuleSpec,
} from './module-spec';

// Navigation types
export {
  type NavItem,
  type NavGroup,
  type Breadcrumb,
  type BreadcrumbTrail,
  NAV_GROUP_I18N_KEYS,
  NAV_GROUP_ORDER,
} from './navigation';

// Registry types
export {
  type UserContext,
  type FeatureFlagContext,
  type GetNavGroupsOptions,
  type GetBreadcrumbsOptions,
  type IModuleRegistry,
  type ValidationResult,
  ModuleRegistrationError,
  validateModuleSpec,
} from './registry';
