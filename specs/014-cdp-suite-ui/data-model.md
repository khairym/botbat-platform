# Data Model: CDP Suite UI

**Feature**: 014-cdp-suite-ui
**Date**: 2026-02-08

This document defines the **frontend domain types** used in the CDP Suite UI. These are the clean TypeScript interfaces that components consume — transformed from raw Unomi payloads in the service layer.

---

## 1. Core Domain Types

### 1.1 Profile

```typescript
interface Profile {
  id: string                          // Unomi itemId
  scope: string                       // Organization scope
  version: number
  properties: ProfileProperties
  systemProperties: Record<string, any>
  segments: string[]                  // Segment IDs this profile belongs to
  scores: Record<string, number>      // Engagement scores
  consents: Record<string, ConsentValue>
  mergedWith: string | null           // If merged, the target profile ID
  anonymousProfile: boolean
  createdAt: string                   // ISO 8601
  updatedAt: string                   // ISO 8601
}

interface ProfileProperties {
  firstName?: string
  lastName?: string
  fullName?: string
  email?: string
  phone?: string
  whatsapp?: string
  gender?: string
  dateOfBirth?: string
  age?: number
  country?: string
  city?: string
  timezone?: string
  language?: string
  lastSeenAt?: string
  lastContactedAt?: string
  totalOrders?: number
  totalSpent?: number
  messagesSent?: number
  messagesReceived?: number
  campaignsReceived?: number
  conversationsCount?: number
  tags?: string[]
  [key: string]: any                  // Custom properties
}

interface ConsentValue {
  scope: string
  typeIdentifier: string
  status: 'GRANTED' | 'DENIED' | 'REVOKED'
  statusDate: string
  revokeDate: string
}
```

### 1.2 Segment

```typescript
interface Segment {
  id: string                          // Unomi itemId
  itemType: 'segment'
  scope: string
  version: number
  metadata: EntityMetadata
  condition: UnomiCondition           // The segment's matching conditions
  memberCount?: number                // Computed, not always available
}

interface EntityMetadata {
  id: string
  name: string
  description?: string
  scope?: string
  tags: string[]
  systemTags: string[]
  enabled: boolean
  missingPlugins: boolean
  hidden: boolean
  readOnly: boolean
}
```

### 1.3 Event

```typescript
interface CdpEvent {
  id: string                          // Unomi itemId
  itemType: 'event'
  scope: string
  version: number
  eventType: string                   // e.g., "page_view", "purchase", "form_submit"
  profileId: string
  sessionId: string
  timeStamp: string                   // ISO 8601
  properties: Record<string, any>
  flattenedProperties: Record<string, any>
  source: ItemReference
  target: ItemReference
  persistent: boolean
}

interface ItemReference {
  itemId: string
  itemType: string
  scope: string
}

interface EventType {
  type: string
  count: number
  lastOccurrence?: string
}
```

### 1.4 Rule

```typescript
interface Rule {
  id: string                          // Unomi itemId
  itemType: 'rule'
  scope: string
  version: number
  metadata: EntityMetadata
  condition: UnomiCondition           // Trigger condition
  actions: RuleAction[]               // Actions to execute
  linkedItems: string[]
  raiseEventOnlyOnceForProfile: boolean
  raiseEventOnlyOnceForSession: boolean
  raiseEventOnlyOnce: boolean
  priority: number
}

interface RuleAction {
  actionType?: ActionType
  actionTypeId: string
  parameterValues?: Record<string, any>
}
```

### 1.5 Action Definition

```typescript
interface ActionDefinition {
  id: string                          // Unomi itemId
  itemType: 'actionType'
  scope: string
  version: number
  metadata: EntityMetadata
  actionExecutor: string
  parameters: DefinitionParameter[]
}

interface DefinitionParameter {
  id: string
  type: string
  multivalued: boolean
  defaultValue: string
  choiceListInitializerFilter: string
}
```

### 1.6 Condition Definition

```typescript
interface ConditionDefinition {
  id: string                          // Unomi itemId
  itemType: 'conditionType'
  scope: string
  version: number
  metadata: EntityMetadata
  conditionEvaluator: string
  queryBuilder: string
  parameters: DefinitionParameter[]
  parentCondition?: {
    conditionTypeId: string
    parameterValues?: Record<string, any>
  }
}
```

### 1.7 Goal

