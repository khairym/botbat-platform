# CDP Frontend API Contracts

**Feature**: 014-cdp-suite-ui
**Date**: 2026-02-08

This document defines the API contracts that the CDP Suite UI consumes. All endpoints are **existing backend endpoints** — no new backend development is required.

**Base URL**: Configured via `VITE_API_BASE_URL` environment variable
**Auth**: Bearer JWT token (auto-injected by interceptor)
**Org Scope**: `X-Organization-Id` header (auto-injected by interceptor)

---

## 1. Profiles API

### GET /api/v1/profiles/count
Get total profile count for the organization.

**Response**: `number`

### POST /api/v1/profiles
Create a new profile.

**Request Body**:
```json
{
  "properties": {
    "firstName": "string",
    "lastName": "string",
    "email": "string",
    "phone": "string",
    ...any custom properties
  }
}
```

**Response**: Unomi profile object

### GET /api/v1/profiles/:profileId
Get a single profile by ID.

**Response**: Unomi profile object

### PUT /api/v1/profiles/:profileId
Update an existing profile.

**Request Body**: Same as create (partial updates supported)

**Response**: Updated Unomi profile object

### DELETE /api/v1/profiles/:profileId
Delete a profile.

**Response**: `204 No Content`

### POST /api/v1/profiles/search
Search profiles with conditions.

**Request Body**:
```json
{
  "offset": 0,
  "limit": 50,
  "condition": {
    "type": "booleanCondition",
    "parameterValues": {
      "operator": "and",
      "subConditions": [
        {
          "type": "profilePropertyCondition",
          "parameterValues": {
            "propertyName": "properties.firstName",
            "comparisonOperator": "equals",
            "propertyValue": "John"
          }
        }
      ]
    }
  },
  "sortby": "properties.lastName:asc"
}
```

**Response**: `{ list: Profile[], scrollIdentifier: string, scrollSize: number }`

### POST /api/v1/profiles/export
Export profiles matching conditions.

**Request Body**: Same as search

**Response**: Export metadata with download URL

---

## 2. Segments API

### GET /api/v1/segments?offset=0&size=50
List all segments (paginated, client-side scope filtering).

**Response**: `SegmentMetadata[]`

### POST /api/v1/segments
Create a new segment.

**Request Body**:
```json
{
  "itemType": "segment",
  "metadata": {
    "id": "my-segment",
    "name": "My Segment",
    "description": "Optional description",
    "enabled": true
  },
  "condition": {
    "type": "booleanCondition",
    "parameterValues": {
      "operator": "and",
      "subConditions": [...]
    }
  }
}
```

**Response**: Created segment object

### PUT /api/v1/segments/:id
Update a segment.

**Request Body**: Full segment object

**Response**: Updated segment object

### DELETE /api/v1/segments/:id
Delete a segment.

**Response**: `204 No Content`

### GET /api/v1/segments/:id/profiles?offset=0&limit=50
Get profiles belonging to a segment.

**Response**: `Profile[]`

### GET /api/v1/segments/:id/impacted?offset=0&size=50
Get profiles impacted by segment conditions.

**Response**: `Profile[]`

### GET /api/v1/segments/count?id=:id
Get count of profiles in a segment.

**Response**: `number`

### POST /api/v1/segments/query
Query segments with conditions.

**Request Body**: Unomi condition object

**Response**: `Segment[]`

---

## 3. Events API

### GET /api/v1/events/:id
Get a single event by ID.

**Response**: Unomi event object

### GET /api/v1/events/types/all
Get all known event types.

**Response**: `string[]`

### POST /api/v1/events/search
Search events with filters.

**Request Body**:
```json
{
  "offset": 0,
  "limit": 50,
  "condition": {
    "type": "booleanCondition",
    "parameterValues": {
      "operator": "and",
      "subConditions": [
        {
          "type": "eventPropertyCondition",
          "parameterValues": {
            "propertyName": "eventType",
            "comparisonOperator": "equals",
            "propertyValue": "page_view"
          }
        }
      ]
    }
  },
  "sortby": "timeStamp:desc"
}
```

**Response**: `{ list: Event[], scrollIdentifier: string }`

### POST /api/v1/events/eventcollector
Collect events (track new events).

