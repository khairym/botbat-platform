# Data Model: Unomi-CPaaS Bidirectional Integration

**Feature Branch**: `015-unomi-cpaas-integration`
**Date**: 2026-02-10

## Entity Overview

```
┌──────────────────────────────────────────────────────────────┐
│                    Apache Unomi (CDP)                         │
│                                                              │
│  ┌─────────┐   has many   ┌─────────┐                       │
│  │ Profile │─────────────►│  Event  │                       │
│  │         │              └─────────┘                       │
│  │         │   belongs to  ┌─────────┐                       │
│  │         │◄─────────────│ Segment │                       │
│  │         │              └─────────┘                       │
│  │         │   computed    ┌─────────┐                       │
│  │         │─────────────►│  Score  │ (on profile)          │
│  │         │              └─────────┘                       │
│  │         │   stores      ┌─────────┐                       │
│  │         │─────────────►│ Consent │ (on profile)          │
│  │         │              └─────────┘                       │
│  │         │   within      ┌─────────┐                       │
│  │         │─────────────►│ Session │                       │
│  └─────────┘              └─────────┘                       │
│       ▲                                                      │
│       │ scoped to                                            │
│  ┌─────────┐                                                 │
│  │  Scope  │ (= organizationId)                             │
│  └─────────┘                                                 │
└──────────────────────────────────────────────────────────────┘
          ▲ events flow in              │ profile data read
          │                             ▼
┌──────────────────────────────────────────────────────────────┐
│                    CPaaS Platform                             │
│                                                              │
│  ┌──────────┐  ┌──────────────┐  ┌───────────────┐         │
│  │ Campaign │  │ Conversation │  │ Workflow/Flow │         │
│  │ (PG)     │  │ (PG)         │  │ (PG)          │         │
│  └──────────┘  └──────────────┘  └───────────────┘         │
└──────────────────────────────────────────────────────────────┘
```

---

## 1. Profile (Unomi)

Unified customer identity. Extended with CPaaS-specific traits and consent model.

### Schema

```typescript
interface UnomiProfile {
  itemId: string;           // Unomi-generated UUID
  itemType: "profile";
  
  systemProperties: {
    scope: string;          // organizationId (tenant isolation)
  };
  
  properties: {
    // Identity fields (used for resolution)
    phone: string;                // Primary phone (+E.164)
    email: string;                // Primary email
    whatsappId: string;           // WhatsApp identifier
    
    // Alternate identifiers (for merge/alias)
    alternatePhones: string[];    // Previous phone numbers
    alternateEmails: string[];    // Secondary emails
    
    // Demographics
    firstName: string;
    lastName: string;
    country: string;
    city: string;
    preferredLanguage: string;    // ISO 639-1 (e.g., "ar", "en")
    timezone: string;             // IANA timezone
    
    // CPaaS activity traits (auto-updated)
    lastContactedAt: string;      // ISO 8601 timestamp
    lastContactedChannel: string; // "whatsapp" | "email" | "sms"
    lastSeenAt: string;           // ISO 8601 timestamp
    totalCampaignsReceived: number;
    totalCampaignsOpened: number;
    totalReplies: number;
    
    // Business traits
    leadStage: string;            // "lead" | "mql" | "sql" | "opportunity" | "customer"
    lifetimeValue: number;        // Cumulative purchase value
    
    // Custom properties (organization-defined)
    [key: string]: any;
  };
  
  // Consent model: per-channel, per-purpose
  consents: {
    [channel: string]: {          // "whatsapp" | "email" | "sms" | "push"
      [purpose: string]: {        // "marketing" | "transactional" | "support"
        status: "GRANTED" | "DENIED" | "REVOKED";
        lastUpdate: string;       // ISO 8601
      };
    };
  };
  
  // Scores (computed by Unomi rules)
  scores: {
    [scoreName: string]: number;  // e.g., { lead: 85, supportPriority: 3 }
  };
  
  // Segment membership (read-only, computed by Unomi)
  segments: string[];             // Segment IDs
  
  mergedWith: string | null;      // If merged, points to surviving profile ID
}
```

### Validation Rules
- `phone`: Must be E.164 format when present
- `email`: Must be valid email format when present
- `consents.*.*.status`: Must be one of GRANTED, DENIED, REVOKED
- `scores.*`: Must be numeric, >= 0
- `systemProperties.scope`: Required, must match organization ID

### State Transitions
- **New Profile**: Created via identity resolution when no match found
- **Active Profile**: Accumulating events, traits updated
- **Merged Profile**: `mergedWith` set, all new events redirect to surviving profile

---

## 2. Event (Unomi)

Behavioral event recorded on a profile. New event types for CPaaS integration.

### Schema

