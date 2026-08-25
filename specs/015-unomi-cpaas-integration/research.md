# Research: Unomi-CPaaS Bidirectional Integration

**Feature Branch**: `015-unomi-cpaas-integration`
**Date**: 2026-02-10

## Clarification Decisions

Decisions from spec clarification round (user approved recommended defaults).

### D1 — Unomi Campaign Entity vs CPaaS Campaign

**Decision**: Option A — Keep campaigns entirely in PostgreSQL. Unomi only receives events tagged with `campaignId`. No Unomi Campaign objects are created.

**Rationale**: Unomi is not a campaign execution engine. The current architecture already links campaigns to goals via `campaignId`. Creating Unomi Campaign objects adds synchronization overhead with no clear benefit since reporting and execution are PostgreSQL-driven. Goals remain the conversion-tracking link.

**Alternatives Considered**:
- (B) Mirror CPaaS campaigns as Unomi Campaign entities — rejected due to dual-write complexity and sync overhead
- (C) Migrate campaign management into Unomi — rejected because Unomi lacks scheduling, quota management, rate limiting, and channel integration

### D2 — Scope of UI Changes

**Decision**: UI changes target both `botbat-console` (production) and `console-v2` (next-gen). Backend changes go into existing `botbat-apis` CDP module structure and `botbat-camel` event routes.

**Rationale**: botbat-console is the active production UI with full CDP coverage (13 pages). console-v2 has minimal CDP coverage and is the migration target. Changes must land in botbat-console first (immediate value) with console-v2 getting equivalent features. Backend follows existing module structure to avoid disruption.

**Specific UI Work Required**:
1. Scoring management — new page/section in CDP suite for creating/editing scoring rules (both consoles)
2. Campaign wizard — update compound segment eligibility (botbat-console; console-v2 campaign module is minimal)
3. Profile detail — enrich with campaign activity, scores, consent state (both consoles)
4. Consent page — align with per-channel/per-purpose enforcement model (both consoles)

### D3 — CDP UI Refactoring

**Decision**: Option B — Targeted refactoring of pages that directly support new features. Not a full redesign.

**Rationale**: Full redesign (option C) would delay the integration and is a separate effort. Leaving pages as-is (option A) would create UX gaps where new scoring and consent enforcement data has no home.

**Refactoring Scope**:
- Goals page: Show campaign-linked goals and conversion tracking metrics
- Rules page: Support scoring rule creation/management
- Consent page: Per-channel/per-purpose consent state aligned with campaign enforcement
- Profile detail: Score display, campaign history, consent status

### D4 — Event Ingestion Transport

**Decision**: Option D — Combination pipeline: CPaaS modules publish events to RabbitMQ queues → botbat-camel consumes and writes to Unomi.

