# Feature Specification: Unomi-CPaaS Bidirectional Integration

**Feature Branch**: `015-unomi-cpaas-integration`  
**Created**: 2026-02-10  
**Status**: Draft  
**Input**: Map Unomi entities to CPaaS domain with clean architecture for identity resolution, event ingestion, segmentation, scoring, consent management, and bidirectional integration flow.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - CPaaS Event Ingestion into Unomi (Priority: P1)

As a platform operator, I want every meaningful CPaaS interaction (campaign delivery, message status, conversation milestones) to automatically flow into Unomi as behavioral events, so that customer profiles accumulate a complete activity history that powers smarter segmentation and scoring.

**Why this priority**: Without event ingestion, Unomi profiles have no behavioral data. This is the foundation that makes segments, scores, and decision points valuable. Everything else depends on events flowing in.

**Independent Test**: Send a campaign message to a contact. Verify that delivery status events (sent, delivered, read, failed) appear on that contact's Unomi profile within seconds. Query the profile's event history and confirm event properties include channel, campaignId, templateId, and timestamp.

**Acceptance Scenarios**:

1. **Given** a campaign sends a WhatsApp message to a contact, **When** the message is delivered, **Then** a `campaign.delivered` event is recorded on the contact's Unomi profile with properties: channel=whatsapp, campaignId, templateId, contactId, timestamp.
2. **Given** a contact replies to a campaign message, **When** the reply is received, **Then** a `message.received` event is recorded on the profile with properties: channel, messageType, conversationId.
3. **Given** a conversation is escalated from bot to human agent, **When** the handoff occurs, **Then** an `inbox.handoff_to_agent` event is recorded with properties: reason, agentId, conversationId.
4. **Given** a campaign message bounces (invalid number, blocked), **When** the provider reports the bounce, **Then** a `campaign.bounced` event is recorded with properties: channel, bounceReason, campaignId.
5. **Given** a workflow step completes for a contact, **When** the step finishes, **Then** a `flow.step.completed` event is recorded with properties: flowId, stepId, outcome.

---

### User Story 2 - Identity Resolution Across Channels (Priority: P1)

As a platform operator, I want the system to automatically match incoming contacts to existing Unomi profiles using phone number, email, or WhatsApp ID, so that a single customer who interacts via multiple channels has one unified profile rather than duplicates.

**Why this priority**: Identity resolution is the prerequisite for a useful customer 360 view. Without it, campaign contacts and CDP profiles remain disconnected, defeating the purpose of a CDP.

**Independent Test**: Create a campaign targeting a file-uploaded audience with phone numbers. Verify that contacts whose phone numbers match existing Unomi profiles are linked (not duplicated). Check that the profile's event history includes both campaign events and prior CDP activity.

**Acceptance Scenarios**:

1. **Given** a campaign contact has phone number +971501234567, **When** a Unomi profile already exists with that phone, **Then** the campaign links to the existing profile (no duplicate created) and events are recorded on it.
2. **Given** a contact first interacts via email campaign, then later via WhatsApp, **When** both identifiers belong to the same person, **Then** both interactions appear on a single unified profile.
3. **Given** no existing profile matches the contact's identifiers, **When** the campaign processes the contact, **Then** a new Unomi profile is created with the available identifiers (phone, email, name).
4. **Given** two profiles are discovered to represent the same person (same email, different phone entries), **When** a merge is triggered, **Then** one profile absorbs the other's events, segments, and properties without data loss.

---

### User Story 3 - Consent Enforcement Before Campaign Sends (Priority: P2)

As a compliance officer, I want the system to check each contact's consent status in Unomi before sending campaign messages, so that contacts who have opted out of marketing on a given channel are automatically excluded from sends.

**Why this priority**: Consent enforcement is a legal requirement and business risk. It builds on the identity resolution (P1) to look up the right profile and check consent.

**Independent Test**: Create a segment-based campaign. Manually revoke WhatsApp marketing consent for one profile in the segment. Execute the campaign and verify that the opted-out contact is skipped while others receive messages. Check that the skip reason is logged.

**Acceptance Scenarios**:

1. **Given** a profile has `consent.whatsapp.marketing = DENIED`, **When** a WhatsApp marketing campaign targets that profile, **Then** the contact is excluded from the send with reason "consent_denied".
2. **Given** a profile has `consent.email.marketing = GRANTED`, **When** an email marketing campaign targets that profile, **Then** the contact is included in the send.
3. **Given** a profile has no consent record for the campaign's channel, **When** the campaign is processed, **Then** the contact is treated based on a configurable default policy (opt-in or opt-out by default, set per organization).
4. **Given** a contact revokes consent AFTER a campaign is scheduled but BEFORE execution, **When** the campaign runs, **Then** the latest consent state is checked at send time and the contact is excluded.

---

### User Story 4 - Segment-Driven Campaign Eligibility (Priority: P2)

As a marketer, I want to combine multiple segment conditions for campaign targeting (e.g., "Dubai leads" AND "has WhatsApp consent" AND "not contacted in 24 hours"), so that campaigns reach only the right audience without manual list management.

