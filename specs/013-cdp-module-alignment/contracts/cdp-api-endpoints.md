# CDP API Endpoint Contracts

**Feature Branch**: `013-cdp-module-alignment`
**Date**: 2026-02-07

This document maps the **actual backend endpoints** that both frontends must use. All paths are relative to the API base URL and include the global `api/v1` prefix.

---

## Profiles

### Search Profiles
```
POST api/v1/profiles/search
Content-Type: application/json

Request Body (SearchProfilesDto):
{
  "offset": 0,          // number, default 0
  "limit": 50,          // number, default 50
  "condition": { ... }, // Unomi condition object (optional)
  "sortby": "string"    // sort field (optional)
}

Response 200:
{
  "list": Profile[],
  "offset": 0,
  "pageSize": 50,
  "totalSize": 1234,
  "totalSizeRelation": "EQUAL"
}
```

### Get Profile
```
GET api/v1/profiles/:profileId

Response 200: Profile (Unomi format)
{
  "itemId": "string",
  "itemType": "profile",
  "version": 1,
  "properties": { ... },
  "systemProperties": { ... },
  "segments": ["seg-1", "seg-2"],
  "scores": { "engagement": 42 },
  "consents": { ... }
}
```

### Create Profile
```
POST api/v1/profiles
Content-Type: application/json

Request Body (CreateProfileDto):
{
  "properties": { "firstName": "John", "email": "john@example.com", ... }
}

Response 201: Profile
```

### Update Profile
```
PUT api/v1/profiles/:profileId
Content-Type: application/json

Request Body (UpdateProfileDto):
{
  "properties": { ... }
}

Response 200: Profile
```

### Delete Profile
```
DELETE api/v1/profiles/:profileId

Response 200: void
```

### Get Profile Count
```
GET api/v1/profiles/count

Response 200: { "count": number }
```

### Export Profiles
```
POST api/v1/profiles/export
Content-Type: application/json

Request Body (ExportProfilesDto):
{
  // Export filter criteria
}

Response 200: Export result
```

---

## Segments

### List Segments
```
GET api/v1/segments?offset=0&size=50

Response 200: Segment[] (Unomi format with metadata + condition)
```

### Create Segment
```
POST api/v1/segments
Content-Type: application/json

Request Body (CreateSegmentDto):
{
  "metadata": {
    "id": "seg-unique-id",
    "name": "Segment Name",
    "description": "Description",
    "scope": "organization-scope",
    "tags": [],
    "enabled": true
  },
  "itemType": "segment",
  "condition": {
    "type": "booleanCondition",
    "parameterValues": {
      "operator": "and",
      "subConditions": [
        {
          "type": "profilePropertyCondition",
          "parameterValues": {
            "propertyName": "properties.email",
            "comparisonOperator": "exists"
          }
        }
      ]
    }
  }
}

Response 201: Segment
```

### Update Segment
```
PUT api/v1/segments/:id
Content-Type: application/json

Request Body:
{
  "metadata": { "name": "Updated Name", ... },
  "condition": { ... }
}

Response 200: Segment
```

### Delete Segment
```
DELETE api/v1/segments/:id

Response 200: void
```

### Get Segment Profiles (Members)
```
GET api/v1/segments/:id/profiles?offset=0&limit=50

Response 200: Profile[] (profiles belonging to this segment)
```

### Get Segment Impacted Profiles
```
GET api/v1/segments/:id/impacted?offset=0&size=50

Response 200: Profile[] (profiles impacted by segment changes)
```

### Get Segment Count
```
GET api/v1/segments/count

Response 200: { "count": number }
```

### Query Segments
```
POST api/v1/segments/query
Content-Type: application/json

Request Body: { condition query }

Response 200: Segment[]
```

---

## Events

### Get Event by ID
```
GET api/v1/events/:id

Response 200: Event (Unomi format)
```

### Get All Event Types
```
GET api/v1/events/types/all

Response 200: string[] (event type identifiers)
```

### Search Events
```
POST api/v1/events/search
Content-Type: application/json

Request Body:
{
  "offset": 0,
  "limit": 50,
  "condition": { ... },  // Unomi condition for filtering
  "sortby": "string"
}

Response 200: {
  "list": Event[],
  "offset": 0,
  "pageSize": 50,
  "totalSize": number
}
```

### Collect Events (POST)
```
POST api/v1/events/eventcollector
Content-Type: application/json

Request Body (EventsRequestDto):
{
  "sessionId": "string",
  "profileId": "string",
  "events": [
    {
      "eventType": "string",
      "properties": { ... },
      "source": { ... },
      "target": { ... }
    }
  ]
}

Response 200: void
```

---

## Profile Properties

### Get All Properties
```
GET api/v1/Profiles-properties/properties

Response 200: PropertyType[]
```

### Create Property
```
POST api/v1/Profiles-properties/properties
Content-Type: application/json

Request Body (PropertyTypeDto): { ... }

Response 201: PropertyType
```

### Bulk Create/Update Properties
```
POST api/v1/Profiles-properties/properties/bulk
Content-Type: application/json

Request Body (CreatePropertyTypeDto): { ... }

Response 200: PropertyType[]
```

---

## Sessions

### Get Profile Sessions
```
GET api/v1/session/profiles/:profileId/sessions?offset=0&size=50

Response 200: Session[]
```

### Get Session Events
```
GET api/v1/session/sessions/:sessionId/events?offset=0&size=50

Response 200: Event[]
```

---

## Endpoints That DO NOT Exist in Backend

The following endpoints are referenced by frontend code but have no backend controller:

| Expected Endpoint | Referenced By | Resolution |
|---|---|---|
| `*/cdp/labels` (any method) | Both frontends | No labels controller — show "coming soon" or use profile properties |
| `*/cdp/consent` (any method) | Both frontends | No consent controller — show "coming soon" or use profile consents field |
| `*/cdp/profiles/stats` | botbat-console | Use `GET /profiles/count` instead |
| `*/cdp/profiles/import` | botbat-console | No import endpoint |
| `*/segments/preview` | botbat-console | Use segment query with test conditions |
| `*/segments/:id/toggle` | botbat-console | Use `PUT /segments/:id` with `metadata.enabled` toggle |
| `*/segments/:id/recalculate` | Both frontends | No recalculate endpoint |
| `*/cdp/analytics/insights` | botbat-console | No analytics endpoint |
| `*/cdp/profiles/:id/events` | botbat-console | Use `POST /events/search` with profileId condition |