```typescript
interface Goal {
  id: string
  itemType: 'goal'
  scope: string
  version: number
  metadata: EntityMetadata
  startDate: string
  endDate: string
  entryCondition: UnomiCondition
  cost: number
  currency: string
  primaryGoal: string
  timezone: string
}

interface GoalReport {
  goalId: string
  entryCount: number
  targetCount: number
  conversionRate: number
  periodData: GoalPeriodPoint[]
}

interface GoalPeriodPoint {
  date: string
  entries: number
  conversions: number
  rate: number
}
```

### 1.8 Profile Property

```typescript
interface ProfileProperty {
  id: string                          // Unomi itemId
  itemType: 'propertyType'
  scope: string
  version: number
  metadata: EntityMetadata
  target: string                      // e.g., "profiles"
  valueTypeId: string                 // e.g., "string", "integer", "date", "boolean"
  valueType: ValueType
  defaultValue: string
  dateRanges?: DateRange[]
  numericRanges?: NumericRange[]
  ipRanges?: IpRange[]
  automaticMappingsFrom: string[]
  rank: number
  mergeStrategy: string               // e.g., "nonEmptyMergeStrategy", "addMergeStrategy"
  multivalued: boolean
  childPropertyTypes?: ProfileProperty[]
  protected: boolean
}

interface ValueType {
  id: string
  nameKey: string
  descriptionKey: string
  pluginId: number
  tags: string[]
}

interface DateRange {
  key: string
  to: Record<string, any>
}

interface NumericRange {
  key: string
  from: number
  to: number
}

interface IpRange {
  key: string
  from: string
  to: string
}
```

### 1.9 Session

```typescript
interface CdpSession {
  id: string                          // Unomi itemId
  itemType: 'session'
  scope: string
  version: number
  profileId: string
  properties: Record<string, any>
  systemProperties: Record<string, any>
  timeStamp: string                   // Start time (ISO 8601)
  lastEventDate: string               // Last event time (ISO 8601)
  size: number                        // Number of events
  duration: number                    // Duration in milliseconds
  originEventTypes: string[]
  originEventIds: string[]
}
```

### 1.10 Persona

```typescript
interface Persona {
  id: string                          // Unomi itemId
  itemType: 'persona'
  scope: string
  sessionId?: string
  properties: Record<string, any>
  systemProperties?: Record<string, any>
  segments?: string[]
  scores?: Record<string, number>
  consents?: Record<string, any>
}
```

### 1.11 List

```typescript
interface CdpList {
  id: string
  name: string
  description?: string
  scope: string
  type: string                        // e.g., "static"
  associatedItems: string[]           // Profile IDs
  memberCount?: number                // Computed
}
```

### 1.12 Label

```typescript
interface Label {
  id: string                          // UUID, stored in PostgreSQL
  name: string                        // Display name (e.g., "VIP", "At Risk")
  color: string                       // Hex color code (e.g., "#FF5733")
  description?: string                // Optional description
  organizationId: string              // Owning organization (scope)
  profileCount?: number               // Computed: number of profiles with this label
  createdAt: string                   // ISO 8601
  updatedAt: string                   // ISO 8601
}
```

**Storage**: Label registry in PostgreSQL via Prisma. Label-to-profile association via Unomi `profile.properties.tags` (string array).

### 1.13 Consent Record

```typescript
interface ConsentRecord {
  profileId: string                   // Unomi profile ID
  channel: ConsentChannel             // Communication channel
  status: ConsentStatus               // Current consent status
  statusDate: string                  // When status was last changed (ISO 8601)
  revokeDate?: string                 // When consent was revoked (if applicable)
  scope: string                       // Organization scope
}

type ConsentChannel = 'email' | 'sms' | 'whatsapp' | 'push'
type ConsentStatus = 'GRANTED' | 'DENIED' | 'REVOKED'

interface ConsentAuditEntry {
  id: string                          // UUID, stored in PostgreSQL
  profileId: string
  channel: ConsentChannel
  previousStatus: ConsentStatus
  newStatus: ConsentStatus
  changedBy: string                   // User who made the change
  changedAt: string                   // ISO 8601
  organizationId: string
}

interface ConsentStats {
  channel: ConsentChannel
  totalProfiles: number
  grantedCount: number
  deniedCount: number
  revokedCount: number
  optInRate: number                   // Percentage
}
```

**Storage**: Current consent state in Unomi `profile.consents`. Audit log in PostgreSQL via Prisma.

### 1.14 Scope

```typescript
interface CdpScope {
  id: string
  itemType: 'scope'
  scope: string
  version: number
  metadata: EntityMetadata
}
```

---

## 2. Shared Types

### 2.1 Unomi Condition System

