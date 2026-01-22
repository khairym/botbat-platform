---
name: Integrations Module Implementation
overview: Create a complete integrations module to manage CRM integrations (Salesforce, HubSpot, Zoho, Dynamics, Pipedrive, Custom), webhooks, API keys, and sync operations. Fix frontend issues and implement all missing backend endpoints.
todos:
  - id: fix-frontend-import
    content: Fix missing Link2 import in CRMIntegrations.tsx component
    status: completed
  - id: create-prisma-schema
    content: Create Prisma schema models for CRMIntegration, Webhook, APIKey, SyncLog, CDPSyncConfig, and related entities
    status: completed
  - id: create-prisma-migration
    content: Generate and run Prisma migration for integrations schema
    status: completed
    dependencies:
      - create-prisma-schema
  - id: create-dtos
    content: Create DTOs for all integration operations (CRM, Webhooks, API Keys, Sync)
    status: completed
  - id: create-crm-controller
    content: Create CRM integrations controller with all endpoints (CRUD, OAuth, sync, field mappings)
    status: completed
    dependencies:
      - create-dtos
  - id: create-webhooks-controller
    content: Create webhooks controller with CRUD, delivery, and retry endpoints
    status: completed
    dependencies:
      - create-dtos
  - id: create-api-keys-controller
    content: Create API keys controller with CRUD, usage tracking, and scope management
    status: completed
    dependencies:
      - create-dtos
  - id: create-stats-controller
    content: Create integrations stats controller for dashboard statistics
    status: completed
  - id: create-crm-service
    content: Create CRM integrations service with CRUD, connection testing, and sync management
    status: completed
    dependencies:
      - create-prisma-migration
  - id: create-crm-providers
    content: Create CRM provider services (Salesforce, HubSpot, Zoho, Dynamics, Pipedrive, Custom)
    status: completed
    dependencies:
      - create-crm-service
  - id: create-oauth-service
    content: Create OAuth service for handling OAuth 2.0 flows and token management
    status: completed
    dependencies:
      - create-crm-service
  - id: create-webhooks-service
    content: Create webhooks service with delivery logic, retry mechanism, and secret management
    status: completed
    dependencies:
      - create-prisma-migration
  - id: create-api-keys-service
    content: Create API keys service with secure key generation, hashing, and usage tracking
    status: completed
    dependencies:
      - create-prisma-migration
  - id: create-sync-service
    content: Create sync service for CDP-CRM synchronization with job scheduling and conflict resolution
    status: completed
    dependencies:
      - create-crm-service
      - create-prisma-migration
  - id: create-integrations-module
    content: Create integrations module and register all controllers and services
    status: completed
    dependencies:
      - create-crm-controller
      - create-webhooks-controller
      - create-api-keys-controller
      - create-stats-controller
  - id: register-module
    content: Register IntegrationsModule in app.module.ts
    status: completed
    dependencies:
      - create-integrations-module
---

# Integrations Module Implem

entation Plan

## Overview

The frontend expects comprehensive integrations functionality that is currently missing from the backend. This plan covers:

1. Fixing frontend bugs (missing `Link2` import)
2. Creating database schema for all integration entities
3. Implementing complete backend module with all required endpoints
4. Supporting both OAuth 2.0 and API key authentication for CRM providers

## Architecture

The integrations module will be structured as follows:

```javascript
integrations/
├── integrations.module.ts
├── controllers/
│   ├── crm-integrations.controller.ts
│   ├── webhooks.controller.ts
│   ├── api-keys.controller.ts
│   └── integrations-stats.controller.ts
├── services/
│   ├── crm-integrations.service.ts
│   ├── webhooks.service.ts
│   ├── api-keys.service.ts
│   ├── crm-oauth.service.ts (OAuth handling)
│   ├── crm-providers/
│   │   ├── salesforce.provider.ts
│   │   ├── hubspot.provider.ts
│   │   ├── zoho.provider.ts
│   │   ├── dynamics.provider.ts
│   │   ├── pipedrive.provider.ts
│   │   └── custom.provider.ts
│   └── sync.service.ts (for CDP sync operations)
├── dtos/
│   ├── crm-integration.dto.ts
│   ├── webhook.dto.ts
│   ├── api-key.dto.ts
│   └── sync.dto.ts
└── prisma/
    └── migrations/ (database schema changes)
```



