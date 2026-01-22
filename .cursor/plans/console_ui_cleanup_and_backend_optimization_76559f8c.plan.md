---
name: Console UI Cleanup and Backend Optimization
overview: Clean up the console UI for consistency, consolidate redundant components, and optimize backend load by implementing materialized views with BullMQ scheduled jobs (every 5 minutes) for analytics, reducing polling, and improving caching strategies.
todos:
  - id: backend-1
    content: Create PostgreSQL materialized views for all analytics metrics with proper indexes
    status: completed
  - id: backend-2
    content: Create analytics-queue.config.ts with BullMQ queue configuration
    status: completed
  - id: backend-3
    content: Create AnalyticsSchedulerService to schedule repeating BullMQ job every 5 minutes on module init
    status: completed
    dependencies:
      - backend-2
  - id: backend-4
    content: Create MaterializedViewRefreshService to perform refresh operations
    status: completed
    dependencies:
      - backend-1
  - id: backend-5
    content: Create MaterializedViewRefreshProcessor extending WorkerHost to process refresh jobs
    status: completed
    dependencies:
      - backend-2
      - backend-4
  - id: backend-6
    content: Update AnalyticsModule to register BullMQ queue and processor
    status: completed
    dependencies:
      - backend-2
      - backend-5
  - id: backend-7
    content: Update AnalyticsService to query materialized views instead of direct Prisma queries
    status: completed
    dependencies:
      - backend-1
  - id: backend-8
    content: Add Redis/in-memory caching layer for analytics endpoints with 4-minute TTL
    status: completed
    dependencies:
      - backend-7
  - id: backend-9
    content: Implement cache invalidation in MaterializedViewRefreshService after successful refresh
    status: completed
    dependencies:
      - backend-8
  - id: frontend-1
    content: Optimize useRealTimeUpdates and useQuotaStatus hooks to reduce polling frequency
    status: completed
  - id: frontend-2
    content: Implement request batching utility for API calls
    status: completed
  - id: frontend-3
    content: Add frontend caching layer (memory/localStorage) with TTL
    status: completed
  - id: frontend-4
    content: Optimize analytics page to load data efficiently from materialized views
    status: completed
    dependencies:
      - backend-7
      - frontend-3
  - id: ui-1
    content: Audit all components to identify duplicates and unused components
    status: completed
  - id: ui-2
    content: Create design system constants file (colors, typography, spacing, etc.)
    status: completed
  - id: ui-3
    content: Create unified component library (UnifiedCard, UnifiedButton, UnifiedLoadingState, etc.)
    status: completed
    dependencies:
      - ui-2
  - id: ui-4
    content: Migrate pages to use unified components, starting with analytics page
    status: completed
    dependencies:
      - ui-3
  - id: ui-5
    content: Remove duplicate and unused components after migration
    status: completed
    dependencies:
      - ui-4
  - id: ui-6
    content: Standardize all loading states across the application
    status: completed
    dependencies:
      - ui-3
  - id: ui-7
    content: Standardize all error states across the application
    status: completed
    dependencies:
      - ui-3
  - id: ui-8
    content: Standardize all empty states across the application
    status: completed
    dependencies:
      - ui-3
  - id: ui-9
    content: Enhance UnifiedPageLayout and apply consistently across all pages
    status: completed
    dependencies:
      - ui-3
  - id: perf-1
    content: Implement lazy loading and code splitting for heavy components
    status: completed
  - id: perf-2
    content: Optimize bundle size by removing unused dependencies and optimizing imports
    status: completed
---

# Console UI Cleanup and Backend Optimization Plan

## Overview

This plan addresses UI/UX consistency, component consolidation, and backend load optimization through materialized views with BullMQ scheduled jobs, reduced polling, and improved caching.

## Architecture Flow

