# Data Model: CDP Module Frontend Alignment

**Feature Branch**: `013-cdp-module-alignment`
**Date**: 2026-02-07

## Entities

### Profile (Backend/Unomi Format — Source of Truth)

The backend returns profiles in Apache Unomi format. Both frontends must normalize from this shape.

```
Profile (Unomi)
├── itemId: string (unique identifier)
├── itemType: "profile"
├── version: number
├── properties: Record<string, any>
│   ├── firstName: string
│   ├── lastName: string
│   ├── email: string
│   ├── phone: string
│   ├── age: number
│   ├── gender: string
│   ├── city: string
│   ├── country: string
│   ├── countryName: string
│   ├── zipCode: string
│   ├── nbOfVisits: number
│   ├── firstVisit: ISO8601
│   ├── lastVisit: ISO8601
│   └── [any custom properties]
├── systemProperties: Record<string, any>
│   └── lastUpdated: ISO8601
├── segments: string[] (segment IDs the profile belongs to)
├── scores: Record<string, number>
│   └── engagement: number
├── consents: Record<string, ConsentValue>
├── mergedWith: string | null
└── anonymousProfile: boolean
```

### Profile (botbat-console UI Model)

```
Profile (UI)
├── id: string (mapped from itemId)
├── firstName: string (from properties.firstName)
├── lastName: string (from properties.lastName)
├── email: string (from properties.email)
├── phone: string (from properties.phone)
├── avatar: string (generated)
├── location: { city, country }
├── labels: Label[]
├── lastActivity: ISO8601 (from systemProperties.lastUpdated)
├── createdAt: ISO8601 (from properties.firstVisit)
├── channels: string[]
├── status: "active" | "inactive"
├── properties: Record<string, any> (raw pass-through)
├── segments: string[]
└── scores: { engagement, lifecycle, totalInteractions }
```

### Profile (console-v2 Domain Model)

```
Profile (Domain)
├── id: string (mapped from itemId)
├── organizationId: string (from X-Organization-ID header context)
├── externalId: string (from properties or identifier)
├── identifiers: ProfileIdentifier[]
│   └── { type: IdentifierType, value: string, primary: boolean, verifiedAt?: Date }
├── attributes: Record<string, unknown> (mapped from properties)
├── segments: string[]
├── events: ProfileEvent[] (loaded separately)
├── score: number (from scores.engagement)
├── createdAt: Date (from properties.firstVisit)
├── updatedAt: Date (from systemProperties.lastUpdated)
└── lastActivityAt: Date (from systemProperties.lastUpdated)
```

### Transformation: Unomi → botbat-console UI

```
itemId            → id
properties.firstName → firstName
properties.lastName  → lastName
properties.email     → email
properties.phone     → phone
properties.city + properties.country → location
systemProperties.lastUpdated → lastActivity
properties.firstVisit → createdAt
scores.engagement → scores.engagement
properties.nbOfVisits → scores.totalInteractions
segments          → segments (pass-through)
properties        → properties (pass-through)
```

### Transformation: Unomi → console-v2 Domain

```
itemId            → id
X-Organization-ID → organizationId
properties.email  → identifiers[0] { type: 'email', value, primary: true }
properties.phone  → identifiers[1] { type: 'phone', value, primary: false }
properties        → attributes (rename key)
segments          → segments (pass-through)
scores.engagement → score
properties.firstVisit → createdAt
systemProperties.lastUpdated → updatedAt, lastActivityAt
```

---

### Segment (Backend/Unomi Format)

```
Segment (Unomi)
├── metadata: SegmentMetadata
│   ├── id: string
│   ├── name: string
│   ├── description: string
│   ├── scope: string
│   ├── tags: string[]
│   ├── systemTags: string[]
│   ├── enabled: boolean
│   ├── missingPlugins: boolean
│   ├── hidden: boolean
│   └── readOnly: boolean
├── itemType: "segment"
└── condition: UnomiCondition
    ├── type: string (condition type ID)
    └── parameterValues: Record<string, any>
        └── subConditions: UnomiCondition[] (nested)
```

### Segment (botbat-console UI)

```
Segment (UI)
├── id: string (from metadata.id)
├── name: string (from metadata.name)
├── description: string (from metadata.description)
├── scope: string
├── tags: string[]
├── systemTags: string[]
├── enabled: boolean
├── conditions: SegmentCondition[] (transformed from Unomi condition)
├── profileCount: number (from GET /:id/profiles count)
├── isActive: boolean (alias for enabled)
├── createdAt: ISO8601
├── updatedAt: ISO8601
└── lastCalculated: ISO8601
```

### Segment (console-v2 Domain)

```
Segment (Domain)
├── id: string
├── organizationId: string
├── name: string
├── description: string
├── type: "dynamic" | "static"
├── conditions: SegmentCondition[]
│   └── { id, property, operator, value, combinator }
├── profileCount: number
├── lastCalculatedAt: Date
├── createdBy: string
├── createdAt: Date
└── updatedAt: Date
```

---

### Event (Backend Format)

```
Event
├── itemId: string
├── itemType: "event"
├── eventType: string
├── timeStamp: ISO8601
├── profileId: string
├── sessionId: string
├── scope: string
├── source: Record<string, any>
├── target: Record<string, any>
└── properties: Record<string, any>
```

### Event (Frontend Display)

```
CustomerEvent (UI)
├── id: string (from itemId)
├── type: string (from eventType)
├── category: "behavioral" | "transactional" | "engagement" | "system"
├── timestamp: ISO8601 (from timeStamp)
├── properties: Record<string, any>
├── source: string (extracted from source object)
├── userId: string (from profileId)
├── sessionId: string
├── deviceInfo: { type, browser, os } (extracted from properties)
└── location: { country, city, ip } (extracted from properties)
```

---

### Label

**Note:** No backend controller exists for labels. Service methods calling `/cdp/labels` will 404.

```
Label
├── id: string
├── name: string
├── description: string
├── color: string (hex)
├── category: string
├── profileCount: number
├── createdAt: ISO8601
└── isSystem: boolean
```

---

### ConsentRecord

**Note:** No backend controller exists for consent. Service methods calling `/cdp/consent` will 404.

```
ConsentRecord
├── id: string
├── contactId: string (profileId)
├── contactEmail: string
├── contactPhone: string
├── consentType: "marketing" | "transactional" | "analytics" | "all"
├── status: "granted" | "denied" | "pending" | "expired"
├── channel: "whatsapp" | "sms" | "email" | "all"
├── grantedAt: ISO8601
├── expiresAt: ISO8601
├── source: string
└── ipAddress: string
```

---

## Relationships

```
Profile 1──*  Event        (via profileId in event search)
Profile *──*  Segment      (profile.segments contains segment IDs)
Profile *──*  Label        (no backend support yet)
Profile 1──*  ConsentRecord (no backend support yet)
Segment 1──*  Profile      (via GET /segments/:id/profiles)
```

## Validation Rules

- Profile `itemId` is required and unique per organization
- Profile `properties.email` should be valid email format when present
- Segment `metadata.name` is required, max 100 characters
- Segment `metadata.id` is auto-generated on create (pattern: `seg-{timestamp}-{random}`)
- Segment must have at least one condition to be meaningful
- Label `name` is required, `color` must be valid hex color
