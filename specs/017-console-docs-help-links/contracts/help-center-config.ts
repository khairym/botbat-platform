/**
 * Contract: Help Center Configuration Types
 *
 * These interfaces define the data contract for the Help Center page's
 * curated content sections and search integration with the docs manifest.
 *
 * Feature: 017-console-docs-help-links
 */

// --- Docs Manifest (consumed from botbat-docs, read-only) ---

export interface DocsManifestEntry {
  /** Unique document identifier (e.g., "campaigns.overview") */
  docId: string;
  /** Display title (e.g., "Campaign Overview") */
  title: string;
  /** URL slug with leading slash (e.g., "/campaigns/overview") */
  slug: string;
  /** Module grouping (e.g., "campaigns") */
  module: string;
  /** Search keywords */
  keywords: string[];
  /** Brief description */
  description?: string;
}

// --- Help Center Configuration (new, maintained in botbat-console) ---

export interface HelpCenterFeaturedLink {
  /** Must match a DocsManifestEntry.slug */
  slug: string;
  /** Editorial description of why this article is important */
  description: string;
}

export interface HelpCenterSection {
  /** Unique section identifier (e.g., "getting-started") */
  id: string;
  /** Display title (e.g., "Getting Started") */
  title: string;
  /** Brief section description */
  description: string;
  /** Lucide icon name (e.g., "rocket", "megaphone") */
  iconName: string;
  /** 2-4 curated documentation links */
  featured: HelpCenterFeaturedLink[];
}

export type HelpCenterConfig = HelpCenterSection[];

// --- Search Result (runtime, derived from manifest) ---

export interface HelpCenterSearchResult {
  docId: string;
  title: string;
  slug: string;
  module: string;
  description?: string;
  /** How the search matched this result */
  matchType: "title" | "keyword" | "module";
}

// --- Validation Script Output ---

export interface MappingValidationResult {
  /** Total number of route mappings checked */
  totalMappings: number;
  /** Mappings where the target slug exists in the manifest */
  validMappings: number;
  /** Mappings where the target slug does NOT exist in the manifest */
  brokenMappings: { route: string; slug: string }[];
  /** Console routes that have no mapping entry */
  unmappedRoutes: string[];
  /** Mappings that point to generic/fallback pages */
  genericFallbacks: { route: string; slug: string; reason: string }[];
}