## Implementation Steps

### 1. Fix Frontend Bug

**File**: `botbat-console/src/pages/integrations/components/CRMIntegrations.tsx`

- Add missing `Link2` import from `lucide-react` (line 402 uses it but it's not imported)

### 2. Database Schema (Prisma)

**File**: `botbat-apis/prisma/schema.prisma`Add the following models:

- **CRMIntegration**: Stores CRM provider configurations, OAuth tokens, sync settings
- **FieldMapping**: Maps CDP fields to CRM fields
- **SyncLog**: Tracks sync operation history and results
- **SyncError**: Stores individual record sync errors
- **Webhook**: Webhook configurations
- **WebhookDelivery**: Webhook delivery attempts and history
- **APIKey**: API key management with scopes and rate limits
- **CDPSyncConfig**: CDP synchronization configuration
- **ThirdPartyApp**: Available third-party apps (can be seeded data)

Key relationships:

- `CRMIntegration` belongs to `Organization`
- `SyncLog` belongs to `CRMIntegration`
- `Webhook` belongs to `Organization`
- `APIKey` belongs to `Organization`
- `CDPSyncConfig` belongs to `CRMIntegration`

### 3. Database Migration

**Action**: Create Prisma migration for new schema

- Run `npx prisma migrate dev --name add_integrations_module`

### 4. Backend Module Structure

#### 4.1 DTOs

Create DTOs matching frontend types:

- `CreateCRMIntegrationDto`
- `UpdateCRMIntegrationDto`
- `CreateWebhookDto`
- `UpdateWebhookDto`
- `CreateAPIKeyDto`
- `UpdateAPIKeyDto`
- `SyncSettingsDto`
- `FieldMappingDto`

#### 4.2 CRM Integrations Controller

**File**: `botbat-apis/src/modules/integrations/controllers/crm-integrations.controller.ts`Endpoints:

- `GET /api/v1/integrations/crm` - List CRM integrations
- `GET /api/v1/integrations/crm/:id` - Get integration by ID
- `POST /api/v1/integrations/crm` - Create new integration
- `PATCH /api/v1/integrations/crm/:id` - Update integration
- `DELETE /api/v1/integrations/crm/:id` - Delete integration
- `POST /api/v1/integrations/crm/:id/test` - Test connection
- `POST /api/v1/integrations/crm/oauth/:provider/connect` - Initiate OAuth
- `POST /api/v1/integrations/crm/oauth/:provider/callback` - OAuth callback
- `POST /api/v1/integrations/crm/:id/disconnect` - Disconnect integration
- `PATCH /api/v1/integrations/crm/:id/sync-settings` - Update sync settings
- `PUT /api/v1/integrations/crm/:id/field-mappings` - Update field mappings
- `POST /api/v1/integrations/crm/:id/sync` - Trigger manual sync
- `GET /api/v1/integrations/crm/:id/sync-logs` - Get sync logs
- `GET /api/v1/integrations/crm/:id/sync-logs/:logId` - Get specific sync log
- `GET /api/v1/integrations/crm/:id/cdp-sync` - Get CDP sync config
- `PATCH /api/v1/integrations/crm/:id/cdp-sync` - Update CDP sync config
- `POST /api/v1/integrations/crm/:id/cdp-sync/toggle` - Toggle CDP sync
- `GET /api/v1/integrations/crm/:id/contacts/:customerId` - Get CRM contact
- `POST /api/v1/integrations/crm/:id/leads` - Create CRM lead
- `POST /api/v1/integrations/crm/:id/cases` - Create CRM case
- `GET /api/v1/integrations/crm/:id/url/:entityType/:entityId` - Get CRM URL

#### 4.3 Webhooks Controller

**File**: `botbat-apis/src/modules/integrations/controllers/webhooks.controller.ts`Endpoints:

- `GET /api/v1/integrations/webhooks` - List webhooks
- `GET /api/v1/integrations/webhooks/:id` - Get webhook by ID
- `POST /api/v1/integrations/webhooks` - Create webhook
- `PATCH /api/v1/integrations/webhooks/:id` - Update webhook
- `DELETE /api/v1/integrations/webhooks/:id` - Delete webhook
- `POST /api/v1/integrations/webhooks/:id/test` - Test webhook
- `POST /api/v1/integrations/webhooks/:id/toggle` - Toggle webhook status
- `POST /api/v1/integrations/webhooks/:id/regenerate-secret` - Regenerate secret
- `GET /api/v1/integrations/webhooks/:id/deliveries` - Get delivery history
- `POST /api/v1/integrations/webhooks/:id/deliveries/:deliveryId/retry` - Retry delivery
- `GET /api/v1/integrations/webhooks/event-types` - Get available event types

#### 4.4 API Keys Controller

**File**: `botbat-apis/src/modules/integrations/controllers/api-keys.controller.ts`Endpoints:

- `GET /api/v1/integrations/api-keys` - List API keys
- `GET /api/v1/integrations/api-keys/:id` - Get API key by ID
- `POST /api/v1/integrations/api-keys` - Create API key (returns full key once)
- `PATCH /api/v1/integrations/api-keys/:id` - Update API key
- `POST /api/v1/integrations/api-keys/:id/revoke` - Revoke API key
- `GET /api/v1/integrations/api-keys/:id/usage` - Get usage statistics
- `GET /api/v1/integrations/api-keys/scopes` - Get available scopes

#### 4.5 Integrations Stats Controller

**File**: `botbat-apis/src/modules/integrations/controllers/integrations-stats.controller.ts`Endpoints:

- `GET /api/v1/integrations/stats` - Get integration statistics

#### 4.6 Services

**CRM Integrations Service** (`crm-integrations.service.ts`):

- CRUD operations for CRM integrations
- Connection testing
- Sync operations management
- Field mapping management

**CRM OAuth Service** (`crm-oauth.service.ts`):

- OAuth 2.0 flow handling
- Token storage and refresh
- Provider-specific OAuth implementations

**CRM Provider Services** (in `crm-providers/`):

- `SalesforceProvider`: Salesforce API integration
- `HubSpotProvider`: HubSpot API integration
- `ZohoProvider`: Zoho API integration
- `DynamicsProvider`: Microsoft Dynamics integration
- `PipedriveProvider`: Pipedrive API integration
- `CustomProvider`: Generic REST API provider

**Webhooks Service** (`webhooks.service.ts`):

- Webhook CRUD
- Webhook delivery and retry logic
- Secret generation and validation
- Event delivery to webhook URLs

**API Keys Service** (`api-keys.service.ts`):

- API key generation (using crypto)
- Key hashing for storage (never store plain keys)
- Scope validation
- Usage tracking
- Rate limiting integration

**Sync Service** (`sync.service.ts`):

- Sync job scheduling
- Data transformation
- Conflict resolution
- Error handling and logging

#### 4.7 Integration Module

**File**: `botbat-apis/src/modules/integrations/integrations.module.ts`

- Import required modules (HttpModule for external API calls, BullModule for sync jobs)
- Export services for use in other modules
- Register controllers

#### 4.8 Register Module in App

**File**: `botbat-apis/src/app.module.ts`

- Import `IntegrationsModule` in the imports array

### 5. Key Implementation Details

#### OAuth 2.0 Flow

- Store OAuth state in session/database for validation
- Handle callback with code exchange
- Store tokens encrypted
- Implement token refresh logic
- Provider-specific OAuth endpoints and scopes

#### API Key Security

- Generate keys using crypto.randomBytes
- Hash keys before storing (bcrypt or similar)
- Show full key only once on creation
- Track usage for rate limiting

#### Webhook Delivery

- Use queue system (BullMQ) for async delivery
- Implement retry logic with exponential backoff
- Store delivery history
- Validate webhook signatures

#### Sync Operations

- Use BullMQ for background sync jobs
- Support real-time, scheduled, and manual syncs
- Transform data based on field mappings
- Handle conflicts per resolution strategy
- Log all operations for debugging

### 6. Testing Considerations

- Unit tests for services
- Integration tests for controllers
- OAuth flow testing (mock providers)
- Webhook delivery testing
- Sync operation testing

## Files to Create/Modify

### Frontend (1 file)

- `botbat-console/src/pages/integrations/components/CRMIntegrations.tsx` - Fix import

### Backend (20+ files)

- `botbat-apis/prisma/schema.prisma` - Add models
- `botbat-apis/src/modules/integrations/integrations.module.ts`