**Request Body**:
```json
{
  "events": [
    {
      "eventType": "custom_event",
      "scope": "org-uuid",
      "profileId": "profile-123",
      "source": { "itemId": "source-1", "itemType": "site", "scope": "org-uuid" },
      "target": { "itemId": "page-1", "itemType": "page", "scope": "org-uuid" },
      "properties": { "key": "value" }
    }
  ],
  "sessionId": "session-123"
}
```

**Response**: `{ processedEvents: number }`

---

## 4. Rules API

### GET /api/v1/rules
Get all rules.

**Response**: `Rule[]`

### POST /api/v1/rules
Create or update a rule.

**Request Body**:
```json
{
  "itemId": "my-rule",
  "itemType": "rule",
  "scope": "org-uuid",
  "version": 1,
  "metadata": {
    "id": "my-rule",
    "name": "My Rule",
    "description": "Trigger on purchase",
    "enabled": true,
    "tags": [],
    "systemTags": [],
    "missingPlugins": false,
    "hidden": false,
    "readOnly": false
  },
  "condition": {
    "type": "booleanCondition",
    "parameterValues": {
      "operator": "and",
      "subConditions": [...]
    }
  },
  "actions": [
    {
      "actionTypeId": "setPropertyAction",
      "parameterValues": {
        "setPropertyName": "properties.vip",
        "setPropertyValue": true
      }
    }
  ],
  "linkedItems": [],
  "raiseEventOnlyOnceForProfile": false,
  "raiseEventOnlyOnceForSession": false,
  "raiseEventOnlyOnce": false,
  "priority": 0
}
```

**Response**: Created/updated rule object

### DELETE /api/v1/rules/:id
Delete a rule.

**Response**: `204 No Content`

### POST /api/v1/rules/query/detailed
Query rules with conditions.

**Request Body**:
```json
{
  "text": "",
  "offset": 0,
  "limit": 50,
  "sortby": "metadata.name:asc",
  "condition": null,
  "forceRefresh": false
}
```

**Response**: `{ list: Rule[], totalSize: number }`

---

## 5. Definitions API

### Actions

#### GET /api/v1/definitions/actions
Get all action definitions.

**Response**: `ActionDefinition[]`

#### POST /api/v1/definitions/actions
Create an action definition.

**Request Body**:
```json
{
  "itemId": "myAction",
  "itemType": "actionType",
  "scope": "org-uuid",
  "version": 1,
  "metadata": { ... },
  "actionExecutor": "myActionExecutor",
  "parameters": [
    { "id": "param1", "type": "string", "multivalued": false, "defaultValue": "" }
  ]
}
```

#### GET /api/v1/definitions/actions/:id
Get action definition by ID.

#### DELETE /api/v1/definitions/actions/:id
Delete action definition.

#### GET /api/v1/definitions/actions/:id/tags
Get tags for an action definition.

#### GET /api/v1/definitions/actions/systemTags/:tagId
Get actions by system tag.

### Conditions

#### GET /api/v1/definitions/conditions
Get all condition definitions.

**Response**: `ConditionDefinition[]`

#### POST /api/v1/definitions/conditions
Create a condition definition.

**Request Body**: Same structure as action but with `conditionEvaluator` and `queryBuilder` instead of `actionExecutor`.

#### GET /api/v1/definitions/conditions/:id
Get condition definition by ID.

#### DELETE /api/v1/definitions/conditions/:id
Delete condition definition.

#### GET /api/v1/definitions/conditions/tags/:conditionId
Get conditions by tag.

#### GET /api/v1/definitions/conditions/systemTags/:tagId
Get conditions by system tag.

---

## 6. Goals API

### POST /api/v1/goals
Create a new goal.

**Request Body**:
```json
{
  "itemId": "my-goal",
  "itemType": "goal",
  "scope": "org-uuid",
  "version": 1,
  "metadata": { ... },
  "startEvent": { "type": "...", "parameterValues": {...} },
  "targetEvent": { "type": "...", "parameterValues": {...} },
  "campaignId": "campaign-123"
}
```

### GET /api/v1/goals/:id
Get goal by ID.

### DELETE /api/v1/goals/:id
Delete a goal.

### POST /api/v1/goals/query
Query goals with conditions.

**Request Body**: Standard search request

### POST /api/v1/goals/:id/report
Generate a goal conversion report.

**Response**: Goal report with conversion funnel data

---

