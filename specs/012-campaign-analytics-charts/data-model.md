# Data Model: Campaign Analytics Charts Enhancement

**Feature Branch**: `012-campaign-analytics-charts`  
**Date**: 2026-02-07

## Entities

### TimelinePoint (Extended)

Represents a time-bucketed snapshot of delivery status counts during campaign execution.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| timestamp | string (ISO 8601) | Yes | UTC timestamp marking the start of this time bucket |
| sent | number | Yes | Count of contacts sent in this bucket |
| delivered | number | Yes | Count of contacts delivered in this bucket |
| opened | number | Yes | Count of opens in this bucket (0 for SMS) |
| clicked | number | Yes | Count of clicks in this bucket (0 for SMS) |
| bounced | number | No (default 0) | Count of bounces in this bucket (NEW) |
| complained | number | No (default 0) | Count of complaints in this bucket (NEW) |
| rejected | number | No (default 0) | Count of rejections in this bucket (NEW) |

**Relationships**: Belongs to a CampaignStatsResponse. Array of 12-42 points depending on campaign duration.

**Validation Rules**:
- `timestamp` must be valid ISO 8601 in UTC
- All count fields must be >= 0
- Bucket intervals must be contiguous (no gaps)

**State Transitions**: N/A (read-only aggregate data)

### FunnelStage

Represents one stage in the delivery pipeline funnel visualization.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| name | string | Yes | Localized display name for the stage |
| value | number | Yes | Exact count of contacts at this stage |
| color | string | Yes | Hex color code for the bar |
| type | 'positive' \| 'negative' | Yes | Whether this is a forward-flow or loss stage |

**Derived fields** (computed in frontend):
- `conversionRate`: `(value / previousStage.value * 100)` — percentage relative to previous stage
- `dropOff`: `previousStage.value - value` — absolute count lost between stages

**Relationships**: Array of FunnelStages built from CampaignStatsResponse fields. Order matters (top to bottom).

**Validation Rules**:
- `value` must be >= 0
- Positive stages should generally decrease (targeted >= sent >= delivered >= opened >= clicked)
- Negative stages (bounced, complained) can have any non-negative value

### HeatmapCell

Represents engagement count for a specific hour-of-day and day combination.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| hour | number (0-23) | Yes | Hour of day in user's timezone |
| day | string | Yes | Date string ("2026-02-07") or day-of-week name ("Monday") |
| opens | number | Yes | Count of open events in this cell |
| clicks | number | Yes | Count of click events in this cell |

**Relationships**: Array of HeatmapCells returned by the heatmap endpoint. Matrix is 24 (hours) x N (days), where N = number of dates or 7 (weekdays).

**Validation Rules**:
- `hour` must be 0-23
- `opens` and `clicks` must be >= 0
- All cells in the matrix must be present (missing = `{ opens: 0, clicks: 0 }`)

### HeatmapResponse

Wraps the heatmap data with metadata.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| cells | HeatmapCell[] | Yes | Array of all heatmap data cells |
| mode | 'dates' \| 'weekdays' | Yes | Whether days are specific dates or aggregated weekdays |
| timezone | string | Yes | Timezone used for hour extraction (e.g., "Asia/Dubai") |

## Data Derivation Rules

### Suppressed Count
```
suppressed = delivery.total - delivery.sent - delivery.pending
```
For completed campaigns (pending = 0): `suppressed = delivery.total - delivery.sent`

### Funnel Stage Values (Email Channel)
```
targeted    = stats.delivery.total
suppressed  = targeted - stats.delivery.sent - stats.delivery.pending
sent        = stats.delivery.sent
delivered   = stats.delivery.delivered
opened      = stats.engagement.opened
clicked     = stats.engagement.clicked
bounced     = stats.errors.bounced
complained  = stats.errors.complained
```

### Timeline Bucket Sizing (Backend)
| Campaign Duration | Bucket Size | Max Buckets |
|-------------------|-------------|-------------|
| <= 24 hours | 1 hour | 24 |
| <= 7 days | 4 hours | 42 |
| <= 30 days | 24 hours | 30 |
| > 30 days | 7 days | 12 |

### Heatmap Mode Selection
| Campaign Duration | Mode | Y-axis Labels |
|-------------------|------|---------------|
| < 7 days | dates | Specific date strings |
| >= 7 days | weekdays | Monday-Sunday (aggregated) |
