# Tasks: Unomi-CPaaS Bidirectional Integration

**Input**: Design documents from `/specs/015-unomi-cpaas-integration/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Register new NestJS modules, define shared DTOs and interfaces, configure RabbitMQ client for CDP events

- [x] T001 Create CdpPipelineMessage interface and event type constants in `botbat-apis/src/modules/cdp/cdp-events/interfaces/cdp-pipeline-message.interface.ts` — define CdpPipelineMessage, event type enum (campaign.sent, campaign.delivered, campaign.read, campaign.failed, campaign.bounced, message.received, conversation.started, conversation.escalated, conversation.resolved, flow.step.completed, flow.error, consent.updated, inbox.handoff_to_agent), and source/target item types per data-model.md Event Type Catalog
- [x] T002 [P] Create cdp-identity module scaffold in `botbat-apis/src/modules/cdp/cdp-identity/` — create `identity-resolution.module.ts` with NestJS @Module decorator, import HttpModule and CacheModule (Redis), export IdentityResolutionService placeholder
- [x] T003 [P] Create cdp-scoring module scaffold in `botbat-apis/src/modules/cdp/cdp-scoring/` — create `scoring.module.ts` with NestJS @Module decorator, import HttpModule, export ScoringService placeholder
- [x] T004 [P] Create DTOs for identity resolution in `botbat-apis/src/modules/cdp/cdp-identity/dto/` — `contact-identifier.dto.ts` (contactId, phone?, email?, whatsappId?, firstName?, lastName?, customFields?) and `resolved-contact.dto.ts` (contactId, profileId, isNew, consent per channel/purpose) per contracts/identity-resolution.yaml types
- [x] T005 [P] Create DTOs for scoring in `botbat-apis/src/modules/cdp/cdp-scoring/dto/create-scoring-rule.dto.ts` — CreateScoringRuleDto (scoreName, name, description?, condition as object, scoreValue as number) per contracts/scoring.yaml types
- [x] T006 [P] Create DTOs for consent enforcement in `botbat-apis/src/modules/cdp/cdp-consent/dto/consent-policy.dto.ts` — OrganizationConsentPolicyDto (defaultPolicy: opt-in|opt-out, channels object) and ConsentCheckResultDto (allowed, reason, profileId, consentStatus, policyApplied) per contracts/consent-enforcement.yaml types
- [x] T007 [P] Add Prisma migration for OrganizationConsentPolicy table in `botbat-apis/prisma/` — create table with id (uuid), organizationId (uuid, unique), defaultPolicy (varchar), channels (jsonb), createdAt, updatedAt per data-model.md OrganizationConsentPolicy entity
- [x] T008 Register new modules in `botbat-apis/src/modules/cdp/cdp.module.ts` — import and register CdpIdentityModule, CdpScoringModule; ensure CdpEventsModule exports CdpEventEmitterService
- [x] T009 Register RabbitMQ client for CDP pipeline in `botbat-apis/src/shared/message-broker/clients.const.ts` — add new client entry `{ queue: "Camel-cdp-pipeline", name: ClientEnum.CdpPipeline }` and add `CdpPipeline` to ClientEnum in the types file

**Checkpoint**: All module scaffolds registered, DTOs defined, RabbitMQ client configured. Ready for service implementation.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: CdpEventEmitter service — the core event publishing infrastructure that ALL user stories depend on

**CRITICAL**: No user story work can begin until this phase is complete

- [x] T010 Implement CdpEventEmitterService in `botbat-apis/src/modules/cdp/cdp-events/cdp-event-emitter.service.ts` — inject RabbitMQ client (ClientProxy for Camel-cdp-pipeline queue), implement methods: `emitEvent(eventType, payload, organizationId)` that builds CdpPipelineMessage with action="event-track", populates source/target/properties/metadata per contracts/event-ingestion.yaml message_schema, and publishes to RabbitMQ. Add convenience methods: `emitCampaignEvent(type, props, orgId)`, `emitConversationEvent(type, props, orgId)`, `emitFlowEvent(type, props, orgId)`, `emitConsentEvent(props, orgId)`. Ensure all events include tenantId, channel, contactId per FR-006. Event emission MUST be fire-and-forget (non-blocking) per FR-007 — catch and log errors, never throw
- [x] T011 [P] Extend UnomiEventTransformer in `botbat-camel/src/main/kotlin/io/botbat/camel/transformers/UnomiEventTransformer.kt` — add transformation methods for all 14 event types from the event type catalog (data-model.md). Each transformer maps CdpPipelineMessage fields to Unomi /eventcollector format: wrap in `{ events: [{eventType, scope, profileId, sessionId, source, target, properties, timeStamp}], sessionId }`. Handle missing profileId by using contactIdentifiers for deferred resolution. Add batch support: accept array of events and produce single eventcollector payload
- [x] T012 [P] Extend CdpPipelineRoute in `botbat-camel/src/main/kotlin/io/botbat/camel/routes/CdpPipelineRoute.kt` — for action="event-track", add routing for new event types through UnomiEventTransformer. Add error handling: on Unomi HTTP failure (4xx/5xx), log error with event details and move to dead-letter queue for retry. Add batch aggregation: collect events within 1-second window (max 50 events) before sending single /eventcollector call for throughput optimization per SC-005

**Checkpoint**: Event publishing infrastructure complete. botbat-apis can publish events to RabbitMQ, botbat-camel transforms and delivers to Unomi. All user stories can now use CdpEventEmitterService.

---

## Phase 3: User Story 1 — CPaaS Event Ingestion into Unomi (Priority: P1) MVP

**Goal**: Every campaign delivery, message receipt, conversation milestone, and workflow step automatically emits a behavioral event to Unomi profiles.

**Independent Test**: Send a campaign message to a contact. Verify that delivery status events (sent, delivered, read, failed) appear on that contact's Unomi profile within 60 seconds. Query the profile's event history and confirm event properties include channel, campaignId, templateId, and timestamp.

### Implementation for User Story 1

- [x] T013 [US1] Hook CdpEventEmitter into campaign execution consumer in `botbat-apis/src/modules/campaign/consumer/campaign-execution.consumer.ts` — inject CdpEventEmitterService. In `processSingleMessage()`: after successful channel send, call `emitCampaignEvent('campaign.sent', {campaignId, messageId, templateId, channel, contactId, profileId})`. On send failure, call `emitCampaignEvent('campaign.failed', {..., errorCode, errorMessage})`. Import CdpEventsModule in `botbat-apis/src/modules/campaign/campaign.module.ts`
- [x] T014 [P] [US1] Hook CdpEventEmitter into channel webhook handlers for delivery receipts — find the WhatsApp webhook handler (channel-integration module) and emit `campaign.delivered`, `campaign.read`, `campaign.bounced` events when delivery status callbacks arrive. For email, hook into the SES events consumer (Ses-events-dlq queue handler) to emit corresponding events. Each event must include campaignId, messageId, channel, contactId per FR-001
- [x] T015 [P] [US1] Hook CdpEventEmitter into conversation/inbox lifecycle events — find the omni-workflow-runtime or conversation handling code and emit: `conversation.started` (when new conversation begins), `conversation.escalated`/`inbox.handoff_to_agent` (when bot hands off to agent), `conversation.resolved` (when conversation closes). Include conversationId, channel, reason, agentId per FR-003
- [x] T016 [P] [US1] Hook CdpEventEmitter into workflow runtime for flow events — find the workflow step execution handler and emit: `flow.step.completed` (when step finishes successfully), `flow.error` (when step fails). Include flowId, stepId, outcome per FR-004
- [x] T017 [US1] Hook CdpEventEmitter into consent service in `botbat-apis/src/modules/cdp/cdp-consent/consent.service.ts` — after `updateProfileConsent()` successfully updates consent on Unomi profile, emit `consent.updated` event with channel, purpose, previousStatus, newStatus per FR-005
- [x] T018 [US1] Add message body filtering to CdpEventEmitter in `botbat-apis/src/modules/cdp/cdp-events/cdp-event-emitter.service.ts` — ensure no full message body content is included in any event payload, only references (messageId, templateId) and derived signals per FR-026. Add a sanitization step in `emitEvent()` that strips any `messageContent`, `messageBody`, or `body` fields from event properties before publishing

**Checkpoint**: All CPaaS modules emit events through the pipeline. Campaign sends, delivery receipts, conversations, workflows, and consent changes all flow to Unomi. Verify by executing a campaign and querying the profile's event history in Unomi.

---

## Phase 4: User Story 2 — Identity Resolution Across Channels (Priority: P1)

**Goal**: Campaign contacts are automatically matched to existing Unomi profiles by phone/email/whatsappId, preventing duplicates and enabling unified profiles.

**Independent Test**: Create a campaign targeting file-uploaded contacts with phone numbers. Verify contacts with matching Unomi profiles are linked (no duplicates). Verify unmatched contacts get new profiles created. Check merged profile retains all events.

### Implementation for User Story 2

- [x] T019 [US2] Implement IdentityResolutionService in `botbat-apis/src/modules/cdp/cdp-identity/identity-resolution.service.ts` — inject HttpService (for Unomi API), CacheManager (Redis). Implement `resolveContacts(contacts: ContactIdentifierDto[], organizationId: string, createMissing: boolean = true): Promise<ResolvedContactDto[]>` per contracts/identity-resolution.yaml: (1) Check Redis cache for each contact by identifier, (2) batch-query Unomi POST /profiles/search with booleanCondition OR on phone/email/whatsappId + scope filter, (3) match contacts to profiles using priority phone > email > whatsappId, (4) if createMissing, POST /profiles to create new Unomi profiles for unmatched contacts with available identifiers and traits, (5) cache resolved mappings in Redis key `cdp:identity:{orgId}:{type}:{value}` with 1h TTL, (6) return ResolvedContactDto array with profileId, isNew, and consent state
- [x] T020 [US2] Implement `resolveProfile()` single-contact resolution method in `botbat-apis/src/modules/cdp/cdp-identity/identity-resolution.service.ts` — for use outside campaign context (e.g., conversation handling). Check Redis cache first, then query Unomi if miss. Return ResolvedContactDto or null
- [x] T021 [US2] Implement `mergeProfiles()` in `botbat-apis/src/modules/cdp/cdp-identity/identity-resolution.service.ts` — per contracts/identity-resolution.yaml: (1) GET both profiles from Unomi, (2) merge properties with most-recent-wins strategy, move old identifiers to alternatePhones/alternateEmails arrays per FR-011, (3) combine consent records (most recent per channel/purpose wins), (4) update surviving profile via POST /profiles, (5) set mergedWith on merged profile, (6) invalidate Redis cache for both profiles, (7) return MergeResult with conflicts resolved
- [x] T022 [US2] Integrate identity resolution into campaign execution in `botbat-apis/src/modules/campaign/service/campaign-execution.service.ts` — in `executeCampaign()`, before the contact pagination loop: for each page of contacts, call `identityResolutionService.resolveContacts(contacts, organizationId)`. Map resolved profileIds back to contact records so that subsequent event emissions include profileId. Import CdpIdentityModule in campaign.module.ts
- [x] T023 [US2] Add identity resolution controller endpoint in `botbat-apis/src/modules/cdp/cdp-identity/identity-resolution.controller.ts` — expose POST /api/v1/identity/resolve for manual resolution (admin use), POST /api/v1/identity/merge for manual merge trigger. Both require OrganizationScopeGuard. Use existing ScopeInjectionInterceptor pattern

**Checkpoint**: Campaign execution resolves contacts to Unomi profiles before sending. No duplicate profiles created for existing contacts. Manual merge endpoint available. Events emitted in US1 now include resolved profileId.

---

## Phase 5: User Story 3 — Consent Enforcement Before Campaign Sends (Priority: P2)

**Goal**: Contacts with DENIED/REVOKED consent are automatically excluded from campaign sends, with configurable organization default policies.

**Independent Test**: Revoke WhatsApp marketing consent for one profile in a segment. Execute a campaign targeting that segment. Verify opted-out contact is skipped, others receive messages, and skip reason is logged.

### Implementation for User Story 3

- [x] T024 [US3] Implement ConsentEnforcementService in `botbat-apis/src/modules/cdp/cdp-consent/consent-enforcement.service.ts` — implement methods per contracts/consent-enforcement.yaml: `checkConsent(profileId, channel, purpose, orgId)` → reads profile consent from Unomi, checks `consents.{channel}.{purpose}`, if null applies org default policy, returns ConsentCheckResult. `filterByConsent(contacts: ResolvedContactDto[], channel, purpose, orgId)` → bulk filter using consent data from resolved contacts, returns {allowed[], excluded[] with reasons, stats}. `getOrganizationPolicy(orgId)` → read from Prisma OrganizationConsentPolicy table, cache in Redis 1h. `updateOrganizationPolicy(orgId, policy)` → upsert in Prisma, invalidate Redis
- [x] T025 [US3] Migrate consent data model on existing profiles — create a migration script in `botbat-apis/src/modules/cdp/cdp-consent/scripts/migrate-consent-model.ts` that: (1) queries all profiles with existing consents using Unomi search, (2) transforms channel-level consent `{email: {status, lastUpdate}}` to channel+purpose format `{email: {marketing: {status, lastUpdate}}}`, (3) updates each profile via POST /profiles. Run as a one-time script. Per research.md R4
- [x] T026 [US3] Update consent service for per-purpose model in `botbat-apis/src/modules/cdp/cdp-consent/consent.service.ts` — modify `updateProfileConsent()` to accept `purpose` parameter (default: "marketing"). Update the consent update to write to `consents.{channel}.{purpose}` instead of `consents.{channel}`. Update audit trail to include purpose field. Update `getConsentStats()` to aggregate by channel+purpose
- [x] T027 [US3] Integrate consent enforcement into campaign execution in `botbat-apis/src/modules/campaign/service/campaign-execution.service.ts` — after identity resolution (T022), call `consentEnforcementService.filterByConsent(resolvedContacts, campaign.channel, 'marketing', orgId)`. Use only allowed contacts for batching. Log excluded contacts with reasons per FR-013. Check consent at send time (not snapshot) per FR-015 — re-check in CampaignExecutionConsumer before processSingleMessage
- [x] T028 [US3] Add consent policy REST endpoints to `botbat-apis/src/modules/cdp/cdp-consent/consent.controller.ts` — add GET /api/v1/consent/policy (get org policy), PUT /api/v1/consent/policy (update org policy) per contracts/consent-enforcement.yaml endpoints. POST /api/v1/consent/check for single profile consent check. All require OrganizationScopeGuard
- [x] T029 [P] [US3] Update consent UI in `botbat-console/src/pages/cdp/opt-in-out/index.tsx` — update the opt-in/out page to show per-channel + per-purpose consent breakdown instead of channel-only view. Add organization default policy configuration section (opt-in/opt-out toggle per channel/purpose). Use existing apiClient to call new consent policy endpoints
- [x] T030 [P] [US3] Update consent UI in console-v2 — create `console-v2/src/features/cdp/consent/components/consent-policy-settings.tsx` for organization default policy management. Use TanStack Query for data fetching, React Hook Form + Zod for the policy form, shadcn/ui components (Switch, Select, Card). Add to existing consent page route

**Checkpoint**: Campaign sends check consent before delivery. Opted-out contacts are excluded with logged reasons. Organization default policies are configurable. UI shows per-purpose consent state.

---

## Phase 6: User Story 4 — Segment-Driven Campaign Eligibility (Priority: P2)

**Goal**: Marketers can combine multiple segment conditions (AND/OR) for campaign targeting with frequency capping.

**Independent Test**: Create three segments. Create a campaign with compound eligibility (all three AND). Verify only profiles in all three segments are included. Test frequency cap excludes recently contacted profiles.

### Implementation for User Story 4

- [x] T031 [US4] Implement CampaignEligibilityService in `botbat-apis/src/modules/campaign/service/campaign-eligibility.service.ts` — implement per contracts/campaign-eligibility.yaml: `resolveAudience(campaignId, eligibility, channel, purpose, orgId)` that (1) builds compound Unomi boolean condition from segment IDs with AND/OR operator, (2) queries profiles matching compound condition via POST /profiles/search with scope filter, (3) runs identity resolution on matched profiles, (4) filters by consent, (5) applies frequency cap (check profile.properties.lastContactedAt vs minHoursSinceLastContact), (6) returns AudienceResolutionResult with eligible, excluded, and stats. `buildCompoundCondition(eligibility, orgId)` builds nested booleanCondition from segment membership conditions per FR-016
- [x] T032 [US4] Extend campaign DTO in `botbat-apis/src/modules/campaign/dto/create-campaign.dto.ts` — add `compoundEligibility?: CampaignEligibilityDto` field to TargetAudienceDto with operator (and|or), segments (string[]), and optional frequencyCap ({minHoursSinceLastContact}). Add new source type `CDP_COMPOUND` to the source enum. Keep backward compatibility with existing `cdpSegmentId` for single-segment campaigns per contracts/campaign-eligibility.yaml campaign_dto_extension
- [x] T033 [US4] Integrate eligibility service into campaign execution in `botbat-apis/src/modules/campaign/service/campaign-execution.service.ts` — when campaign has `targetAudience.source === 'CDP_COMPOUND'`, use CampaignEligibilityService.resolveAudience() instead of existing single-segment query. Route single-segment campaigns through existing flow. Audience is resolved at execution time per FR-017
- [x] T034 [P] [US4] Update campaign creation wizard in `botbat-console/src/pages/campaigns/create/index.tsx` — in the audience selection step, add option for "Compound Segment Eligibility" alongside existing "CDP Segment" and "File Upload". When selected, show multi-segment selector with AND/OR toggle and optional frequency cap input (hours since last contact). Save as compoundEligibility in campaign DTO
- [x] T035 [P] [US4] Update audience selector in console-v2 — modify `console-v2/src/features/campaigns/components/audience-selector.tsx` (or create if not exists) to add compound segment eligibility option. Use shadcn/ui Select for segments, RadioGroup for AND/OR, NumberInput for frequency cap. Follow TanStack Query pattern for segment list fetching

**Checkpoint**: Campaigns can target compound segments with AND/OR logic. Frequency capping excludes recently contacted profiles. Both UIs support the new audience selection mode.

---

## Phase 7: User Story 5 — Profile Scoring and Score-Based Decisions (Priority: P3)

**Goal**: Scoring rules can be created to compute lead/support scores on profiles based on events, and scores can be used in segment conditions.

**Independent Test**: Create a scoring rule awarding +5 for message.received events. Trigger the event for a test profile. Verify score incremented. Create segment with score > 30 condition. Verify membership.

### Implementation for User Story 5

- [x] T036 [US5] Implement ScoringService in `botbat-apis/src/modules/cdp/cdp-scoring/scoring.service.ts` — inject HttpService for Unomi API calls. Implement per contracts/scoring.yaml: `createScoringRule(dto, orgId)` → build Unomi rule with metadata (id, name, scope, tags:["scoring", scoreName]), condition from dto, actions:[{type:"incrementScoresAction", parameterValues:{scoreName, scoreValue}}], POST to /cxs/rules. `listScoringRules(orgId, scoreName?)` → POST /cxs/rules/query/detailed with scope filter and tag filter for "scoring". `deleteScoringRule(ruleId, orgId)` → DELETE /cxs/rules/{ruleId}. `getProfileScores(profileId, orgId)` → GET /cxs/profiles/{profileId}, return scores object
- [x] T037 [US5] Implement ScoringController in `botbat-apis/src/modules/cdp/cdp-scoring/scoring.controller.ts` — REST endpoints per contracts/scoring.yaml: POST /api/v1/scoring/rules (create), GET /api/v1/scoring/rules (list, optional scoreName query param), DELETE /api/v1/scoring/rules/:ruleId, GET /api/v1/profiles/:profileId/scores. All use OrganizationScopeGuard and ScopeInjectionInterceptor
- [x] T038 [US5] Add profile score display in `botbat-console/src/pages/cdp/people/[id].tsx` (profile detail page) — add a "Scores" section showing all score names and values from the profile's scores object. Fetch via GET /api/v1/profiles/{profileId}/scores. Display as labeled badges or key-value pairs per FR-020
- [x] T039 [P] [US5] Create scoring rules management page in `botbat-console/src/pages/cdp/scoring/index.tsx` — list all scoring rules for the organization with columns: name, score name, score value, condition summary. Add create button linking to create page. Add delete action per rule. Use existing apiClient and table patterns from other CDP pages per FR-019
- [x] T040 [P] [US5] Create scoring rule creation page in `botbat-console/src/pages/cdp/scoring/create.tsx` — form with fields: scoreName (select from existing or type new), rule name, description, condition builder (reuse react-querybuilder pattern from segment builder for event-type conditions), score value (number input). Submit via POST /api/v1/scoring/rules
- [x] T041 [P] [US5] Create scoring feature in console-v2 — create `console-v2/src/features/cdp/scoring/hooks/use-scoring.ts` (TanStack Query hooks for CRUD), `console-v2/src/features/cdp/scoring/components/scoring-rules-table.tsx` (TanStack Table listing), `console-v2/src/features/cdp/scoring/components/create-scoring-rule-dialog.tsx` (shadcn Dialog with React Hook Form). Add route for /scoring page
- [x] T042 [P] [US5] Add profile scores component in console-v2 — create `console-v2/src/features/cdp/profiles/components/profile-scores.tsx` using shadcn Badge/Card components. Integrate into profile detail view. Fetch scores via TanStack Query hook
- [x] T043 [US5] Add profileScoreCondition support to segment builder in `botbat-console/src/pages/cdp/segments/SegmentBuilder/` — extend the react-querybuilder field configuration to include score-based conditions: field "scores.{scoreName}", operators "greaterThan", "lessThan", "equals", value as number input. Transform to Unomi profileScoreCondition in `unomiTransform.ts` per FR-021

**Checkpoint**: Scoring rules can be created, listed, and deleted. Profile scores are displayed. Segments can use score thresholds as conditions.

---

## Phase 8: User Story 6 — Profile Trait Updates from CPaaS Activity (Priority: P3)

**Goal**: Profile properties (lastContactedAt, preferredLanguage, totalCampaignsReceived) are automatically updated based on CPaaS events.

**Independent Test**: Send a campaign to a contact. Verify lastContactedAt is updated on the profile. Check totalCampaignsReceived increments. Verify idempotency: re-processing same event doesn't corrupt data.

### Implementation for User Story 6

- [x] T044 [US6] Implement profile trait update rules in CdpEventEmitter — in `botbat-apis/src/modules/cdp/cdp-events/cdp-event-emitter.service.ts`, after emitting campaign events, also emit a `profile-enrich` action to the same RabbitMQ queue with property updates: for `campaign.sent`/`campaign.delivered` → update `lastContactedAt` (current timestamp), `lastContactedChannel` (channel), increment `totalCampaignsReceived`. For `campaign.read` → increment `totalCampaignsOpened`. For `message.received` → update `lastSeenAt`, increment `totalReplies`. Ensure idempotent: include eventId in the enrichment payload so Camel can deduplicate per FR-024
- [x] T045 [US6] Extend CdpPipelineRoute profile-enrich handler in `botbat-camel/src/main/kotlin/io/botbat/camel/routes/CdpPipelineRoute.kt` — for action="profile-enrich": (1) GET current profile from Unomi, (2) apply property updates with idempotency check (if eventId already processed, skip), (3) for increment operations (totalCampaignsReceived), read current value and add, (4) POST updated profile to Unomi. Add deduplication using Redis cache: store processed eventIds for 24h to prevent duplicate processing per FR-024
- [x] T046 [P] [US6] Add conversation metadata trait updates — extend the conversation event hooks from T015 to also emit profile-enrich actions: when conversation language is detected → update `preferredLanguage`. When conversation resolves → update `lastSeenAt` per FR-023
- [x] T047 [US6] Add campaign history section to profile detail in `botbat-console/src/pages/cdp/people/[id].tsx` — add a "Campaign Activity" tab/section showing recent campaign events from the profile's event history. Query Unomi events search with eventType filter for campaign.* events. Show timeline: campaign name, channel, status (sent/delivered/read/failed), timestamp. Also show computed traits: lastContactedAt, totalCampaignsReceived, totalReplies
- [x] T048 [P] [US6] Add campaign history to profile in console-v2 — create component in `console-v2/src/features/cdp/profiles/components/profile-campaign-history.tsx` showing campaign events timeline. Use TanStack Query to fetch events, shadcn Timeline/Card for display. Integrate into profile detail view

**Checkpoint**: Profile traits auto-update from campaign activity. Profile detail shows campaign history and computed traits. Trait updates are idempotent.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Multi-tenancy hardening, Unomi resilience, UI refinements

- [x] T049 Add tenant isolation validation to all new services — review CdpEventEmitterService, IdentityResolutionService, ConsentEnforcementService, ScoringService, CampaignEligibilityService and ensure every Unomi API call includes scope filter per FR-025. Add guard that rejects requests with missing/mismatched organizationId per SC-008
- [x] T050 [P] Add Unomi unavailability resilience to CdpEventEmitter in `botbat-apis/src/modules/cdp/cdp-events/cdp-event-emitter.service.ts` — ensure RabbitMQ publish errors are caught and logged (not thrown). If RabbitMQ itself is down, buffer events in-memory (bounded queue, max 10K) and flush when connection recovers. Campaign sends MUST NOT be blocked by Unomi/RabbitMQ failures per FR-007 edge case
- [x] T051 [P] Add event retention configuration — create `botbat-apis/src/modules/cdp/cdp-events/event-retention.service.ts` that supports configurable event retention periods per organization per FR-027. Store retention config alongside org settings. Implement scheduled cleanup job (BullMQ cron) that queries and deletes events older than retention period via Unomi event API
- [x] T052 [P] Update goals page in `botbat-console/src/pages/cdp/goals/index.tsx` — show campaign-linked goals with campaignId reference. Add column showing associated campaign name (fetch from campaign API). Show conversion tracking metrics per research.md D3 refactoring scope
- [x] T053 [P] Update rules page in `botbat-console/src/pages/cdp/rules/index.tsx` — add filter/tag for "scoring" rules to distinguish them from regular automation rules. Show scoring rule badge with score name and value. Link to scoring management page per research.md D3
- [x] T054 [P] Add i18n translation keys for all new UI strings in both `botbat-console` and `console-v2` — scoring page labels, consent purpose labels (marketing, transactional, support), compound eligibility labels, campaign history labels. Follow existing react-i18next pattern
- [x] T055 Run quickstart.md validation — verify the end-to-end flow described in quickstart.md works: create a campaign, execute it, verify events appear on Unomi profiles, verify identity resolution matched contacts, verify consent enforcement excluded opted-out contacts, verify profile traits updated

**Checkpoint**: All cross-cutting concerns addressed. Tenant isolation verified. Unomi resilience in place. UI polished across both frontends.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 — BLOCKS all user stories
- **Phase 3 (US1 - Event Ingestion)**: Depends on Phase 2
- **Phase 4 (US2 - Identity Resolution)**: Depends on Phase 2; enhanced by US1 (events include profileId)
- **Phase 5 (US3 - Consent)**: Depends on Phase 2; uses identity resolution from US2
- **Phase 6 (US4 - Compound Eligibility)**: Depends on Phase 2; integrates US2 (identity) + US3 (consent)
- **Phase 7 (US5 - Scoring)**: Depends on Phase 2; benefits from US1 (events trigger scores)
- **Phase 8 (US6 - Trait Updates)**: Depends on Phase 2 + US1 (events pipeline must be emitting)
- **Phase 9 (Polish)**: Depends on all desired user stories

### User Story Dependencies

```
Phase 1 (Setup)
  └─► Phase 2 (Foundational: CdpEventEmitter + Camel extensions)
        ├─► US1 (Event Ingestion) ─────────────────────────┐
        ├─► US2 (Identity Resolution) ──────┐              │
        │     └─► US3 (Consent) ─────────┐  │              │
        │           └─► US4 (Compound) ──┘  │              │
        ├─► US5 (Scoring) ──────────────────┘              │
        └─► US6 (Trait Updates) ◄──────────────────────────┘
              └─► Phase 9 (Polish)
