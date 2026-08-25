# Contract: Timeline DTO Extension

**Type**: Backend DTO modification (backward-compatible)  
**Endpoint**: `GET /campaigns/:id/stats` (existing)  
**Location**: `botbat-apis/src/modules/campaign/dto/campaign-stats.dto.ts`

## Current TimelinePointDto

```typescript
export class TimelinePointDto {
  @ApiProperty()
  timestamp: string;

  @ApiProperty()
  sent: number;

  @ApiProperty()
  delivered: number;

  @ApiProperty()
  opened: number;

  @ApiProperty()
  clicked: number;
}
```

## Extended TimelinePointDto

```typescript
export class TimelinePointDto {
  @ApiProperty()
  timestamp: string;

  @ApiProperty()
  sent: number;

  @ApiProperty()
  delivered: number;

  @ApiProperty()
  opened: number;

  @ApiProperty()
  clicked: number;

  @ApiProperty({ required: false, default: 0 })
  bounced: number;

  @ApiProperty({ required: false, default: 0 })
  complained: number;

  @ApiProperty({ required: false, default: 0 })
  rejected: number;
}
```

## Frontend Type Update

```typescript
// In campaigns.service.ts — CampaignStatsResponse.timeline
timeline: Array<{
  timestamp: string;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced?: number;    // NEW — optional for backward compat
  complained?: number; // NEW
  rejected?: number;   // NEW
}>;
```

## Backward Compatibility

- New fields default to 0 when not present
- Frontend uses `d.bounced || 0` pattern (already established for opened/clicked)
- SSE stream returns the same `CampaignStatsResponseDto`, so real-time updates automatically include new fields
- No versioning needed — additive change only

## Backend Aggregation Change

In `campaign-stats.service.ts` `getTimelineData()`, extend the bucket aggregation loop:

```
For each CampaignContact in the campaign:
  (existing) if sentAt → increment bucket[i].sent
  (existing) if deliveredAt → increment bucket[i].delivered
  (existing) if openedAt → increment bucket[i].opened
  (existing) if clickedAt → increment bucket[i].clicked
  (new) if bouncedAt → increment bucket[i].bounced
  (new) if complaintAt → increment bucket[i].complained
  (new) if rejectedAt → increment bucket[i].rejected
```

## Example Response (after extension)

```json
{
  "timeline": [
    {
      "timestamp": "2026-02-07T10:00:00.000Z",
      "sent": 450,
      "delivered": 420,
      "opened": 180,
      "clicked": 45,
      "bounced": 15,
      "complained": 2,
      "rejected": 8
    },
    {
      "timestamp": "2026-02-07T11:00:00.000Z",
      "sent": 380,
      "delivered": 365,
      "opened": 150,
      "clicked": 38,
      "bounced": 10,
      "complained": 1,
      "rejected": 3
    }
  ]
}
```

## Null/Empty Handling

| Scenario | Behavior |
|----------|----------|
| No contacts yet (DRAFT/SCHEDULED) | `timeline: []` (empty array) |
| Campaign just started | Timeline has 1+ buckets with minimal counts |
| Field not available | Defaults to 0 |
| All values zero in a bucket | Bucket still present (no gaps) |

## Timezone Rules

- All `timestamp` values are UTC (ISO 8601 with Z suffix)
- Frontend converts to local timezone using `datetimeUTC: false` in ApexCharts config
- No timezone parameter needed on this endpoint