```typescript
type UnomiCondition = BooleanCondition | ProfilePropertyCondition | GenericCondition

interface BooleanCondition {
  type: 'booleanCondition'
  parameterValues: {
    operator: 'and' | 'or'
    subConditions: UnomiCondition[]
  }
}

interface ProfilePropertyCondition {
  type: 'profilePropertyCondition'
  parameterValues: {
    propertyName: string              // e.g., "properties.email"
    comparisonOperator: string        // e.g., "equals", "contains", "greaterThan"
    propertyValue?: string
    propertyValueInteger?: number
    propertyValueDouble?: number
    propertyValueDate?: string        // ISO 8601
    propertyValueBoolean?: boolean
    propertyValueMulti?: any[]
  }
}

interface GenericCondition {
  type: string
  conditionTypeId?: string
  parameterValues?: Record<string, any>
}
```

### 2.2 Pagination & Search

```typescript
interface PaginatedRequest {
  offset?: number
  limit?: number
  sortby?: string
}

interface PaginatedResponse<T> {
  items: T[]
  total: number
  offset: number
  limit: number
}

interface SearchRequest extends PaginatedRequest {
  text?: string
  condition?: UnomiCondition
  forceRefresh?: boolean
  scrollTimeValidity?: string
  scrollIdentifier?: string
}
```

### 2.3 Dashboard Statistics

```typescript
interface CdpDashboardStats {
  totalProfiles: number
  totalSegments: number
  activeRules: number
  totalEvents24h: number
  totalGoals: number
  totalLists: number
  eventTrend: TrendPoint[]
}

interface TrendPoint {
  date: string
  count: number
}
```

---

## 3. Entity Relationships

```
Profile ──┬── has many ── Events
          ├── belongs to many ── Segments
          ├── has many ── Sessions ── has many ── Events
          ├── has many ── Labels (via properties.tags)
          ├── has many ── ConsentRecords (via profile.consents)
          └── has ── Scores

Segment ──┬── has ── Condition (UnomiCondition tree)
          └── referenced by ── Rules, Goals

Rule ──┬── has ── Condition (trigger)
       ├── has many ── Actions (each references ActionDefinition)
       └── references ── Segments, Profiles

Goal ──┬── has ── EntryCondition
       ├── has ── TargetCondition (via CampaignEvent)
       └── tied to ── Campaign

ProfileProperty ── defines schema for ── Profile.properties fields

ActionDefinition ── used by ── Rule.actions
ConditionDefinition ── used by ── Rule.condition, Segment.condition, Goal conditions

Persona ── test version of ── Profile

List ──── contains ── Profile IDs (static)

Label ──┬── metadata in ── PostgreSQL (name, color, description)
        └── applied to Profiles via ── Unomi properties.tags

ConsentRecord ──┬── current state in ── Unomi profile.consents
               └── audit history in ── PostgreSQL (ConsentAuditEntry)

Scope ── isolates all entities per ── Organization
```

---

## 4. Transformation Rules

### Unomi → Frontend (in `services/cdp.service.ts`)

Existing pattern from botbat-console — `normalizeProfile()` function in `pages/cdp/people/index.tsx`:

| Unomi Field | Frontend Field | Transform |
|-------------|---------------|-----------|
| `itemId` | `id` | Direct rename |
| `itemType` | `itemType` | Pass through |
| `systemProperties.lastUpdated` | `updatedAt` | ISO 8601 format |
| `properties.firstVisit` | `createdAt` | ISO 8601 format |
| `metadata.id` | `metadata.id` | Pass through |
| `metadata.enabled` | `metadata.enabled` | Default to `true` if missing |

### Frontend → Unomi (in `services/cdp.service.ts`)

| Frontend Field | Unomi Field | Transform |
|---------------|-------------|-----------|
| `id` | `itemId` | Direct rename |
| Form condition tree (react-querybuilder) | `condition` (Unomi format) | `utils/unomiTransform.ts` (existing) |
| Organization ID | `systemProperties.scope` | Auto-injected via `x-organization-id` header by Axios interceptor (`core/axios.ts`) |

### Notes on botbat-console Patterns

- **No separate DTO files** — interfaces are defined inline in `services/cdp.service.ts`
- **Normalization happens in components** — `normalizeProfile()` is called in page components after service calls; for new entities, consider moving normalization into the service methods for consistency
- **Condition transforms** — `utils/unomiTransform.ts` handles bidirectional conversion between react-querybuilder format and Unomi condition format; reuse for rules and goals