```

### Within Each User Story

- DTOs/models before services
- Services before controllers/endpoints
- Backend before frontend
- botbat-console before console-v2 (production first)

### Parallel Opportunities

- **Phase 1**: T002, T003, T004, T005, T006, T007 all run in parallel
- **Phase 2**: T011, T012 run in parallel (different projects: Camel vs botbat-apis)
- **US1**: T014, T015, T016 run in parallel (different source modules)
- **US3**: T029, T030 run in parallel (different frontend projects)
- **US4**: T034, T035 run in parallel (different frontend projects)
- **US5**: T039, T040, T041, T042 run in parallel (independent pages/components)
- **US6**: T046, T048 run in parallel (different projects)
- **US1 + US2 + US5**: Can be developed in parallel after Phase 2

---

## Parallel Example: Phase 1 Setup

```bash
# Launch all scaffold tasks together:
Task: "Create CdpPipelineMessage interface" (T001)
Task: "Create cdp-identity module scaffold" (T002)
Task: "Create cdp-scoring module scaffold" (T003)
Task: "Create identity resolution DTOs" (T004)
Task: "Create scoring DTOs" (T005)
Task: "Create consent enforcement DTOs" (T006)
Task: "Add Prisma migration for consent policy" (T007)
```

## Parallel Example: User Story 1 Event Hooks

```bash
# After T013 (campaign consumer hook), launch remaining hooks in parallel:
Task: "Hook into channel webhooks" (T014)
Task: "Hook into conversation lifecycle" (T015)
Task: "Hook into workflow runtime" (T016)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T009)
2. Complete Phase 2: Foundational (T010–T012)
3. Complete Phase 3: US1 Event Ingestion (T013–T018)
4. **STOP and VALIDATE**: Execute a campaign, verify events on Unomi profiles
5. Deploy/demo — events flowing is immediate value