```mermaid
graph TD
    A[User Request] --> B{Data Type}
    B -->|Analytics| C[Materialized View]
    B -->|Real-time| D[WebSocket/SSE]
    B -->|Static| E[Cache Layer]
    
    F[BullMQ Queue] --> G[Repeat Job Every 5 Min]
    G --> H[Refresh Processor]
    H --> C
    
    I[UI Component] --> J[Unified Components]
    J --> K[Consistent Styling]
    J --> L[Shared Logic]
    
    M[Backend API] --> N{Cache Check}
    N -->|Hit| O[Return Cached]
    N -->|Miss| P[Materialized View Query]
    P --> Q[Update Cache]
    Q --> O
```



## Implementation Steps

### Phase 1: Backend Analytics Optimization

#### 1.1 Create Materialized Views for Analytics

**Files**: `botbat-apis/prisma/migrations/XXXXXX_create_analytics_materialized_views.sql`Create materialized views for:

- `analytics_overview_metrics` - Overview metrics aggregated by organization
- `analytics_message_stats` - Daily message statistics by organization and date
- `analytics_workflow_performance` - Workflow performance metrics
- `analytics_channel_stats` - Channel utilization and performance
- `analytics_contact_center_stats` - Contact center metrics
- `analytics_top_performers` - Top workflows, channels, and agents

Each view should include:

- Organization ID for filtering
- Date/time dimensions for time-series data
- Aggregated metrics (counts, averages, totals)
- Indexes on organization_id and date columns

#### 1.2 Create BullMQ Queue and Configuration

**Files**:

- `botbat-apis/src/modules/analytics/config/analytics-queue.config.ts` (new)
- `botbat-apis/src/modules/analytics/analytics.module.ts` (modify)

Create queue configuration:

- Queue name: `analytics-materialized-view-refresh`
- Use same Redis connection pattern as campaign queue
- Configure default job options with retry logic
- Register queue with BullModule

#### 1.3 Create Materialized View Refresh Service

**Files**:

- `botbat-apis/src/modules/analytics/services/materialized-view-refresh.service.ts` (new)
- `botbat-apis/src/modules/analytics/services/analytics-scheduler.service.ts` (new)

Create two services:**AnalyticsSchedulerService** (manages job scheduling):

- On module init, add repeating job to queue using BullMQ `repeat` option
- Use cron pattern: `'*/5 * * * *'` (every 5 minutes)
- Ensure job is idempotent (use same jobId for repeat job)
- Handle job scheduling on service initialization
- Clean up old jobs if needed

**MaterializedViewRefreshService** (performs refresh):

- Refresh all materialized views using `REFRESH MATERIALIZED VIEW CONCURRENTLY` (if supported) or `REFRESH MATERIALIZED VIEW`
- Handle refresh failures gracefully with retry logic
- Log refresh operations for monitoring
- Track refresh duration and status

#### 1.4 Create BullMQ Processor for Refresh Jobs

**Files**:

- `botbat-apis/src/modules/analytics/processor/materialized-view-refresh.processor.ts` (new)

Create processor that:

- Extends `WorkerHost` from `@nestjs/bullmq`
- Processes jobs from `analytics-materialized-view-refresh` queue
- Calls MaterializedViewRefreshService to perform refresh
- Handles job retries automatically via BullMQ
- Logs job processing and errors

#### 1.5 Update Analytics Service to Use Materialized Views

**Files**: `botbat-apis/src/modules/analytics/analytics.service.ts`Replace direct Prisma queries with materialized view queries:

- `getOverviewMetrics()` → Query `analytics_overview_metrics`
- `getMessageAnalytics()` → Query `analytics_message_stats`
- `getWorkflowPerformance()` → Query `analytics_workflow_performance`
- `getChannelAnalytics()` → Query `analytics_channel_stats`
- `getContactCenterAnalytics()` → Query `analytics_contact_center_stats`
- `getTopPerformers()` → Query `analytics_top_performers`

#### 1.6 Add Caching Layer for Analytics