## 7. Profile Properties API

### GET /api/v1/Profiles-properties/properties
Get all profile property definitions.

**Response**: `ProfileProperty[]`

### POST /api/v1/Profiles-properties/properties
Create a new profile property definition.

**Request Body**:
```json
{
  "itemId": "customProp",
  "itemType": "propertyType",
  "scope": "org-uuid",
  "version": 1,
  "metadata": { ... },
  "target": "profiles",
  "valueTypeId": "string",
  "valueType": { "id": "string", "nameKey": "...", "descriptionKey": "..." },
  "defaultValue": "",
  "automaticMappingsFrom": [],
  "rank": 0,
  "mergeStrategy": "nonEmptyMergeStrategy",
  "multivalued": false,
  "protected": false
}
```

### POST /api/v1/Profiles-properties/properties/bulk
Bulk create/update profile properties.

### GET /api/v1/Profiles-properties/properties/tags/:propertyId
Get property tags.

### GET /api/v1/Profiles-properties/properties/systemTags/:propertyId
Get property system tags.

### GET /api/v1/Profiles-properties/properties/mappings/:propertyId
Get property automatic mappings.

---

## 8. Sessions API

### GET /api/v1/session/sessions
Get all sessions.

### POST /api/v1/session/sessions
Create a new session.

### GET /api/v1/session/sessions/:id
Get session by ID.

### DELETE /api/v1/session/sessions/:id
Delete a session.

### GET /api/v1/session/profiles/:profileId/sessions?offset=0&size=50
Get sessions for a specific profile.

**Response**: `CdpSession[]`

### POST /api/v1/session/search/sessions
Search sessions with conditions.

### GET /api/v1/session/sessions/:sessionId/events?offset=0&size=50
Get events within a session.

**Response**: `CdpEvent[]`

---

## 9. Personas API

### GET /api/v1/Personas
List all personas.

**Response**: `Persona[]`

### POST /api/v1/Personas
Create a persona.

**Request Body**:
```json
{
  "itemId": "test-persona-1",
  "itemType": "persona",
  "properties": {
    "firstName": "Test",
    "lastName": "User",
    "email": "test@example.com"
  },
  "segments": [],
  "scores": null,
  "consents": {}
}
```

### GET /api/v1/Personas/:id
Get persona by ID.

### PUT /api/v1/Personas/:id
Update a persona.

### DELETE /api/v1/Personas/:id
Delete a persona.

### POST /api/v1/Personas/search
Search personas.

### POST /api/v1/Personas/personasWithSessions
Create persona with associated sessions.

---

## 10. Lists API

### GET /api/v1/lists
Get all lists.

**Response**: `CdpList[]`

### POST /api/v1/lists
Create a new list.

**Request Body**:
```json
{
  "name": "VIP Customers",
  "description": "Manually curated VIP list",
  "scope": "org-uuid",
  "type": "static",
  "associatedItems": ["profile-id-1", "profile-id-2"]
}
```

### GET /api/v1/lists/:id
Get list by ID.

### DELETE /api/v1/lists/:id
Delete a list.

---

## 11. Campaigns API

### POST /api/v1/campaign/goals
Create a campaign goal.

### GET /api/v1/campaign/:id
Get campaign goal by ID.

### DELETE /api/v1/campaign/:id
Delete a campaign.

### POST /api/v1/campaign/search
Search campaign goals.

### POST /api/v1/campaign/events
Create a campaign event.

### GET /api/v1/campaign/events/:id
Get campaign event by ID.

### POST /api/v1/campaign/events/search
Search campaign events.

---

## 12. Labels API (NEW — requires backend implementation)

### GET /api/v1/labels
List all labels for the organization.

**Response**: `Label[]`

```json
[
  {
    "id": "uuid",
    "name": "VIP",
    "color": "#FF5733",
    "description": "High-value customers",
    "organizationId": "org-uuid",
    "profileCount": 42,
    "createdAt": "2026-02-08T12:00:00.000Z",
    "updatedAt": "2026-02-08T12:00:00.000Z"
  }
]
```

### POST /api/v1/labels
Create a new label.

**Request Body**:
```json
{
  "name": "VIP",
  "color": "#FF5733",
  "description": "High-value customers"
}
```

**Response**: Created `Label` object

### PUT /api/v1/labels/:id
Update label metadata.

