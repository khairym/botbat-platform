# Quickstart: Unomi-CPaaS Bidirectional Integration

**Feature Branch**: `015-unomi-cpaas-integration`

## Prerequisites

- Running Apache Unomi 2.x instance (docker-compose in `unomi/`)
- Running PostgreSQL, Redis, RabbitMQ instances
- botbat-apis running (NestJS backend)
- botbat-camel running (Quarkus/Camel integration layer)
- botbat-console running (React frontend)

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│ Campaign Module / Conversation Module / Workflow     │
│ (botbat-apis)                                       │
│                                                      │
│  ┌──────────────────┐  ┌───────────────────────┐   │
│  │ CdpEventEmitter  │  │ IdentityResolution    │   │
│  │ Service           │  │ Service               │   │
│  └────────┬─────────┘  └───────────┬───────────┘   │
│           │                        │                 │
│  ┌────────▼─────────┐  ┌──────────▼──────────┐    │
│  │ ConsentEnforce-  │  │ CampaignEligibility │    │
│  │ ment Service     │  │ Service              │    │
│  └────────┬─────────┘  └──────────┬──────────┘    │
└───────────┼─────────────────────────┼────────────────┘
            │ RabbitMQ                │ HTTP
            ▼                         ▼
┌──────────────────────┐  ┌──────────────────────────┐
│ botbat-camel         │  │ Apache Unomi             │
│ CdpPipelineRoute     │  │ /cxs/profiles/search     │
│ → event-track        │──│ /cxs/eventcollector      │
│ → profile-enrich     │  │ /cxs/segments            │
│ → segment-evaluate   │  │ /cxs/rules               │
└──────────────────────┘  └──────────────────────────┘
```

## New Modules/Services

### 1. CdpEventEmitter (botbat-apis)

**Location**: `botbat-apis/src/modules/cdp/cdp-events/cdp-event-emitter.service.ts`

Publishes CDP events to RabbitMQ `Camel-cdp-pipeline` queue. Injected into campaign, conversation, and workflow modules.

```typescript
// Usage in campaign execution
@Injectable()
class CampaignExecutionConsumer {
  constructor(private cdpEventEmitter: CdpEventEmitterService) {}

  async processSingleMessage(message) {
    const result = await this.channelIntegrator.send(message);
    
    // Emit event to Unomi via RabbitMQ → Camel
    await this.cdpEventEmitter.emitCampaignEvent(
      result.success ? 'campaign.sent' : 'campaign.failed',
      {
        campaignId: message.campaignId,
        messageId: message.messageId,
        channel: message.channelType,
        contactId: message.contactId,
        profileId: message.profileId, // From identity resolution
      },
      message.organizationId
    );
  }
}
```

### 2. IdentityResolutionService (botbat-apis)

**Location**: `botbat-apis/src/modules/cdp/cdp-identity/identity-resolution.service.ts`

Batch-resolves campaign contacts to Unomi profiles during audience preparation.

```typescript
// Usage in campaign execution
async executeCampaign(campaignId: string) {
  const contacts = await this.getContacts(page);
  
  // Resolve contacts to Unomi profiles
  const resolved = await this.identityResolution.resolveContacts(
    contacts,
    organizationId
  );
  
  // Filter by consent
  const eligible = await this.consentEnforcement.filterByConsent(
    resolved,
    campaign.channel,
    'marketing',
    organizationId
  );
  
  // Batch and send only eligible contacts
  this.createBatches(eligible);
}
```

### 3. ConsentEnforcementService (botbat-apis)

**Location**: `botbat-apis/src/modules/cdp/cdp-consent/consent-enforcement.service.ts`

Checks consent before campaign sends. Uses organization default policy for profiles without explicit consent.

### 4. ScoringService (botbat-apis)

**Location**: `botbat-apis/src/modules/cdp/cdp-scoring/scoring.service.ts`

Management interface for creating/listing/deleting scoring rules. Scoring rules are Unomi rules with `incrementScoresAction`.

### 5. CampaignEligibilityService (botbat-apis)

**Location**: `botbat-apis/src/modules/campaign/service/campaign-eligibility.service.ts`

Resolves compound segment eligibility (AND/OR segment combinations) with consent and frequency-cap filtering.

## Event Flow (End-to-End)

```
1. Campaign sends WhatsApp message
   └─ CampaignExecutionConsumer.processSingleMessage()
       └─ cdpEventEmitter.emitCampaignEvent('campaign.sent', {...})
           └─ RabbitMQ → Camel-cdp-pipeline queue

2. botbat-camel receives message
   └─ CdpPipelineRoute handles action=event-track
       └─ UnomiEventTransformer transforms to Unomi format
           └─ UnomiClientService.trackEvent()
               └─ POST /cxs/eventcollector

3. Unomi processes event
   └─ Updates profile event history
   └─ Evaluates scoring rules → updates profile.scores
   └─ Re-evaluates segment conditions → updates membership

4. Profile trait update (async, via same pipeline)
   └─ CdpPipelineRoute action=profile-enrich
       └─ UnomiClientService.upsertProfile()
           └─ Updates lastContactedAt, totalCampaignsReceived
```

## Key Configuration

### Environment Variables (botbat-apis)
```bash
CDP_BASE_URL=http://localhost:8181/cxs/    # Unomi REST API
CDP_USERNAME=karaf                          # Unomi auth
CDP_PASSWORD=karaf
RABBITMQ_HOST=localhost                     # Message broker
RABBITMQ_PORT=5672
REDIS_HOST=localhost                        # Identity resolution cache
REDIS_PORT=6379
```

### Environment Variables (botbat-camel)
```bash
UNOMI_BASE_URL=http://localhost:8181/cxs/
UNOMI_USERNAME=karaf
UNOMI_PASSWORD=karaf
UNOMI_CONNECT_TIMEOUT_MS=5000
UNOMI_READ_TIMEOUT_MS=10000
```

## Testing Approach

1. **Unit tests**: Mock Unomi HTTP calls, test event emission, identity resolution, consent logic
2. **Integration tests**: Use running Unomi instance, test full event flow from campaign → Unomi
3. **E2E tests**: Create campaign, execute, verify events on Unomi profile

## Migration

### Consent Data Migration
Existing profiles have channel-level consent. Migration restructures to channel+purpose:
```
Before: { "email": { "status": "GRANTED" } }
After:  { "email": { "marketing": { "status": "GRANTED" } } }
```

Run via one-time migration script that reads all profiles and updates consent structure.