```typescript
interface UnomiEvent {
  itemId: string;               // UUID
  itemType: "event";
  eventType: string;            // See event type catalog below
  scope: string;                // organizationId
  profileId: string;            // Target profile
  sessionId: string;            // Session context (optional)
  timeStamp: string;            // ISO 8601
  
  source: {
    itemId: string;             // Source identifier (e.g., "botbat-platform")
    itemType: string;           // "site" | "campaign" | "conversation" | "flow"
    scope: string;              // organizationId
  };
  
  target: {
    itemId: string;             // Target identifier (e.g., campaignId, flowId)
    itemType: string;           // "campaign" | "message" | "flow" | "conversation"
    scope: string;              // organizationId
  };
  
  properties: {
    // Common properties (all events)
    channel: string;            // "whatsapp" | "email" | "sms" | "web" | "push"
    tenantId: string;           // organizationId (redundant with scope for querying)
    contactId: string;          // CPaaS contact ID
    
    // Event-specific properties (varies by eventType)
    [key: string]: any;
  };
}
```

### Event Type Catalog

| Event Type | Source | Properties | FR |
|---|---|---|---|
| `campaign.sent` | Campaign execution | campaignId, templateId, messageId, channel | FR-001 |
| `campaign.delivered` | Channel webhook | campaignId, templateId, messageId, channel | FR-001 |
| `campaign.read` | Channel webhook | campaignId, templateId, messageId, channel | FR-001 |
| `campaign.failed` | Campaign execution | campaignId, templateId, messageId, channel, errorCode, errorMessage | FR-001 |
| `campaign.bounced` | Channel webhook | campaignId, templateId, messageId, channel, bounceReason | FR-001 |
| `message.received` | Inbound handler | channel, messageType, conversationId | FR-002 |
| `conversation.started` | Conversation module | conversationId, channel, source | FR-003 |
| `conversation.escalated` | Conversation module | conversationId, reason, agentId | FR-003 |
| `conversation.resolved` | Conversation module | conversationId, resolution, duration | FR-003 |
| `flow.step.completed` | Workflow runtime | flowId, stepId, outcome | FR-004 |
| `flow.error` | Workflow runtime | flowId, stepId, errorType, errorMessage | FR-004 |
| `consent.updated` | Consent service | channel, purpose, previousStatus, newStatus | FR-005 |
| `inbox.handoff_to_agent` | Inbox module | conversationId, reason, agentId | FR-003 |

---

## 3. Segment (Unomi)

Dynamic audience definition. Extended with compound eligibility and score conditions.

### Schema

```typescript
interface UnomiSegment {
  itemId: string;
  itemType: "segment";
  
  metadata: {
    id: string;
    name: string;
    description: string;
    scope: string;              // organizationId
  };
  
  condition: UnomiCondition;    // See condition types below
}

// Condition types for compound eligibility (FR-016)
type UnomiCondition =
  | ProfilePropertyCondition
  | BooleanCondition
  | ProfileScoreCondition
  | EventOccurrenceCondition;

interface BooleanCondition {
  type: "booleanCondition";
  parameterValues: {
    operator: "and" | "or";
    subConditions: UnomiCondition[];
  };
}

interface ProfilePropertyCondition {
  type: "profilePropertyCondition";
  parameterValues: {
    propertyName: string;       // e.g., "properties.country"
    comparisonOperator: string; // "equals", "greaterThan", "lessThan", "exists", etc.
    propertyValue: any;
  };
}

interface ProfileScoreCondition {
  type: "profileScoreCondition";  // FR-021
  parameterValues: {
    scoreName: string;          // e.g., "lead"
    comparisonOperator: string; // "greaterThan", "lessThan", "equals"
    scoreValue: number;         // e.g., 30
  };
}

interface EventOccurrenceCondition {
  type: "eventOccurrenceCondition";
  parameterValues: {
    eventType: string;          // e.g., "campaign.delivered"
    minimumCount: number;
    maximumCount: number;
    sinceDate: string;          // ISO 8601
  };
}
```

---

## 4. Score (Unomi Rule-Based)

Scores are computed on profiles by Unomi rules with scoring actions.

### Schema

```typescript
// A scoring rule is a Unomi Rule with score-specific actions
interface ScoringRule {
  itemId: string;
  itemType: "rule";
  
  metadata: {
    id: string;
    name: string;               // e.g., "Lead Score: Campaign Reply"
    description: string;
    scope: string;              // organizationId
    tags: string[];             // ["scoring", "lead"]
  };
  
  // When this condition matches...
  condition: UnomiCondition;    // e.g., event type = "message.received"
  
  // ...perform these actions
  actions: ScoringAction[];
}

interface ScoringAction {
  type: "incrementScoresAction";
  parameterValues: {
    scoreName: string;          // e.g., "lead"
    scoreValue: number;         // e.g., 5 (increment by 5)
  };
}

// Score definition (management UI entity, not a Unomi entity)
interface ScoreDefinition {
  id: string;                   // Score name (e.g., "lead", "supportPriority")
  name: string;                 // Display name
  description: string;
  organizationId: string;
  rules: ScoringRuleSummary[];  // Associated rules
  createdAt: string;
  updatedAt: string;
}

interface ScoringRuleSummary {
  ruleId: string;
  name: string;
  condition: string;            // Human-readable description
  scoreValue: number;           // Points awarded
}
```