**Why this priority**: Extends the existing snapshot-based segment targeting with compound eligibility rules, making segments actionable for compliance and frequency capping.

**Independent Test**: Create three segments in Unomi: geographic segment, consent segment, and recency segment. Create a campaign using compound eligibility. Verify only profiles matching ALL conditions are included.

**Acceptance Scenarios**:

1. **Given** a marketer configures campaign eligibility as "Segment A AND Segment B", **When** the campaign audience is resolved, **Then** only profiles that belong to BOTH segments are included.
2. **Given** a profile was contacted less than 24 hours ago, **When** a campaign requires "NotContactedIn24h" segment, **Then** the profile is excluded from the audience.
3. **Given** segment membership changes between campaign creation and execution, **When** the campaign runs, **Then** the audience is resolved at execution time (not creation time) for real-time accuracy.

---

### User Story 5 - Profile Scoring and Score-Based Decisions (Priority: P3)

As a business user, I want to define scoring rules (lead score, support priority score) based on profile traits and behavioral events, and use those scores to influence campaign targeting, inbox routing, and workflow branching.

**Why this priority**: Scoring converts raw behavioral data into actionable signals. It depends on event ingestion (P1) to have meaningful data to score.

**Independent Test**: Define a lead scoring rule that awards points for: viewing pricing page (+10), replying to campaign (+5), requesting brochure (+20). Trigger these events for a test profile. Verify the profile's lead score is computed correctly. Use the score in a segment condition ("High Lead Score > 30") and verify segment membership.

**Acceptance Scenarios**:

1. **Given** a scoring rule "lead_score" is defined with event-based criteria, **When** matching events occur on a profile, **Then** the profile's lead score is incremented according to the rule.
2. **Given** a profile has a support priority score above a defined threshold, **When** a conversation is routed, **Then** the platform can query the score to influence routing decisions.
3. **Given** a marketer creates a segment "High Lead Score" with condition `scores.lead > 30`, **When** profiles accumulate enough events, **Then** they automatically enter the segment.

---

### User Story 6 - Profile Trait Updates from CPaaS Activity (Priority: P3)

As a platform operator, I want the system to automatically update Unomi profile traits based on CPaaS activity (e.g., set lastContactedAt after a campaign send, update preferredLanguage from conversation metadata), so that profile data stays current without manual intervention.

**Why this priority**: Keeping profiles up-to-date ensures segments and scores reflect reality. Depends on event ingestion pipeline being in place.

**Independent Test**: Send a campaign to a contact. Verify that the profile's `lastContactedAt` property is updated. Start a conversation with language detection. Verify `preferredLanguage` is updated on the profile.

**Acceptance Scenarios**:

1. **Given** a campaign message is sent to a profile, **When** delivery is confirmed, **Then** the profile's `lastContactedAt` property is updated to the current timestamp.
2. **Given** a conversation detects the contact's preferred language as Arabic, **When** the conversation property is set, **Then** the profile's `preferredLanguage` is updated.
3. **Given** a contact completes a purchase via a flow, **When** the conversion event is recorded, **Then** the profile's `lifetimeValue` is incremented by the purchase amount and `leadStage` is updated to "customer".

---

### Edge Cases

- What happens when Unomi is temporarily unavailable? CPaaS operations (campaign sends, conversations) must continue without interruption; events are queued and retried when Unomi recovers.
- What happens when a profile merge results in conflicting property values (e.g., two different email addresses)? The system retains the most recently updated value and stores alternates in a secondary field.
- What happens when event ingestion volume spikes (large campaign to 100K+ contacts)? Events are batched and processed asynchronously to avoid overwhelming Unomi.
- What happens when a contact's phone number changes? The old identifier remains as an alias; new interactions on the new number still resolve to the same profile.
- What happens when consent is updated mid-campaign-execution? The system checks consent at per-message send time, not just at campaign start.
- What happens when an organization is deleted? All profiles, events, and segments scoped to that organization are purged from Unomi.

## Requirements *(mandatory)*

### Functional Requirements

**Event Ingestion**

- **FR-001**: System MUST emit Unomi events for all campaign delivery status changes (sent, delivered, read, failed, bounced).
- **FR-002**: System MUST emit Unomi events for inbound messages (message.received) with properties: channel, messageType, conversationId, profileId.
- **FR-003**: System MUST emit Unomi events for conversation lifecycle milestones (started, escalated, resolved) with relevant context properties.
- **FR-004**: System MUST emit Unomi events for workflow step completions (flow.step.completed, flow.error) with flowId and stepId.
- **FR-005**: System MUST emit Unomi events for consent changes (consent.updated) with channel, purpose, previousStatus, newStatus.
- **FR-006**: All emitted events MUST include tenantId (organization scope), channel, and contact identifier properties.
- **FR-007**: Event emission MUST be asynchronous and non-blocking to CPaaS operations; if Unomi is unavailable, events MUST be queued and retried.

**Identity Resolution**