**Files**: `botbat-apis/src/modules/analytics/analytics.service.ts`Implement Redis/in-memory caching:

- Cache analytics results with TTL of 4 minutes (slightly less than refresh interval)
- Cache key format: `analytics:{view}:{orgId}:{period}:{params}`
- Invalidate cache when materialized views are refreshed (via refresh service)
- Use cache-aside pattern

### Phase 2: Frontend Backend Load Reduction

#### 2.1 Optimize Polling and Real-time Updates

**Files**:

- `botbat-console/src/hooks/useRealTimeUpdates.ts`
- `botbat-console/src/hooks/useQuotaStatus.ts`
- `botbat-console/src/pages/campaigns/[id].tsx`
- `botbat-console/src/pages/conversations/[id].tsx`

Optimizations:

- Reduce polling intervals where real-time isn't critical
- Use WebSocket/SSE for truly real-time data (conversations, live stats)
- Implement intelligent polling (pause when tab hidden, increase interval on errors)
- Debounce/throttle rapid API calls
- Use request deduplication to prevent duplicate concurrent requests

#### 2.2 Implement Request Batching

**Files**: `botbat-console/src/core/axios.ts`, `botbat-console/src/utils/api-batch.ts` (new)Create batching utility:

- Batch multiple API requests into single requests where possible
- Use GraphQL or batch endpoints for related data
- Batch analytics API calls on analytics page

#### 2.3 Add Frontend Caching

**Files**: `botbat-console/src/utils/cache.ts` (new), `botbat-console/src/services/*.ts`Implement client-side caching:

- Cache API responses in memory/localStorage with TTL
- Cache static/slow-changing data (organizations, workflows list)
- Use stale-while-revalidate pattern for faster perceived performance
- Clear cache on mutations

#### 2.4 Optimize Analytics Page Load

**Files**: `botbat-console/src/pages/analytics/index.tsx`Changes:

- Load analytics data sequentially or in optimized batches
- Show cached data immediately while refreshing
- Use single endpoint for all analytics data if possible
- Implement virtual scrolling for large datasets

### Phase 3: UI Component Consolidation

#### 3.1 Audit and Identify Duplicate Components

**Files**: All component files in `botbat-console/src/components/`Create component audit document listing:

- Duplicate components (same functionality, different implementations)
- Similar components that could be unified
- Unused components that can be removed
- Inconsistent styling patterns

#### 3.2 Create Unified Component Library

**Files**:

- `botbat-console/src/components/ui/` (enhance existing)
- `botbat-console/src/components/shared/` (consolidate)

Create/consolidate:

- **UnifiedCard** - Replace all custom card components
- **UnifiedButton** - Single button component with variants
- **UnifiedLoadingState** - Consistent loading indicators
- **UnifiedEmptyState** - Consistent empty states
- **UnifiedErrorState** - Consistent error displays
- **UnifiedStatsCard** - Replace StatsCards, KPICards, etc.
- **UnifiedChartCard** - Consistent chart container
- **UnifiedTable** - Single table component (replace list-table, various table implementations)

#### 3.3 Establish Design System Constants

**Files**: `botbat-console/src/styles/design-system.ts` (new)Define:

- Color palette (primary, secondary, success, error, warning, info)
- Typography scale (headings, body, captions)
- Spacing scale (consistent gaps, padding, margins)
- Border radius values
- Shadow definitions
- Animation/transition durations

#### 3.4 Standardize Component Styling

**Files**: All component filesApply consistent:

- Tailwind class usage patterns
- Component structure (header, body, footer)
- Spacing and layout patterns
- Color usage (use design system colors)
- Typography (use design system typography)

### Phase 4: Remove Unnecessary Components

#### 4.1 Identify Unused Components

**Tools**: Code analysis, grep for importsFind components that are:

- Never imported
- Imported but not rendered
- Duplicated by other components
- Legacy/replaced components

