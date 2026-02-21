/**
 * Contract: PageHeader Component Props
 *
 * Defines the expected props interface for the docs-integrated PageHeader
 * component that must be used on every console page.
 *
 * Feature: 017-console-docs-help-links
 * Source: botbat-console/src/components/ui/page-header.tsx (existing)
 */

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface PageHeaderProps {
  /** Page title displayed in the header */
  title: string;
  /** Optional page description */
  description?: string;
  /** Optional Lucide icon component */
  icon?: LucideIcon;
  /** Optional action buttons (right-aligned) */
  actions?: ReactNode;
  /** Optional children rendered below the header */
  children?: ReactNode;
  /**
   * Override the auto-detected docs slug.
   * If not provided, the component auto-resolves from the current route
   * via getDocsSlugForPath().
   */
  docsSlug?: string;
  /**
   * Hide the help button entirely.
   * Use sparingly — FR-001 requires help on every page.
   */
  hideHelp?: boolean;
}

/**
 * For full-screen pages that cannot use PageHeader (conversations, studio, etc.),
 * use the DocsDrawerContext hook directly:
 *
 * ```tsx
 * import { useDocsDrawer } from "@/contexts/DocsDrawerContext";
 *
 * const { openDocs } = useDocsDrawer();
 *
 * <button onClick={() => openDocs("/inbox/conversations")}>
 *   <HelpCircle size={16} />
 * </button>
 * ```
 */
