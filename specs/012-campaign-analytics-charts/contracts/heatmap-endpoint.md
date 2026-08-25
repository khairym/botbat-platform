# Contract: Engagement Heatmap Endpoint

**Type**: New REST endpoint  
**Method**: `GET`  
**Path**: `/campaigns/:campaignId/stats/engagement-heatmap`  
**Location**: `botbat-apis/src/modules/campaign/controller/campaign.controller.ts`

## Request

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| campaignId | string (UUID) | Yes | Campaign identifier |

### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| tz | string | No | "Asia/Dubai" | IANA timezone for hour-of-day extraction |

## Response

### Success (200 OK)

```typescript
interface EngagementHeatmapResponseDto {
  cells: HeatmapCellDto[];
  mode: 'dates' | 'weekdays';
  timezone: string;
}

interface HeatmapCellDto {
  hour: number;     // 0-23
  day: string;      // "2026-02-07" (dates mode) or "Monday" (weekdays mode)
  opens: number;    // Count of open events
  clicks: number;   // Count of click events
}
```

### Example Response (dates mode — campaign < 7 days)

```json
{
  "cells": [
    { "hour": 0, "day": "2026-02-05", "opens": 0, "clicks": 0 },
    { "hour": 1, "day": "2026-02-05", "opens": 2, "clicks": 0 },
    { "hour": 9, "day": "2026-02-05", "opens": 45, "clicks": 12 },
    { "hour": 10, "day": "2026-02-05", "opens": 67, "clicks": 23 },
    { "hour": 0, "day": "2026-02-06", "opens": 1, "clicks": 0 },
    { "hour": 9, "day": "2026-02-06", "opens": 52, "clicks": 15 }
  ],
  "mode": "dates",
  "timezone": "Asia/Dubai"
}
```

### Example Response (weekdays mode — campaign >= 7 days)

```json
{
  "cells": [
    { "hour": 0, "day": "Monday", "opens": 5, "clicks": 1 },
    { "hour": 9, "day": "Monday", "opens": 120, "clicks": 35 },
    { "hour": 10, "day": "Monday", "opens": 145, "clicks": 42 },
    { "hour": 9, "day": "Tuesday", "opens": 110, "clicks": 30 }
  ],
  "mode": "weekdays",
  "timezone": "Asia/Dubai"
}
```

### Error Responses

| Status | Condition | Body |
|--------|-----------|------|
| 404 | Campaign not found | `{ "message": "Campaign not found" }` |
| 200 | No engagement data (SMS/new campaign) | `{ "cells": [], "mode": "dates", "timezone": "..." }` |

## Null/Empty Handling

| Scenario | Response |
|----------|----------|
| Campaign is DRAFT/SCHEDULED | `{ cells: [], mode: 'dates', timezone }` |
| SMS campaign (no opens/clicks) | `{ cells: [], mode: 'dates', timezone }` |
| Campaign has opens but no clicks | Cells have `clicks: 0`, `opens: N` |
| No events in certain hours | Those hour/day combos are omitted from cells array; frontend fills gaps with 0 |
| Invalid timezone parameter | Falls back to "Asia/Dubai" |

## Backend Implementation Notes

### Query
```sql
SELECT "openedAt", "clickedAt"
FROM "CampaignContact"
WHERE "campaignId" = $1
  AND ("openedAt" IS NOT NULL OR "clickedAt" IS NOT NULL)
```

### Aggregation Logic (pseudocode)
```
1. Determine mode:
   - Calculate campaign duration (startedAt to completedAt or now)
   - If duration >= 7 days → mode = 'weekdays'
   - Else → mode = 'dates'

2. For each contact with openedAt or clickedAt:
   - Convert timestamp to target timezone
   - Extract hour (0-23) and day (date string or weekday name)
   - Increment opens/clicks counter for that (hour, day) cell

3. Return cells array + mode + timezone
```

### Performance Considerations
- Single query fetching only 2 columns (openedAt, clickedAt) — lightweight
- In-memory aggregation produces max 24*7 = 168 cells (weekdays) or 24*N cells (dates)
- For campaigns with >50k contacts: consider adding database-level aggregation with `DATE_TRUNC` and `EXTRACT(HOUR FROM ...)`
- No caching needed for initial implementation; add Redis cache with 5-min TTL if load is observed

## Frontend Integration

```typescript
// In campaigns.service.ts
async getCampaignEngagementHeatmap(
  id: string,
  tz?: string
): Promise<APIResponse<EngagementHeatmapResponseDto>> {
  const params = tz ? { tz } : {};
  const response = await apiClient.get(
    `/campaigns/${id}/stats/engagement-heatmap`,
    { params }
  );
  return response.data;
}
```

- Called once on mount when campaign status is ACTIVE/COMPLETED and channel supports engagement tracking
- NOT connected to SSE or polling (heatmap is not real-time critical)
- Fetched only when engagement data is expected (skip for DRAFT, SCHEDULED, SMS)