### Incremental Delivery

1. **Setup + Foundational** → Infrastructure ready
2. **US1 (Event Ingestion)** → Events flow to Unomi (MVP!)
3. **US2 (Identity Resolution)** → Contacts linked to profiles, events include profileId
4. **US3 (Consent)** → Legal compliance, opted-out contacts excluded
5. **US4 (Compound Eligibility)** → Advanced targeting with compound segments
6. **US5 (Scoring)** → Lead/support scoring on profiles
7. **US6 (Trait Updates)** → Profiles stay current automatically
8. **Polish** → Hardening, UI refinements, validation

### Parallel Team Strategy

With multiple developers after Phase 2:
- **Developer A**: US1 (Event Ingestion) → US6 (Trait Updates)
- **Developer B**: US2 (Identity Resolution) → US3 (Consent) → US4 (Compound Eligibility)
- **Developer C**: US5 (Scoring — backend + both frontends)

---

## Notes

- [P] tasks = different files/projects, no dependencies on incomplete tasks
- [Story] label maps task to specific user story for traceability
- Each user story is independently testable at its checkpoint
- Commit after each task or logical group
- All Unomi API calls must include scope (organizationId) for tenant isolation
- Event emission must be fire-and-forget — never block CPaaS operations
- Consent checks must use latest state at send time, not cached values
- Profile trait updates must be idempotent