#### 4.2 Remove Unused Components

**Files**: Various component filesSafely remove:

- Delete unused component files
- Remove unused exports from index files
- Update imports that reference removed components
- Clean up unused dependencies

#### 4.3 Consolidate Similar Functionality

**Files**: Component files with similar purposesMerge:

- Multiple stats card components → UnifiedStatsCard
- Multiple loading components → UnifiedLoadingState
- Multiple empty state components → UnifiedEmptyState
- Multiple table components → UnifiedTable
- Similar form components into reusable variants

### Phase 5: UI/UX Consistency Improvements

#### 5.1 Standardize Loading States

**Files**: All page componentsImplementation:

- Use UnifiedLoadingState component everywhere
- Consistent skeleton loaders for different content types
- Consistent spinner/loader animations
- Proper loading state placement (centered, inline, etc.)

#### 5.2 Standardize Error Handling UI

**Files**: All page components, `botbat-console/src/core/axios.ts`Implementation:

- Use UnifiedErrorState component
- Consistent error message formatting
- Consistent retry button placement and styling
- User-friendly error messages (no technical jargon)
- Proper error boundary implementation

#### 5.3 Standardize Empty States

**Files**: All list/table componentsImplementation:

- Use UnifiedEmptyState component
- Consistent empty state messaging
- Consistent empty state icons
- Consistent empty state action buttons
- Contextual empty states (different messages for different scenarios)

#### 5.4 Standardize Page Layouts

**Files**: `botbat-console/src/components/shared/UnifiedPageLayout.tsx` (enhance)Enhance UnifiedPageLayout to support:

- Consistent page headers
- Consistent breadcrumbs
- Consistent page actions (buttons, filters, etc.)
- Consistent spacing and padding
- Consistent sidebar/navigation integration

#### 5.5 Standardize Forms

**Files**: Form components across pagesImplementation:

- Consistent form field styling
- Consistent validation error display
- Consistent form button placement and styling
- Consistent form layout patterns
- Consistent help text and labels

### Phase 6: Performance Optimizations

#### 6.1 Lazy Loading and Code Splitting

**Files**: `botbat-console/src/router/routes.ts`, page componentsOptimizations:

- Lazy load heavy components (charts, tables)
- Code split routes properly
- Dynamic imports for large libraries
- Reduce initial bundle size

#### 6.2 Optimize Bundle Size

**Files**: `botbat-console/package.json`, import statementsActions:

- Remove unused dependencies
- Use tree-shaking friendly imports
- Replace heavy libraries with lighter alternatives where possible
- Analyze bundle and identify large dependencies

#### 6.3 Image and Asset Optimization

**Files**: All components using images/assetsOptimizations:

- Optimize images (WebP format, proper sizing)
- Lazy load images
- Use proper image formats (SVG for icons, WebP for photos)
- Implement proper caching headers

## Key Files to Modify/Create

### Backend

1. **`botbat-apis/prisma/migrations/XXXXXX_create_analytics_materialized_views.sql`** (new)
2. **`botbat-apis/src/modules/analytics/config/analytics-queue.config.ts`** (new) - BullMQ queue configuration
3. **`botbat-apis/src/modules/analytics/services/analytics-scheduler.service.ts`** (new) - Service to schedule repeating BullMQ job
4. **`botbat-apis/src/modules/analytics/services/materialized-view-refresh.service.ts`** (new) - Service to perform refresh operations
5. **`botbat-apis/src/modules/analytics/processor/materialized-view-refresh.processor.ts`** (new) - BullMQ processor for refresh jobs
6. **`botbat-apis/src/modules/analytics/analytics.service.ts`** (modify)
7. **`botbat-apis/src/modules/analytics/analytics.controller.ts`** (modify)
8. **`botbat-apis/src/modules/analytics/analytics.module.ts`** (modify - register BullMQ queue and processor)

### Frontend