**Rationale**: Leverages existing infrastructure (RabbitMQ is already the message broker, botbat-camel already has `UnomiClientService` and `CdpPipelineRoute`). Provides decoupling (campaign module doesn't need direct Unomi dependency), backpressure handling (queue-based), and batching capability.

**Alternatives Considered**:
- (A) Direct HTTP from botbat-apis to Unomi — rejected due to tight coupling and no backpressure
- (B) BullMQ worker → Unomi — rejected because BullMQ is Redis-backed and used for scheduled jobs, not streaming
- (C) Route through botbat-camel only — partially accepted, but event production still needs to happen in botbat-apis

**Architecture**:
```
botbat-apis (event producer)
  → RabbitMQ `Camel-cdp-pipeline` queue (existing)
    → botbat-camel CdpPipelineRoute (existing, extend with new event types)
      → Unomi /eventcollector endpoint
```

### D5 — Identity Resolution Timing

**Decision**: Option A — Batch resolution during campaign audience preparation, before execution starts.

**Rationale**: This gives time to resolve identities, check consent, and filter ineligible contacts before execution begins. Post-send resolution (options B, C) is too late for consent enforcement. The campaign execution flow already has an audience preparation phase in `CampaignSchedulerProcessor.process()` before batching.

**Implementation Point**: Inside `CampaignExecutionService.executeCampaign()`, before the contact pagination loop, add identity resolution step that:
1. For each page of contacts, batch-query Unomi by phone/email
2. Link matched contacts to Unomi profile IDs
3. Create new profiles for unmatched contacts
4. Check consent and filter excluded contacts

---

## Research Findings

### R1 — Existing Event Pipeline Infrastructure

**Finding**: botbat-camel already has a complete CDP pipeline route (`CdpPipelineRoute.kt`) that:
- Listens on RabbitMQ queue `Camel-cdp-pipeline`
- Supports actions: `profile-enrich`, `event-track`, `segment-evaluate`
- Uses `UnomiClientService.trackEvent()` to POST to `/eventcollector`
- Handles batching via Apache Camel's split/aggregate patterns

**Implication**: The event ingestion transport is 80% built. We need to:
1. Define new event type schemas (campaign.delivered, message.received, etc.)
2. Add event publishing from botbat-apis campaign/conversation modules to the existing RabbitMQ queue
3. Extend `UnomiEventTransformer.kt` for new event types
4. Add error handling and retry logic for failed Unomi writes

### R2 — Campaign Execution Touchpoints

**Finding**: Campaign execution has clear integration points for event emission:

1. **CampaignExecutionConsumer** (`campaign-execution.consumer.ts`):
   - `processSingleMessage()` — emit `campaign.sent` on success
   - Error handling — emit `campaign.failed` on delivery failure
   - Rate limit exceeded — no event needed (retry)

2. **Channel webhook handlers** (delivery receipts):
   - WhatsApp: webhook for delivered/read/failed status
   - Email: SES event notifications via `Ses-events-dlq` queue
   - SMS: provider callbacks

3. **Campaign lifecycle**:
   - `CampaignSchedulerProcessor.process()` — emit `campaign.started`
   - Campaign completion — emit `campaign.completed`

**Implication**: Event emission hooks need to be added at each touchpoint. The simplest approach is to inject a `CdpEventEmitter` service into the campaign module that publishes to the `Camel-cdp-pipeline` RabbitMQ queue.

### R3 — Identity Resolution Capabilities

**Finding**: Unomi profile search supports the identity resolution use case:
- Search by property condition (phone, email, whatsappId) with scope filtering
- Boolean conditions (OR) for multi-identifier matching
- No built-in merge API — merge must be implemented as: read both profiles → combine properties → delete secondary → update primary

**Finding**: botbat-camel has `searchProfiles()` with condition-based matching that can be used for batch resolution.

**Implication**: Identity resolution is a new service that:
1. Batch-queries profiles by identifiers (already supported by Unomi search)
2. Creates missing profiles (already supported by profile upsert)
3. Implements merge logic (new code needed)
4. Caches resolved mappings per campaign execution (Redis, short TTL)

### R4 — Consent Model Gap

**Finding**: Current consent model stores consent on profile as:
```json
{
  "consents": {
    "email": { "status": "GRANTED", "lastUpdate": "..." },
    "whatsapp": { "status": "DENIED", "lastUpdate": "..." }
  }
}
```

This is channel-level only. The spec requires per-channel + per-purpose (e.g., `whatsapp.marketing`, `email.transactional`).

**Finding**: Consent changes are audited in PostgreSQL (`consentAuditEntry` table).

**Implication**: Need to extend the consent data model:
- Profile property: `consents.{channel}.{purpose}` (e.g., `consents.whatsapp.marketing`)
- Migration: Existing channel-level consents should be treated as marketing consent (default purpose)
- Audit trail: Already exists in PostgreSQL, no changes needed

### R5 — Scoring in Unomi

**Finding**: Scoring is NOT implemented in the current codebase. Unomi supports scoring natively through:
- Profile `scores` property: `Record<string, number>`
- Rules with scoring actions: `incrementScoreAction`, `setScoreAction`
- Score-based segment conditions: `profileScoreCondition`

**Finding**: The existing Rules service (`cdp-rules/rules.service.ts`) already proxies CRUD operations to Unomi's `/rules` endpoint. Scoring rules are just rules with score actions.

**Implication**: Scoring can be implemented by:
1. Creating a scoring-specific UI that generates rules with score actions
2. The backend rules service already supports this (pass-through to Unomi)
3. Add score display to profile detail view
4. Add `profileScoreCondition` support to the segment builder

### R6 — Multi-Tenancy Pattern

**Finding**: Unomi scoping is well-established:
- `ScopeInjectionInterceptor` ensures scope exists on every CDP request
- `OrganizationScopeGuard` validates scope access
- All queries filter by `systemProperties.scope`
- Lazy scope creation with 24h cache

**Implication**: No changes needed to multi-tenancy infrastructure. New services and events just need to follow the existing pattern of including `scope: organizationId`.

### R7 — Performance Characteristics

**Finding**: Campaign execution already batches (100 messages/batch, 1000 contacts/page) and rate-limits (per-channel, per-second token bucket). The `Camel-campaign-distributor` route throttles at 50 messages/second.

**Finding**: BullMQ campaign queue runs 5 concurrent workers with max 10 jobs/second.

**Implication**: Event ingestion volume scales with campaign throughput. For a 100K contact campaign:
- ~100K events for `campaign.sent` + status updates
- At 50 msg/sec sending rate, events arrive at ~50-100/sec to Unomi
- Well within the SC-005 target of 10,000 events/minute
- Batching events to Unomi (10-50 per /eventcollector call) handles spikes

### R8 — Frontend Architecture Patterns

**Finding — botbat-console**:
- React 18.2.0 + React Router v6
- MobX 6.x for state management
- Axios via `core/axios.ts` (apiClient)
- react-i18next for translations
- react-querybuilder for segment conditions
- Tailwind CSS 3.4 + Lucide React icons
- CASL for permissions
- CDP pages in `/src/pages/cdp/`

**Finding — console-v2**:
- React 19.2 + TanStack Router 1.141
- TanStack Query 5.90 for data fetching
- TanStack Table 8.21 for tables
- Zustand 5.0 for state
- Zod 4.2 for validation
- shadcn/ui (Radix UI + Tailwind CSS)
- React Hook Form
- CDP features in `/src/features/cdp/`

**Implication**: UI changes must follow each project's patterns. botbat-console uses MobX stores and direct Axios calls. console-v2 uses TanStack Query hooks and Zustand stores.
