# Data Model: Campaign Stability Hardening

**Feature Branch**: `008-campaign-stability-hardening`
**Date**: 2026-02-06

> This document describes the **existing** data model with annotations for stability hardening changes. No new entities are introduced. Changes are limited to field additions for concurrency control and validation constraints.

## Entities

### Campaign (existing — modified)

The core campaign entity. Status is the single source of truth for lifecycle state.

| Field | Type | Constraint | Hardening Notes |
|-------|------|------------|-----------------|
| id | UUID | PK | No change |
| organizationId | UUID | FK, NOT NULL | No change |
| name | string | NOT NULL, 3-100 chars | No change |
| description | string | nullable, max 500 chars | No change |
| status | CampaignStatus enum | NOT NULL | **Authoritative field** — UI must never infer from timestamps |
| workflowId | UUID | FK, NOT NULL | No change |
| channels | CampaignChannel[] | 1-10 items | No change |
| audience | JSON | NOT NULL | No change |
| schedule | JSON | nullable | No change |
| **version** | **integer** | **NOT NULL, DEFAULT 1** | **NEW** — optimistic locking field, incremented on every update |
| createdBy | UUID | NOT NULL | No change |
| createdAt | timestamp | NOT NULL, auto | No change |
| updatedAt | timestamp | NOT NULL, auto | No change |
| startedAt | timestamp | nullable | No change |
| completedAt | timestamp | nullable | No change |
| scheduledAt | timestamp | nullable | **Validation**: Must be non-null when status is SCHEDULED; must be in UTC |

**Status Enum Values** (unchanged):
```
DRAFT | ACTIVE | PAUSED | COMPLETED | ARCHIVED | FAILED | STOPPED
```

**Valid Transitions** (unchanged — enforce, do not modify):
```
DRAFT    → [ACTIVE, STOPPED]
ACTIVE   → [PAUSED, COMPLETED, STOPPED]
PAUSED   → [ACTIVE, COMPLETED, STOPPED]
COMPLETED → [ARCHIVED]
ARCHIVED → []
FAILED   → [DRAFT, ARCHIVED]
STOPPED  → [DRAFT, ARCHIVED]
```

**Terminal States** (no polling, no SSE, no progress updates):
```
COMPLETED, ARCHIVED, FAILED, STOPPED
```

---

### CampaignProgress (existing — validation added)

Tracks aggregate delivery metrics. Must satisfy arithmetic invariants.

| Field | Type | Constraint | Hardening Notes |
|-------|------|------------|-----------------|
| id | UUID | PK | No change |
| campaignId | UUID | FK, UNIQUE | No change |
| totalContacts | integer | NOT NULL, >= 0 | **Invariant**: >= sentMessages at all times |
| sentMessages | integer | NOT NULL, >= 0 | **Invariant**: >= deliveredMessages |
| deliveredMessages | integer | NOT NULL, >= 0 | **Invariant**: >= 0 |
| failedMessages | integer | NOT NULL, >= 0 | **Invariant**: sentMessages + failedMessages <= totalContacts |
| repliesReceived | integer | NOT NULL, >= 0 | No change |
| conversions | integer | NOT NULL, >= 0 | No change |
| openRate | decimal | 0-100 | Currently hardcoded to 0; no change |
| clickRate | decimal | 0-100 | No change |
| bounceRate | decimal | 0-100 | No change |
| unsubscribes | integer | NOT NULL, >= 0 | No change |
| updatedAt | timestamp | NOT NULL, auto | No change |

**Arithmetic Invariants** (client-side validation, soft-fail):
```
totalContacts >= 0
sentMessages >= 0
deliveredMessages >= 0
failedMessages >= 0
sentMessages + failedMessages <= totalContacts
deliveredMessages <= sentMessages
```

If any invariant is violated, the UI displays raw values with a warning indicator rather than crashing.

**Division Safety**:
- All rate calculations: `denominator === 0 ? 0 : (numerator / denominator) * 100`
- Progress percentage: `totalContacts === 0 ? 0 : ((sent + failed) / totalContacts) * 100`

---

### CampaignSchedule (existing — within Campaign JSON)

Embedded within the campaign's `schedule` JSON field.

| Field | Type | Constraint | Hardening Notes |
|-------|------|------------|-----------------|
| type | enum | 'immediate' / 'scheduled' / 'recurring' | No change |
| startAt | timestamp | nullable | **Validation**: Must be non-null for type='scheduled' |
| endAt | timestamp | nullable | No change |
| timezone | string | IANA format | **Validation**: Must be valid IANA timezone |

**Countdown Rule**: `remaining = max(0, scheduledAt_utc - Date.now())`. Never negative. If `scheduledAt` is null and type is 'scheduled', display "Schedule not set".

---

### CampaignContact (existing — no changes)

Individual recipient record. Aggregate counts must reconcile with CampaignProgress.

| Field | Type | Constraint | Hardening Notes |
|-------|------|------------|-----------------|
| id | UUID | PK | No change |
| campaignId | UUID | FK | No change |
| contactId | UUID | FK | No change |
| status | ContactStatus enum | NOT NULL | No change |
| sentAt | timestamp | nullable | No change |
| deliveredAt | timestamp | nullable | No change |
| readAt | timestamp | nullable | No change |
| repliedAt | timestamp | nullable | No change |
| failedAt | timestamp | nullable | No change |
| errorCode | string | nullable | No change |

**Reconciliation Rule**: Count of contacts by status must match CampaignProgress aggregate fields. This is a monitoring check, not a runtime constraint.

---

### CampaignJob (existing — no changes)

BullMQ job records. Managed by the scheduler service.

| Field | Type | Constraint | Hardening Notes |
|-------|------|------------|-----------------|
| id | UUID | PK | No change |
| campaignId | UUID | FK | No change |
| jobType | enum | IMMEDIATE / SCHEDULED / RESUME | No change |
| status | enum | PENDING / QUEUED / PROCESSING / COMPLETED / FAILED | No change |
| scheduledAt | timestamp | nullable | No change |
| bullmqJobId | string | nullable | No change |

**Draft Guard**: Jobs MUST NOT be created when campaign status is DRAFT. The scheduler service must check campaign status before job creation.

---

### CampaignDistributionSchedule (existing — constraint added)

Multi-day distribution plan for campaigns.

| Field | Type | Constraint | Hardening Notes |
|-------|------|------------|-----------------|
| id | UUID | PK | No change |
| campaignId | UUID | FK | **ADD UNIQUE constraint** — prevents duplicate schedule creation from concurrent requests |
| ... | ... | ... | No other changes |

---

## Schema Changes Summary

Only two schema-level changes are introduced:

1. **Add `version` column to Campaign table**: `ALTER TABLE campaign ADD COLUMN version INTEGER NOT NULL DEFAULT 1;`
2. **Add unique constraint on CampaignDistributionSchedule.campaignId**: `ALTER TABLE campaign_distribution_schedule ADD CONSTRAINT uq_campaign_distribution_schedule_campaign_id UNIQUE (campaign_id);`

Both are additive, non-breaking, and backward-compatible.
