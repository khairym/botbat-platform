# Research: Workflow Node Editor Completion

**Feature**: 001-workflow-node-editors
**Date**: 2026-01-22
**Research Phase**: Phase 0 - Technical Research & Decision Making

## Overview

This document consolidates research findings for completing missing/broken workflow node editors in the Botbat CPaaS platform. Research focused on three primary areas:
1. Twilio voice/telephony integration
2. Google Calendar and Microsoft Outlook integration
3. Loop editor bug fix in React Flow

---

## 1. Loop Editor Bug Fix

### Decision: Implement Enhanced Loop Configuration

**Rationale**: The current loop editor shows text message fields instead of loop iteration controls. Industry research of workflow builders (n8n, Dify, Salesforce Flow Builder) reveals comprehensive loop configuration is standard practice.

### Root Cause Analysis
- **File**: `botbat-console/src/components/studio/Editors/loop-editor.tsx`
- **Issue**: Fields `content` and `waitForReply` (text message fields) instead of loop fields
- **Cause**: Editor was copy-pasted from text-editor.tsx and never updated

### Recommended Fields

| Field | Type | Purpose | Default | Validation |
|-------|------|---------|---------|------------|
| `arrayVariable` | string | Array to iterate over | Required | Must reference existing variable |
| `itemVariable` | string | Variable name for current item | 'item' | Valid JavaScript identifier |
| `indexVariable` | string | Variable name for current index | 'index' | Valid JavaScript identifier |
| `iterationLimit` | number | Max iterations (safety) | 100 | 1-1000 range |
| `breakCondition` | string | Optional early exit condition | '' | JavaScript expression |

### Implementation Pattern

Use existing codebase pattern:
- **Form State**: Plain `useState` (no external form library needed)
- **Validation**: Separate `validateForm()` function
- **Sync**: `useEffect` to sync node data → form state
- **Save**: Drawer's `save()` function to save form state → node data

### Backend Updates Required

Update `/botbat-apis/src/modules/workflow-execution/types/node-data.d.ts`:

```typescript
export interface ILoopNodeData extends IBaseNodeData {
  arrayVariable: string;      // Array to iterate over
  itemVariable: string;        // Variable name for current item
  indexVariable?: string;      // Variable name for current index
  iterationLimit: number;      // Max iterations (1-1000)
  breakCondition?: string;     // Optional JavaScript break condition
}
```

### Alternatives Considered

**Option B: Minimal Fix** - Just match current backend (`counter: number`)
- **Rejected**: Too simplistic, doesn't match industry standards
- **Why**: Loop nodes in production workflow builders require array source, iteration control, and safety limits

---

## 2. Twilio Voice/Telephony Integration

### Decision: Use nestjs-twilio with Multi-Tenant Subaccount Pattern

**Rationale**: Twilio subaccounts provide true tenant isolation with centralized billing. The `nestjs-twilio` package provides clean dependency injection integration with NestJS.

### Recommended NPM Packages

```json
{
  "twilio": "^5.0.0",
  "nestjs-twilio": "^4.0.0",
  "bottleneck": "^2.19.5"
}
```

### Architecture Decisions

#### 1. Credential Storage: Hybrid Approach

| Level | Storage | Use Case |
|-------|---------|----------|
| **System-Level** | Environment variables | Default/fallback Twilio account |
| **Organization-Level** | Database (encrypted) | Per-org Twilio subaccounts |

**Encryption**: AES-256-GCM with organization-specific keys via `TokenEncryptionService`

#### 2. Twilio Client Management: Singleton with Cache

- **Pattern**: Cache Twilio clients per organization to avoid recreating
- **Cache Key**: `${organizationId}:${accountSid}`
- **Invalidation**: Clear cache when credentials change

#### 3. Rate Limiting: Bottleneck Library

**Limits**:
- Conservative: 10 requests/second per organization
- Burst capacity: 100 requests
- Exponential backoff for 429/503 errors

#### 4. Voice Call Implementation

**Make Call**:
- Use `calls.create()` with TwiML URL callback
- Status callbacks: initiated, ringing, answered, completed
- Return call SID immediately (async operation)

**Play Audio/TTS**:
- Generate TwiML with `<Say>` (TTS) or `<Play>` (audio URL)
- Support multiple voices and languages
- Use Twilio's built-in TTS engine

**Record Calls**:
- Enable recording in initial call parameters
- Recording status callbacks to save metadata
- Download recordings to S3/storage asynchronously