1. **`botbat-console/src/components/ui/`** (enhance existing, create new)
2. **`botbat-console/src/components/shared/UnifiedPageLayout.tsx`** (enhance)
3. **`botbat-console/src/styles/design-system.ts`** (new)
4. **`botbat-console/src/utils/cache.ts`** (new)
5. **`botbat-console/src/utils/api-batch.ts`** (new)
6. **`botbat-console/src/pages/analytics/index.tsx`** (optimize)
7. **`botbat-console/src/hooks/useRealTimeUpdates.ts`** (optimize)
8. **`botbat-console/src/core/axios.ts`** (add caching, batching)

## Edge Cases to Handle

1. **BullMQ Scheduled Job**

- Ensure repeating job is created only once on module init
- Handle job scheduling failures gracefully
- Prevent duplicate jobs if service restarts
- Monitor job execution and handle missed executions
- Handle Redis connection failures

2. **Materialized View Refresh**

- Handle refresh failures gracefully (retry via BullMQ)
- Prevent overlapping refreshes (lock mechanism or job deduplication)
- Ensure data consistency during refresh
- Monitor refresh performance and duration
- Handle database connection failures during refresh
- Track refresh history for debugging

3. **Caching**

- Cache invalidation coordination with refresh service
- Handle stale cache scenarios (4-minute TTL ensures freshness)
- Cache size management
- Cache expiration and cleanup

4. **Component Consolidation**

- Ensure backward compatibility during migration
- Handle edge cases in unified components
- Maintain existing functionality
- Test thoroughly before removing old components

5. **Performance**

- Handle slow network connections
- Handle large datasets efficiently
- Optimize for mobile devices
- Monitor and optimize bundle size

## Testing Checklist

- [ ] Materialized views are created correctly
- [ ] BullMQ repeating job is scheduled correctly on module init
- [ ] Refresh job executes every 5 minutes
- [ ] Materialized views refresh correctly
- [ ] Analytics API endpoints use materialized views
- [ ] Refresh processor handles failures gracefully with retries
- [ ] No overlapping refreshes occur
- [ ] Caching works correctly with 4-minute TTL
- [ ] Cache is invalidated after refresh
- [ ] Polling is optimized and doesn't overload backend
- [ ] All components use unified design system
- [ ] No duplicate/redundant components exist
- [ ] Loading states are consistent across all pages
- [ ] Error states are consistent across all pages
- [ ] Empty states are consistent across all pages
- [ ] Page layouts are consistent
- [ ] Forms are consistent
- [ ] Performance improvements are measurable
- [ ] Bundle size is reduced
- [ ] No broken imports after component removal

## Migration Strategy

1. **Phase 1 (Backend)**: Implement materialized views and BullMQ scheduled refresh service first (no frontend changes needed)
2. **Phase 2 (Backend Optimization)**: Optimize polling and add caching (gradual rollout)
3. **Phase 3 (Component Audit)**: Audit components without changes
4. **Phase 4 (Component Creation)**: Create unified components alongside existing ones
5. **Phase 5 (Migration)**: Gradually migrate pages to use unified components
6. **Phase 6 (Cleanup)**: Remove old components after migration is complete

This phased approach minimizes risk and allows for testing at each stage.

## BullMQ Configuration Details

### Queue Setup

- **Queue Name**: `analytics-materialized-view-refresh`
- **Redis Connection**: Use same pattern as campaign queue (Redis DB 4)
- **Job Options**:
- `attempts`: 3 (retry on failure)
- `backoff`: Exponential with 2 second initial delay
- `removeOnComplete`: Keep last 50 completed jobs
- `removeOnFail`: Keep last 100 failed jobs for debugging

### Repeating Job Configuration

- **Cron Pattern**: `'*/5 * * * *'` (every 5 minutes)
- **Job ID**: `analytics-mv-refresh` (fixed ID to ensure idempotency)