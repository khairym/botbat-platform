/**
 * Module Registry Type Definitions
 *
 * These types define the contract for the central module registry
 * that manages all registered ModuleSpec instances.
 *
 * @module contracts/registry
 */

import { type TFunction } from 'i18next';
import { type AppAbility } from '@/stores/casl.store';
import { type ModuleSpec } from './module-spec';
import { type NavGroup, type BreadcrumbTrail } from './navigation';

/**
 * User context for permission-based filtering.
 * Passed to registry methods that filter by permissions.
 */
export interface UserContext {
  /** CASL ability instance for permission checks */
  ability: AppAbility;

  /** Whether permissions are still loading (grants access by default) */
  isLoading: boolean;
}

/**
 * Feature flag context for flag-based filtering.
 * Allows the registry to check feature flag states.
 */
export interface FeatureFlagContext {
  /**
   * Check if a feature flag is enabled.
   * @param flagName - The name of the feature flag
   * @returns true if the flag is enabled, false otherwise
   */
  isEnabled: (flagName: string) => boolean;
}

/**
 * Options for building navigation groups.
 */
export interface GetNavGroupsOptions {
  /** User context for permission filtering */
  userContext: UserContext;

  /** Feature flag context for flag filtering */
  flagContext?: FeatureFlagContext;

  /** i18n translation function for resolving labels */
  t: TFunction;

  /** Whether to include disabled (coming-soon) items */
  includeDisabled?: boolean;
}

/**
 * Options for generating breadcrumbs.
 */
export interface GetBreadcrumbsOptions {
  /** i18n translation function for resolving labels */
  t: TFunction;

  /** Whether to include icons in breadcrumbs */
  includeIcons?: boolean;
}

/**
 * Module registry interface.
 * Provides methods for registering and querying module specifications.
 */
export interface IModuleRegistry {
  /**
   * Register a module specification.
   * @param spec - The module specification to register
   * @throws Error if module with same ID already exists
   * @throws Error if path conflicts with existing module
   */
  register(spec: ModuleSpec): void;

  /**
   * Register multiple module specifications.
   * @param specs - Array of module specifications to register
   */
  registerAll(specs: ModuleSpec[]): void;

  /**
   * Get a module by its ID.
   * @param id - The module ID
   * @returns The module spec or undefined if not found
   */
  getById(id: string): ModuleSpec | undefined;

  /**
   * Get a module by the current route path.
   * Uses React Router's matchPath for matching.
   * @param path - The current pathname
   * @returns The matching module spec or undefined
   */
  getByPath(path: string): ModuleSpec | undefined;

  /**
   * Get all registered modules.
   * @returns Array of all module specs
   */
  getAll(): ModuleSpec[];

  /**
   * Get all registered module IDs.
   * @returns Array of module IDs
   */
  getAllIds(): string[];

  /**
   * Get navigation groups filtered by user permissions and feature flags.
   * @param options - Options for filtering and translation
   * @returns Array of navigation groups with filtered items
   */
  getNavGroups(options: GetNavGroupsOptions): NavGroup[];

  /**
   * Generate breadcrumb trail for a given path.
   * @param path - The current pathname
   * @param options - Options for breadcrumb generation
   * @returns Breadcrumb trail from Home to current page
   */
  getBreadcrumbs(path: string, options: GetBreadcrumbsOptions): BreadcrumbTrail;

  /**
   * Check if a module exists.
   * @param id - The module ID to check
   * @returns true if module is registered
   */
  has(id: string): boolean;

  /**
   * Get count of registered modules.
   * @returns Number of registered modules
   */
  size(): number;

  /**
   * Clear all registered modules.
   * Primarily for testing purposes.
   */
  clear(): void;
}

/**
 * Validation error thrown when module registration fails.
 */
export class ModuleRegistrationError extends Error {
  constructor(
    public readonly moduleId: string,
    public readonly reason: string
  ) {
    super(`Failed to register module '${moduleId}': ${reason}`);
    this.name = 'ModuleRegistrationError';
  }
}

/**
 * Validation result from module spec validation.
 */
export interface ValidationResult {
  /** Whether validation passed */
  valid: boolean;

  /** Validation errors if any */
  errors: string[];
}

/**
 * Validate a module spec before registration.
 * @param spec - The module specification to validate
 * @returns Validation result with errors if any
 */
export function validateModuleSpec(spec: ModuleSpec): ValidationResult {
  const errors: string[] = [];

  // ID validation
  if (!spec.id) {
    errors.push('Module ID is required');
  } else if (!/^[a-z][a-z0-9-]*$/.test(spec.id)) {
    errors.push('Module ID must be kebab-case (lowercase letters, numbers, hyphens)');
  } else if (spec.id.length > 50) {
    errors.push('Module ID must be 50 characters or less');
  }

  // Icon validation
  if (!spec.icon || typeof spec.icon !== 'function') {
    errors.push('Module icon must be a valid Lucide icon component');
  }

  // i18n validation
  if (!spec.i18n) {
    errors.push('Module i18n configuration is required');
  } else if (!spec.i18n.namespace) {
    errors.push('Module i18n namespace is required');
  }

  // Nav validation (if present)
  if (spec.nav) {
    if (!spec.nav.path) {
      errors.push('Navigation path is required');
    } else if (!spec.nav.path.startsWith('/')) {
      errors.push('Navigation path must start with /');
    }

    if (spec.nav.order !== undefined && (spec.nav.order < 0 || !Number.isInteger(spec.nav.order))) {
      errors.push('Navigation order must be a non-negative integer');
    }
  }

  // Meta validation
  if (!spec.meta) {
    errors.push('Module meta configuration is required');
  } else if (!['active', 'in-development', 'coming-soon'].includes(spec.meta.status)) {
    errors.push('Module status must be active, in-development, or coming-soon');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