---

## 5. Consent (On Profile)

Per-channel, per-purpose consent record stored as profile properties.

### Schema

```typescript
// Consent structure on profile (see Profile.consents above)
interface ConsentRecord {
  status: "GRANTED" | "DENIED" | "REVOKED";
  lastUpdate: string;           // ISO 8601
}

// Consent audit entry (PostgreSQL, existing table)
interface ConsentAuditEntry {
  id: string;
  profileId: string;
  channel: string;              // "whatsapp" | "email" | "sms" | "push"
  purpose: string;              // "marketing" | "transactional" | "support"
  previousStatus: string;
  newStatus: string;
  changedBy: string;            // User ID or "system"
  organizationId: string;
  createdAt: Date;
}

// Organization consent policy (PostgreSQL, new)
interface OrganizationConsentPolicy {
  id: string;
  organizationId: string;
  defaultPolicy: "opt-in" | "opt-out";  // FR-014
  channels: {
    [channel: string]: {
      [purpose: string]: "opt-in" | "opt-out";  // Override per channel/purpose
    };
  };
  createdAt: Date;
  updatedAt: Date;
}
```

---

## 6. Session (Unomi)

Time-bounded interaction context. Used for attribution.

### Schema

```typescript
interface UnomiSession {
  itemId: string;
  itemType: "session";
  scope: string;                // organizationId
  profileId: string;
  timeStamp: string;            // Start time
  lastEventDate: string;        // Last activity
  duration: number;             // Milliseconds
  
  properties: {
    channel: string;            // Channel that started the session
    source: string;             // "campaign" | "conversation" | "web"
    sourceId: string;           // campaignId, conversationId, etc.
  };
}
```

---

## 7. CdpEvent (Internal Message)

Internal message format for events flowing through RabbitMQ to botbat-camel.

### Schema

```typescript
// Published to RabbitMQ `Camel-cdp-pipeline` queue
interface CdpPipelineMessage {
  action: "event-track" | "profile-enrich" | "segment-evaluate";
  
  payload: {
    // For event-track action
    event?: {
      eventType: string;
      scope: string;            // organizationId
      profileId?: string;       // If known (from identity resolution)
      sessionId?: string;
      
      // Contact identifiers (for resolution if profileId unknown)
      contactIdentifiers?: {
        phone?: string;
        email?: string;
        whatsappId?: string;
      };
      
      source: {
        itemId: string;
        itemType: string;
        scope: string;
      };
      
      target: {
        itemId: string;
        itemType: string;
        scope: string;
      };
      
      properties: Record<string, any>;
    };
    
    // For profile-enrich action
    profileUpdate?: {
      profileId: string;
      scope: string;
      properties: Record<string, any>;
    };
  };
  
  metadata: {
    timestamp: string;
    source: string;             // "campaign-module" | "conversation-module" | "workflow-module"
    correlationId: string;      // For tracing
    organizationId: string;
  };
}
```

---

## 8. Identity Resolution Cache (Redis)

Short-lived cache for resolved profile mappings during campaign execution.

### Schema

```typescript
// Redis key pattern: `cdp:identity:{organizationId}:{identifier}`
// TTL: 1 hour (per campaign execution)

interface IdentityResolutionEntry {
  profileId: string;            // Unomi profile ID
  identifiers: {
    phone?: string;
    email?: string;
    whatsappId?: string;
  };
  resolvedAt: string;           // ISO 8601
  consent: {                    // Cached consent state
    [channel: string]: {
      [purpose: string]: "GRANTED" | "DENIED" | "REVOKED";
    };
  };
}
```

---

## Relationships Summary

| From | To | Relationship | Cardinality |
|---|---|---|---|
| Profile | Event | has many | 1:N |
| Profile | Segment | belongs to many | M:N |
| Profile | Score | has many | 1:N (scores map) |
| Profile | Consent | has many | 1:N (consent map) |
| Profile | Session | has many | 1:N |
| Segment | Profile | contains many | M:N |
| ScoringRule (Rule) | Profile | modifies | 1:N |
| Campaign (PG) | Profile (Unomi) | targets via segment | M:N |
| Campaign (PG) | Event (Unomi) | generates | 1:N |
| ConsentPolicy (PG) | Organization | belongs to | 1:1 |

## Migration Notes

### Consent Model Migration
Existing consent data uses channel-only keys:
```json
// Current: { "email": { "status": "GRANTED", "lastUpdate": "..." } }
// New:     { "email": { "marketing": { "status": "GRANTED", "lastUpdate": "..." } } }
```

**Migration strategy**: Treat existing channel-level consents as `marketing` purpose. Add migration script that restructures `consents` property on all existing profiles.