- **FR-008**: System MUST attempt to match campaign contacts to existing Unomi profiles by phone number, email, or WhatsApp ID before creating new profiles.
- **FR-009**: System MUST support profile merging when two profiles are identified as the same person, consolidating events, segments, scores, and properties.
- **FR-010**: System MUST create a new Unomi profile when no match is found, populating available identifiers and traits from the campaign contact data.
- **FR-011**: System MUST store alternate identifiers (previous phone numbers, secondary emails) as profile aliases for future matching.

**Consent Enforcement**

- **FR-012**: System MUST check the target profile's consent status for the campaign's channel and purpose before sending each message.
- **FR-013**: System MUST exclude contacts with DENIED or REVOKED consent from campaign sends, logging the exclusion reason.
- **FR-014**: System MUST support a configurable default consent policy per organization (default opt-in or default opt-out) for profiles without explicit consent records.
- **FR-015**: Consent checks MUST use the latest state at send time, not a cached or snapshot value.

**Segment-Based Eligibility**

- **FR-016**: System MUST support compound segment conditions for campaign targeting (AND/OR combinations of multiple segments).
- **FR-017**: System MUST resolve campaign audiences at execution time for segment-based campaigns, reflecting current segment membership.
- **FR-018**: System MUST support frequency-capping segments (e.g., "not contacted in N hours") based on `lastContactedAt` profile property.

**Scoring**

- **FR-019**: System MUST expose Unomi scoring rules through the management interface, allowing creation and editing of score definitions.
- **FR-020**: System MUST display profile scores in the profile detail view.
- **FR-021**: System MUST allow segments to use score thresholds as conditions (e.g., "lead score > 30").

**Profile Trait Updates**

- **FR-022**: System MUST update profile properties (`lastContactedAt`, `lastChannel`, `totalCampaignsReceived`) after campaign delivery events.
- **FR-023**: System MUST update profile properties from conversation metadata (e.g., `preferredLanguage`, `lastSeenAt`) when meaningful changes are detected.
- **FR-024**: Profile trait updates MUST be idempotent; processing the same event twice must not corrupt profile data.

**Multi-Tenancy and Privacy**

- **FR-025**: Every Unomi operation (event, profile, segment, score) MUST include the organization's tenantId as the scope, enforcing strict tenant isolation.
- **FR-026**: System MUST NOT store full message bodies in Unomi; only references (messageId, templateId) and derived signals (intent, topic, sentiment) are stored.
- **FR-027**: System MUST support configurable event retention periods per organization.

### Key Entities

- **Profile**: Unified customer identity in Unomi. Key attributes: identifiers (phone, email, whatsappId), traits (firstName, lastName, preferredLanguage, country, leadStage, lifetimeValue), consent state per channel/purpose, scores (lead, supportPriority), segment memberships. Linked to all behavioral events.
- **Event**: An observed interaction or status change. Key attributes: eventType (e.g., campaign.delivered, message.received), properties (channel, campaignId, flowId, templateId, agentId), profileId, sessionId, timestamp, scope (tenantId).
- **Segment**: Dynamic audience defined by conditions on profile traits, scores, or event history. Used for campaign targeting, inbox routing, workflow branching, and compliance filtering.
- **Score**: Computed value on a profile based on behavioral events and trait conditions. Examples: lead score, support priority score, churn risk. Defined by scoring rules that specify which events/traits contribute and their weights.
- **Consent**: Per-channel, per-purpose permission record on a profile. Channels: whatsapp, email, sms, push. Purposes: marketing, transactional, support. States: GRANTED, DENIED, REVOKED.
- **Session**: Time-bounded interaction context (e.g., a WhatsApp conversation session, a website visit). Used for attribution windows and real-time decision-making within a single interaction.

### Assumptions

- Apache Unomi 2.x is the CDP engine and is deployed alongside the CPaaS platform.
- The existing Camel integration layer (`botbat-camel`) with `UnomiClientService` and event tracking routes is available and can be activated as the event ingestion transport.
- Campaign module, workflow runtime, and conversation/inbox modules are the primary event sources.
- Organization IDs in the CPaaS platform map 1:1 to Unomi scopes for tenant isolation.
- Profile properties in Unomi follow a schema that is pre-registered via the existing property management API.
- Event batching and async processing use the existing BullMQ/RabbitMQ infrastructure.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of campaign delivery events (sent, delivered, failed, bounced, read) are captured on the corresponding Unomi profile within 60 seconds of occurrence.
- **SC-002**: Identity resolution matches at least 90% of campaign contacts to existing Unomi profiles when the contact's phone or email already exists in the CDP.
- **SC-003**: Consent-denied contacts are excluded from campaign sends with zero false sends (no messages sent to opted-out contacts).
- **SC-004**: Profile trait updates (lastContactedAt, totalCampaignsReceived) are accurate and reflect the latest campaign activity within 60 seconds.
- **SC-005**: Event ingestion pipeline handles 10,000 events per minute without message loss or CPaaS operation degradation.
- **SC-006**: Scoring rules produce correct score values within 5 minutes of qualifying events being ingested.
- **SC-007**: Compound segment eligibility resolves correctly, excluding ineligible profiles (wrong segment, missing consent, recently contacted) with zero false inclusions.
- **SC-008**: All Unomi operations enforce tenant isolation; no cross-organization data leakage occurs under any scenario.