**Request Body**:
```json
{
  "name": "VIP Gold",
  "color": "#FFD700",
  "description": "Updated description"
}
```

### DELETE /api/v1/labels/:id
Delete a label. Optionally removes it from all tagged profiles.

**Query Params**: `?removeFromProfiles=true` (default: false)

**Response**: `204 No Content`

### POST /api/v1/labels/:id/profiles
Apply label to one or more profiles (batch).

**Request Body**:
```json
{
  "profileIds": ["profile-1", "profile-2", "profile-3"]
}
```

**Response**: `{ applied: number, failed: number }`

### DELETE /api/v1/labels/:id/profiles
Remove label from one or more profiles (batch).

**Request Body**:
```json
{
  "profileIds": ["profile-1", "profile-2"]
}
```

### GET /api/v1/labels/:id/profiles?offset=0&limit=50
Get profiles tagged with this label (paginated).

**Response**: `{ profiles: Profile[], total: number }`

**Storage**: Label metadata in PostgreSQL via Prisma. Label-to-profile association stored in Unomi `profile.properties.tags` (string array).

---

## 13. Consent API (NEW — requires backend implementation)

### GET /api/v1/consent/stats
Get aggregate consent statistics per channel for the organization.

**Response**:
```json
{
  "channels": [
    {
      "channel": "email",
      "totalProfiles": 5000,
      "grantedCount": 3500,
      "deniedCount": 1000,
      "revokedCount": 500,
      "optInRate": 70.0
    },
    {
      "channel": "sms",
      "totalProfiles": 5000,
      "grantedCount": 2000,
      "deniedCount": 2500,
      "revokedCount": 500,
      "optInRate": 40.0
    }
  ],
  "overallOptInRate": 55.0,
  "totalProfiles": 5000
}
```

### GET /api/v1/consent/profiles/:profileId
Get consent records for a specific profile.

**Response**:
```json
{
  "profileId": "profile-123",
  "consents": [
    {
      "channel": "email",
      "status": "GRANTED",
      "statusDate": "2026-01-15T10:30:00.000Z",
      "revokeDate": null
    },
    {
      "channel": "sms",
      "status": "REVOKED",
      "statusDate": "2026-02-01T08:00:00.000Z",
      "revokeDate": "2026-02-01T08:00:00.000Z"
    }
  ]
}
```

### PUT /api/v1/consent/profiles/:profileId
Update consent for a profile. Creates an audit entry.

**Request Body**:
```json
{
  "channel": "email",
  "status": "REVOKED"
}
```

**Response**: Updated consent record

### GET /api/v1/consent/history/:profileId
Get consent change history (audit trail) for a profile.

**Response**:
```json
{
  "profileId": "profile-123",
  "history": [
    {
      "id": "audit-uuid",
      "channel": "email",
      "previousStatus": "GRANTED",
      "newStatus": "REVOKED",
      "changedBy": "user@example.com",
      "changedAt": "2026-02-01T08:00:00.000Z"
    }
  ]
}
```

### POST /api/v1/consent/export
Export consent records for compliance reporting.

**Request Body**:
```json
{
  "channels": ["email", "sms"],
  "status": "REVOKED",
  "dateRange": {
    "from": "2026-01-01",
    "to": "2026-02-08"
  }
}
```

**Response**: CSV download or export job ID

**Storage**: Current consent state in Unomi `profile.consents`. Audit log in PostgreSQL via Prisma.

---

## 14. Scopes API (Internal)

### GET /api/v1/scopes
Get all scopes.

### POST /api/v1/scopes
Create a new scope.

### GET /api/v1/scopes/:id
Get scope by ID.

### DELETE /api/v1/scopes/:id
Delete a scope.

---

## Common Headers (Auto-Injected)

```
Authorization: Bearer {jwt_token}
X-Organization-Id: {organization_uuid_v4}
Content-Type: application/json
```

## Error Response Format

```json
{
  "statusCode": 400,
  "message": "Error description",
  "timestamp": "2026-02-08T12:00:00.000Z"
}
```

Common status codes:
- `400` - Invalid request (bad UUID, missing required fields)
- `401` - Unauthorized (missing/expired JWT)
- `403` - Forbidden (missing organization header)
- `404` - Entity not found (or not in scope)
- `500` - Internal server error (Unomi unreachable)