**Gather DTMF**:
- Use `<Gather>` TwiML element
- Default timeout: 5 seconds (spec assumption confirmed)
- Support custom finish key (#) and digit limits

### Multi-Tenancy Considerations

**Twilio Subaccounts**:
- Create subaccount per organization via `accounts.create()`
- Store subaccount SID and auth token (encrypted) in database
- Use organization-specific client for all operations

**Cost Management**:
- Implement rate limiting per organization
- Track monthly spend in Redis
- Enforce spending limits (configurable per org)

**Webhook Validation**:
- Validate X-Twilio-Signature header
- Extract organization ID from webhook URL
- Use organization-specific auth token for validation

### Error Handling

**Retryable Errors**:
- 429 (Too Many Requests)
- 503 (Service Unavailable)
- ETIMEDOUT, ECONNRESET

**Non-Retryable Errors**:
- 400, 401, 403, 404 (client errors)
- 501 (Not Implemented)

**Retry Strategy**:
- Max retries: 3
- Exponential backoff with jitter
- Respect Retry-After header

### Testing Strategy

**Unit Tests**:
- Mock Twilio SDK using jest.fn()
- Test error handling paths
- Verify retry logic

**Integration Tests**:
- Use Twilio test credentials
- Magic numbers for simulated scenarios:
  - `+15005550006`: Success
  - `+15005550001`: Invalid phone number

### Database Schema

```typescript
// Organization table - add telephony_config JSON column
telephonyConfig: {
  provider: 'twilio',
  subaccountSid: string,
  phoneNumber: string,
  monthlyLimit: number
}

// New call_records table
{
  id: uuid,
  organizationId: uuid,
  workflowExecutionId: uuid,
  callSid: string,
  from: string,
  to: string,
  duration: number,
  recordingUrl: string,
  dtmfInput: string,
  status: enum,
  createdAt: timestamp
}
```

---

## 3. Google Calendar & Microsoft Outlook Integration

### Decision: Multi-Provider Adapter Pattern

**Rationale**: Adapter pattern with factory allows seamless support for multiple calendar providers while maintaining a unified interface. This enables cross-provider availability queries and future provider additions.

### Recommended NPM Packages

```json
{
  "@nestjs/passport": "^10.0.0",
  "passport-google-oauth20": "^2.0.0",
  "passport-microsoft": "^1.0.0",
  "@azure/msal-node": "^2.0.0",
  "@microsoft/microsoft-graph-client": "^3.0.0",
  "googleapis": "^128.0.0",
  "luxon": "^3.4.0"
}
```

### Architecture Decisions

#### 1. OAuth 2.0 Flow: Passport Strategies

**Google OAuth**:
```typescript
scope: [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events'
],
accessType: 'offline',  // Critical for refresh tokens
prompt: 'consent'       // Force consent for refresh token
```

**Microsoft OAuth**:
```typescript
scope: [
  'calendars.readwrite',
  'calendars.read.shared',
  'offline_access'  // Critical for refresh tokens
],
tenant: 'common'  // Multi-tenant support
```

#### 2. Token Storage: Encrypted Per-Organization

**Database Schema**:
```typescript
{
  organizationId: uuid,
  userId: uuid,
  provider: enum('google', 'microsoft'),
  encryptedAccessToken: text,  // AES-256-GCM encrypted
  encryptedRefreshToken: text,
  expiresAt: bigint,
  scopes: jsonb
}
```

**Encryption**: Use `TokenEncryptionService` with:
- Algorithm: AES-256-GCM
- Key derivation: PBKDF2 (100,000 iterations)
- Unique salt per token

#### 3. Token Refresh: Automatic with 5-Minute Buffer

**Strategy**:
- Check if token expires within 5 minutes
- If yes, refresh using refresh token
- Update database with new access token
- Cache refreshed token in memory (short-lived)

#### 4. Rate Limiting: Provider-Specific

**Google Calendar**:
- Limit: 1,000 queries per 100 seconds (per user)
- Burst: 10 queries per second
- Use Bottleneck library for throttling

**Microsoft Graph**:
- Limit: 4 requests per second per mailbox
- Burst: 10,000 requests in 10 minutes
- Respect Retry-After header (429 responses)

#### 5. Adapter Pattern Implementation

**Interface** (`ICalendarProvider`):
```typescript
interface ICalendarProvider {
  getFreeBusy(query: FreeBusyQuery): Promise<FreeBusyResponse>;
  createEvent(params: CreateEventParams): Promise<CalendarEvent>;
  updateEvent(params: UpdateEventParams): Promise<CalendarEvent>;
  deleteEvent(eventId: string, sendNotifications?: boolean): Promise<void>;
  listEvents(params: ListEventsParams): Promise<CalendarEvent[]>;
  findAvailableTimes(params: FindTimesParams): Promise<TimeSlot[]>;
}
```

**Factory**:
```typescript
class CalendarProviderFactory {
  create(provider: 'google' | 'microsoft', orgId: string): ICalendarProvider
}
```

### Feature Implementation

#### Check Availability (Free/Busy)

**Google**:
- Use `calendar.freebusy.query` endpoint
- Returns busy slots per calendar
- Parse response to find free gaps

**Microsoft**:
- Use `/me/calendar/getSchedule` endpoint
- Returns availability view interval (default 30 minutes)
- Alternative: `/me/findMeetingTimes` for suggestions

#### Create Calendar Event

**Google**:
```typescript
calendar.events.insert({
  calendarId: 'primary',
  sendUpdates: 'all',  // Automatically sends invitations
  conferenceDataVersion: 1  // For Google Meet
})
```

**Microsoft**:
```typescript
client.api('/me/events').post({
  // Invitations sent automatically when attendees present
  isOnlineMeeting: true,
  onlineMeetingProvider: 'teamsForBusiness'
})
```

#### Send Invitations

**Key Finding**: Both providers automatically send calendar invitations when:
- Event has attendees array populated
- `sendUpdates: 'all'` (Google) or default behavior (Microsoft)

**No separate API call needed** for sending invitations.

### Timezone Handling

**Decision**: Use Luxon library (not Temporal API yet)

**Strategy**:
1. **Store in UTC internally** (all database timestamps)
2. **Accept timezone with event creation** (user's timezone)
3. **Convert for display** (user's timezone from profile)
4. **Validate timezone strings** using Luxon's `IANAZone.isValidZone()`

**Example**:
```typescript
// Client sends: "2026-01-23T10:00:00" + timezone: "America/New_York"
// Backend converts to UTC: "2026-01-23T15:00:00Z"
// Provider receives: UTC time + original timezone for display
```

### Error Handling

**Token Expiration**:
- Automatic refresh on 401 Unauthorized
- Fallback to database refresh token
- Throw `TokenExpiredException` if refresh fails

**Rate Limiting**:
- Detect 429 Too Many Requests
- Extract Retry-After header
- Exponential backoff (max 5 retries)
- Throw `RateLimitException` if exhausted

**Conflicts**:
- Check free/busy before booking
- Throw `ConflictException` if attendee unavailable
- Suggest alternative times using `findAvailableTimes()`

### Cross-Provider Support

**Unified Service**:
```typescript
class UnifiedCalendarService {
  async checkCrossProviderAvailability(
    attendees: Array<{ email, provider }>,
    startTime, endTime
  ): Promise<FreeBusyResponse>
}
```

**Strategy**:
1. Group attendees by provider
2. Query each provider in parallel
3. Merge results into unified response
4. Find common availability across all providers

---

## Key Technical Decisions Summary

| Decision Area | Choice | Rationale |
|---------------|--------|-----------|
| **Loop Editor** | Enhanced configuration | Industry standard, prevents infinite loops |
| **Telephony Provider** | Twilio with subaccounts | Multi-tenant isolation, centralized billing |
| **Telephony SDK** | nestjs-twilio | Clean NestJS integration |
| **Calendar Providers** | Google + Microsoft | Cover 90%+ of business calendar users |
| **Calendar Pattern** | Adapter + Factory | Unified interface, extensible |
| **OAuth** | Passport strategies | Battle-tested, NestJS ecosystem |
| **Token Storage** | Encrypted in PostgreSQL | Secure, org-scoped, GDPR compliant |
| **Timezone** | Luxon library | Production-ready, better than date-fns |
| **Rate Limiting** | Bottleneck library | Per-org throttling, backoff support |
| **Error Handling** | Retry decorator | DRY, exponential backoff, Retry-After |

---

## Dependencies to Install

```bash
# Telephony
npm install twilio nestjs-twilio bottleneck

# Calendar
npm install @nestjs/passport passport passport-google-oauth20 passport-microsoft
npm install @azure/msal-node @microsoft/microsoft-graph-client googleapis
npm install luxon

# Types
npm install -D @types/passport-google-oauth20 @types/luxon
```

---

## Next Steps (Phase 1)

1. **Data Model**: Define database schemas for:
   - `organization_calendar_credentials`
   - `organization_telephony_config`
   - `call_records`
   - `calendar_appointments`

2. **API Contracts**: Define OpenAPI specs for:
   - Telephony configuration endpoints
   - Calendar OAuth flow endpoints
   - Workflow node execution extensions

3. **Quickstart Guide**: Document:
   - How to set up Twilio subaccount
   - How to configure Google/Microsoft OAuth apps
   - How to test voice and calendar nodes
