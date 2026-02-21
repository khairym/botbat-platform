---
description: "Task list for Workflow Node Editor Completion"
---

# Tasks: Workflow Node Editor Completion

**Input**: Design documents from `/specs/001-workflow-node-editors/`
**Prerequisites**: plan.md, spec.md, research.md

**Feature**: Complete missing/broken workflow node editors for loop iteration, voice/telephony, and calendar appointment booking.

**Tests**: Tests are NOT explicitly requested in the specification. Tasks focus on implementation only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Backend**: `botbat-apis/src/`
- **Frontend**: `botbat-console/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install dependencies and configure project structure

- [ ] T001 Install telephony dependencies (twilio, nestjs-twilio, bottleneck) in botbat-apis/package.json
- [ ] T002 [P] Install calendar dependencies (@nestjs/passport, passport-google-oauth20, passport-microsoft, googleapis, @microsoft/microsoft-graph-client, luxon) in botbat-apis/package.json
- [ ] T003 [P] Install calendar type definitions (@types/passport-google-oauth20, @types/luxon) in botbat-apis/package.json
- [ ] T004 Run npm install to install all new dependencies in botbat-apis/

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database schema, base services, and shared infrastructure that ALL user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 Add telephony_config JSON column to Organization entity in botbat-apis/src/modules/organization/entities/organization.entity.ts
- [ ] T006 Create call_records table migration in botbat-apis/prisma/migrations/ with fields: id, organizationId, workflowExecutionId, callSid, from, to, duration, recordingUrl, dtmfInput, status, createdAt
- [ ] T007 Create calendar_connections table migration in botbat-apis/prisma/migrations/ with fields: id, organizationId, userId, provider (enum), encryptedAccessToken, encryptedRefreshToken, expiresAt, scopes (jsonb)
- [ ] T008 Create appointments table migration in botbat-apis/prisma/migrations/ with fields: id, organizationId, workflowExecutionId, eventId, provider, startTime, endTime, attendees (jsonb), timezone, status, syncStatus, createdAt
- [ ] T009 Run Prisma migration to apply all new database schemas
- [ ] T010 Update ILoopNodeData type definition in botbat-apis/src/modules/workflow-execution/types/node-data.d.ts with fields: arrayVariable (string), itemVariable (string), indexVariable (string), iterationLimit (number), breakCondition (string)
- [ ] T011 [P] Create TokenEncryptionService in botbat-apis/src/modules/shared/services/token-encryption.service.ts for AES-256-GCM encryption with organization-specific keys
- [ ] T012 [P] Create call_records Prisma entity in botbat-apis/prisma/schema.prisma
- [ ] T013 [P] Create calendar_connections Prisma entity in botbat-apis/prisma/schema.prisma
- [ ] T014 [P] Create appointments Prisma entity in botbat-apis/prisma/schema.prisma

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Fix Critical Loop Editor Bug (Priority: P1) 🎯 MVP

**Goal**: Workflow designers can configure loop nodes with proper array iteration controls instead of text message fields

**Independent Test**: Create a workflow with a loop node that iterates over an array variable, configure iteration limit and break condition, execute the workflow, and verify it successfully loops through the array without field mismatch errors

### Implementation for User Story 1

- [ ] T015 [US1] Remove incorrect text message fields (content, waitForReply) from loop-editor.tsx in botbat-console/src/components/studio/Editors/loop-editor.tsx
- [ ] T016 [US1] Add arrayVariable field (string input with variable picker) to loop-editor.tsx in botbat-console/src/components/studio/Editors/loop-editor.tsx
- [ ] T017 [US1] Add itemVariable field (string input with default 'item') to loop-editor.tsx in botbat-console/src/components/studio/Editors/loop-editor.tsx
- [ ] T018 [US1] Add indexVariable field (string input with default 'index') to loop-editor.tsx in botbat-console/src/components/studio/Editors/loop-editor.tsx
- [ ] T019 [US1] Add iterationLimit field (number input with default 100, range 1-1000) to loop-editor.tsx in botbat-console/src/components/studio/Editors/loop-editor.tsx
- [ ] T020 [US1] Add breakCondition field (optional text input for JavaScript expression) to loop-editor.tsx in botbat-console/src/components/studio/Editors/loop-editor.tsx
- [ ] T021 [US1] Implement validateForm() function for loop editor to validate arrayVariable exists and iterationLimit is within range in botbat-console/src/components/studio/Editors/loop-editor.tsx
- [ ] T022 [US1] Update loop.executor.ts to read new ILoopNodeData fields (arrayVariable, itemVariable, indexVariable, iterationLimit, breakCondition) in botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/loop.executor.ts
- [ ] T023 [US1] Implement loop iteration logic with array variable resolution and iteration limit enforcement in botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/loop.executor.ts
- [ ] T024 [US1] Implement breakCondition evaluation with JavaScript expression parsing in botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/loop.executor.ts
- [ ] T025 [US1] Add logging for loop execution (iterations, break conditions, limits hit) in botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/loop.executor.ts

**Checkpoint**: At this point, User Story 1 should be fully functional - loop nodes display correct fields and execute properly

---

## Phase 4: User Story 2 - Complete Voice/Telephony Node Integration (Priority: P2)

**Goal**: Contact center operators can build workflows that make outbound calls, play audio messages, record calls, and gather DTMF input for IVR systems

**Independent Test**: Create a workflow that makes an outbound call, plays a greeting message, gathers DTMF input, and records the call, then execute it and verify the call is placed, audio plays, keypad input is captured, and recording is saved

### Implementation for User Story 2

- [ ] T026 [P] [US2] Create TelephonyConfigDto in botbat-apis/src/modules/omni-workflow-runtime/dto/telephony-config.dto.ts with fields: provider, subaccountSid, phoneNumber, monthlyLimit
- [ ] T027 [P] [US2] Create CallRecordDto in botbat-apis/src/modules/omni-workflow-runtime/dto/call-record.dto.ts
- [ ] T028 [US2] Create TelephonyService in botbat-apis/src/modules/omni-workflow-runtime/services/telephony.service.ts with singleton client cache pattern for Twilio
- [ ] T029 [US2] Implement Twilio client factory with organization-specific subaccount credentials in TelephonyService in botbat-apis/src/modules/omni-workflow-runtime/services/telephony.service.ts
- [ ] T030 [US2] Implement makeCall() method using twilio.calls.create() with TwiML URL callback in TelephonyService in botbat-apis/src/modules/omni-workflow-runtime/services/telephony.service.ts
- [ ] T031 [US2] Implement generateTwiML() for TTS using <Say> element and audio playback using <Play> element in TelephonyService in botbat-apis/src/modules/omni-workflow-runtime/services/telephony.service.ts
- [ ] T032 [US2] Implement generateGatherTwiML() for DTMF input using <Gather> element with 5-second timeout in TelephonyService in botbat-apis/src/modules/omni-workflow-runtime/services/telephony.service.ts
- [ ] T033 [US2] Implement call recording logic with recording parameters in initial call creation in TelephonyService in botbat-apis/src/modules/omni-workflow-runtime/services/telephony.service.ts
- [ ] T034 [US2] Add rate limiting using Bottleneck library (10 requests/second per org) in TelephonyService in botbat-apis/src/modules/omni-workflow-runtime/services/telephony.service.ts
- [ ] T035 [US2] Add error handling with retry logic for retryable errors (429, 503, ETIMEDOUT) with exponential backoff in TelephonyService in botbat-apis/src/modules/omni-workflow-runtime/services/telephony.service.ts
- [ ] T036 [US2] Create TelephonyConfigService in botbat-apis/src/modules/omni-workflow-runtime/services/telephony-config.service.ts to manage organization telephony credentials (read from DB, decrypt tokens)
- [ ] T037 [US2] Update make-call.executor.ts to integrate with TelephonyService.makeCall() in botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/make-call.executor.ts
- [ ] T038 [US2] Update play-audio.executor.ts to integrate with TelephonyService.generateTwiML() for TTS/audio playback in botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/play-audio.executor.ts
- [ ] T039 [US2] Update record-call.executor.ts to enable recording in call parameters via TelephonyService in botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/record-call.executor.ts
- [ ] T040 [US2] Update gather-dtmf.executor.ts to integrate with TelephonyService.generateGatherTwiML() in botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/gather-dtmf.executor.ts
- [ ] T041 [US2] Add logging for all telephony operations (call initiated, audio played, DTMF captured, recording saved) with structured JSON including organizationId in all executors
- [ ] T042 [P] [US2] Update make-call-editor.tsx to add Twilio provider selection UI in botbat-console/src/components/studio/Editors/make-call-editor.tsx
- [ ] T043 [P] [US2] Update play-audio-editor.tsx to add TTS preview and voice selection in botbat-console/src/components/studio/Editors/play-audio-editor.tsx
- [ ] T044 [P] [US2] Update record-call-editor.tsx to add recording format options (MP3, WAV) in botbat-console/src/components/studio/Editors/record-call-editor.tsx
- [ ] T045 [P] [US2] Update gather-dtmf-editor.tsx to add timeout configuration and finish key options in botbat-console/src/components/studio/Editors/gather-dtmf-editor.tsx
- [ ] T046 [P] [US2] Create TelephonySettings.tsx page for Twilio API key configuration in botbat-console/src/pages/settings/TelephonySettings.tsx
- [ ] T047 [P] [US2] Create telephony.service.ts for API calls to telephony config endpoints in botbat-console/src/services/telephony.service.ts
- [ ] T048 [US2] Create TelephonyController with endpoints for saving/retrieving organization telephony config in botbat-apis/src/modules/omni-workflow-runtime/telephony.controller.ts
- [ ] T049 [US2] Add Keycloak JWT authentication guards to all telephony config endpoints in TelephonyController in botbat-apis/src/modules/omni-workflow-runtime/telephony.controller.ts
- [ ] T050 [US2] Add Swagger/OpenAPI documentation for all telephony endpoints in botbat-apis/src/modules/omni-workflow-runtime/telephony.controller.ts

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently - loops work + voice calls work

---

## Phase 5: User Story 3 - Complete Calendar Appointment Integration (Priority: P3)

**Goal**: Business users can enable customers to book appointments, check availability, and sync with organizational calendars through workflow automation

**Independent Test**: Create a workflow that checks availability for a time slot, books an appointment if available, and verifies the appointment appears in the connected calendar system (Google Calendar or Outlook)

### Implementation for User Story 3

- [ ] T051 [P] [US3] Create calendar module structure in botbat-apis/src/modules/calendar/calendar.module.ts
- [ ] T052 [P] [US3] Create ICalendarProvider interface with methods: getFreeBusy, createEvent, updateEvent, deleteEvent, listEvents, findAvailableTimes in botbat-apis/src/modules/calendar/interfaces/calendar-provider.interface.ts
- [ ] T053 [P] [US3] Create CalendarOAuthDto in botbat-apis/src/modules/calendar/dto/calendar-oauth.dto.ts
- [ ] T054 [P] [US3] Create BookAppointmentDto in botbat-apis/src/modules/calendar/dto/book-appointment.dto.ts
- [ ] T055 [US3] Create GoogleCalendarProvider implementing ICalendarProvider with googleapis library in botbat-apis/src/modules/calendar/providers/google-calendar.provider.ts
- [ ] T056 [US3] Implement getFreeBusy() using calendar.freebusy.query endpoint in GoogleCalendarProvider in botbat-apis/src/modules/calendar/providers/google-calendar.provider.ts
- [ ] T057 [US3] Implement createEvent() using calendar.events.insert with sendUpdates='all' in GoogleCalendarProvider in botbat-apis/src/modules/calendar/providers/google-calendar.provider.ts
- [ ] T058 [US3] Create MicrosoftCalendarProvider implementing ICalendarProvider with @microsoft/microsoft-graph-client library in botbat-apis/src/modules/calendar/providers/microsoft-calendar.provider.ts
- [ ] T059 [US3] Implement getFreeBusy() using /me/calendar/getSchedule endpoint in MicrosoftCalendarProvider in botbat-apis/src/modules/calendar/providers/microsoft-calendar.provider.ts
- [ ] T060 [US3] Implement createEvent() using /me/events POST with automatic invitation sending in MicrosoftCalendarProvider in botbat-apis/src/modules/calendar/providers/microsoft-calendar.provider.ts
- [ ] T061 [US3] Create CalendarProviderFactory with create() method returning ICalendarProvider based on provider type (google/microsoft) in botbat-apis/src/modules/calendar/calendar-provider.factory.ts
- [ ] T062 [US3] Create CalendarService in botbat-apis/src/modules/calendar/calendar.service.ts with automatic token refresh logic (5-minute buffer before expiry)
- [ ] T063 [US3] Implement checkAvailability() method delegating to appropriate provider's getFreeBusy() in CalendarService in botbat-apis/src/modules/calendar/calendar.service.ts
- [ ] T064 [US3] Implement bookAppointment() method delegating to appropriate provider's createEvent() in CalendarService in botbat-apis/src/modules/calendar/calendar.service.ts
- [ ] T065 [US3] Add rate limiting per provider (Google: 1000 queries/100 seconds, Microsoft: 4 requests/second) using Bottleneck in CalendarService in botbat-apis/src/modules/calendar/calendar.service.ts
- [ ] T066 [US3] Add timezone handling using Luxon library (store UTC internally, convert for display) in CalendarService in botbat-apis/src/modules/calendar/calendar.service.ts
- [ ] T067 [US3] Add error handling with retry logic for 401 (token refresh), 429 (rate limit with Retry-After header) in CalendarService in botbat-apis/src/modules/calendar/calendar.service.ts
- [ ] T068 [US3] Create CalendarController with OAuth callback endpoints for Google and Microsoft in botbat-apis/src/modules/calendar/calendar.controller.ts
- [ ] T069 [US3] Implement Passport Google OAuth2 strategy with offline access and calendar scopes in botbat-apis/src/modules/calendar/strategies/google-oauth.strategy.ts
- [ ] T070 [US3] Implement Passport Microsoft OAuth2 strategy with offline_access and calendar scopes in botbat-apis/src/modules/calendar/strategies/microsoft-oauth.strategy.ts
- [ ] T071 [US3] Add endpoints for initiating OAuth flow, handling callbacks, and storing encrypted tokens in CalendarController in botbat-apis/src/modules/calendar/calendar.controller.ts
- [ ] T072 [US3] Add Keycloak JWT authentication guards to all calendar config endpoints in CalendarController in botbat-apis/src/modules/calendar/calendar.controller.ts
- [ ] T073 [US3] Add Swagger/OpenAPI documentation for all calendar endpoints in CalendarController in botbat-apis/src/modules/calendar/calendar.controller.ts
- [ ] T074 [US3] Update check-availability.executor.ts to integrate with CalendarService.checkAvailability() in botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/check-availability.executor.ts
- [ ] T075 [US3] Update book-appointment.executor.ts to integrate with CalendarService.bookAppointment() in botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/book-appointment.executor.ts
- [ ] T076 [US3] Add logging for all calendar operations (availability checked, appointment booked, OAuth success/failure) with structured JSON including organizationId in all executors
- [ ] T077 [P] [US3] Update check-availability-editor.tsx to add calendar picker and time range selector in botbat-console/src/components/studio/Editors/check-availability-editor.tsx
- [ ] T078 [P] [US3] Update book-appointment-editor.tsx to add attendee management (add/remove attendees with email validation) in botbat-console/src/components/studio/Editors/book-appointment-editor.tsx
- [ ] T079 [P] [US3] Create CalendarSettings.tsx page for OAuth connection flow (Google and Microsoft buttons) in botbat-console/src/pages/settings/CalendarSettings.tsx
- [ ] T080 [P] [US3] Create calendar.service.ts for API calls to OAuth flow and config endpoints in botbat-console/src/services/calendar.service.ts

**Checkpoint**: All user stories should now be independently functional - loops work + voice calls work + calendar appointments work

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories or the entire feature

- [ ] T081 [P] Create E2E test for loop workflow execution in botbat-apis/test/e2e/workflow-loop.e2e-spec.ts verifying array iteration, iteration limit, and break condition
- [ ] T082 [P] Create E2E test for voice workflow execution in botbat-apis/test/e2e/workflow-voice.e2e-spec.ts verifying call initiation, TTS playback, DTMF capture, recording
- [ ] T083 [P] Create E2E test for calendar workflow execution in botbat-apis/test/e2e/workflow-calendar.e2e-spec.ts verifying availability check and appointment booking
- [ ] T084 [P] Update README.md with new feature capabilities (loop nodes, voice calls, calendar appointments)
- [ ] T085 [P] Add error handling for edge cases: empty array loops, telephony provider unavailable, calendar timezone mismatches
- [ ] T086 [P] Add validation for phone number formats in make-call editor and executor
- [ ] T087 [P] Add validation for calendar timezone strings using Luxon's IANAZone.isValidZone()
- [ ] T088 [P] Performance optimization: cache Twilio clients and calendar provider instances per organization
- [ ] T089 [P] Security audit: verify all new endpoints have Keycloak guards and organization-scoped queries
- [ ] T090 Add comprehensive logging for debugging: all node executions log input/output variables

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup (Phase 1) completion - BLOCKS all user stories
- **User Stories (Phase 3-5)**: All depend on Foundational (Phase 2) completion
  - User Story 1 (Loop Editor - P1): Can start after Phase 2 - No dependencies on other stories
  - User Story 2 (Voice/Telephony - P2): Can start after Phase 2 - No dependencies on other stories
  - User Story 3 (Calendar - P3): Can start after Phase 2 - No dependencies on other stories
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Independence

- **User Story 1 (Loop Editor)**: Completely independent - only touches loop-editor.tsx and loop.executor.ts
- **User Story 2 (Voice/Telephony)**: Completely independent - new TelephonyService, voice node executors, telephony settings
- **User Story 3 (Calendar)**: Completely independent - new calendar module, calendar node executors, calendar settings

**Key Insight**: All three user stories can be worked on in parallel by different developers after Phase 2 completes!

### Within Each User Story

**User Story 1 (Loop Editor)**:
- Frontend editor changes (T015-T021) can be done in parallel with backend executor changes (T022-T025)
- All tasks within US1 are independent of each other (different concerns in same file)

**User Story 2 (Voice/Telephony)**:
- DTOs (T026-T027) before services
- TelephonyService (T028-T035) before TelephonyConfigService (T036)
- Services (T028-T036) before executors (T037-T041)
- Backend (T026-T041) can be done in parallel with frontend editors (T042-T047)
- TelephonyController (T048-T050) can be done after services are complete

**User Story 3 (Calendar)**:
- Interface + DTOs (T052-T054) before providers
- Providers (T055-T060) before factory (T061)
- Factory (T061) before CalendarService (T062-T067)
- CalendarService before CalendarController (T068-T073)
- CalendarService before executors (T074-T076)
- Backend (T051-T076) can be done in parallel with frontend editors (T077-T080)

### Parallel Opportunities

#### Within Setup (Phase 1)
All tasks can run in parallel (different package.json sections or independent files)

#### Within Foundational (Phase 2)
- T005 (Organization entity) independent of migrations (T006-T008)
- Migrations (T006-T008) can be created in parallel
- Prisma entities (T012-T014) can be created in parallel after migration
- T010 (type definition) and T011 (encryption service) are independent

#### Across User Stories (after Phase 2 completes)
- **Scenario 1 - Single Developer**: Work sequentially by priority (US1 → US2 → US3)
- **Scenario 2 - Three Developers**: 
  - Developer A: All US1 tasks (T015-T025) - 1 day
  - Developer B: All US2 tasks (T026-T050) - 3-4 days
  - Developer C: All US3 tasks (T051-T080) - 3-4 days

#### Within User Story 1 (Loop Editor)
```bash
# Frontend and backend can proceed in parallel:
Parallel Group 1 (Frontend): T015-T021 (loop editor UI fields and validation)
Parallel Group 2 (Backend): T022-T025 (loop executor logic and logging)
```

#### Within User Story 2 (Voice/Telephony)
```bash
# After DTOs and services are ready, these can run in parallel:
Parallel Group 1 (Executors): T037, T038, T039, T040, T041
Parallel Group 2 (Frontend): T042, T043, T044, T045, T046, T047
```

#### Within User Story 3 (Calendar)
```bash
# After CalendarService is ready, these can run in parallel:
Parallel Group 1 (Auth + Executors): T068-T076
Parallel Group 2 (Frontend): T077-T080
```

#### Within Polish (Phase 6)
All tasks marked [P] (T081-T089) can run in parallel

---

## Implementation Strategy

### MVP First (User Story 1 Only - Critical Bug Fix)

1. Complete Phase 1: Setup (T001-T004) - 30 minutes
2. Complete Phase 2: Foundational (T005-T014) - 2 hours
3. Complete Phase 3: User Story 1 (T015-T025) - 4 hours
4. **STOP and VALIDATE**: Test loop nodes independently with real workflow execution
5. Deploy/demo if ready - critical bug fixed!

**Total MVP Time**: ~1 day (6-7 hours)

### Incremental Delivery (Add Voice & Calendar)

1. Complete Setup + Foundational (Phases 1-2) → Foundation ready
2. **Add User Story 1 (Loop Editor)** → Test independently → Deploy/Demo (MVP - critical bug fixed!)
3. **Add User Story 2 (Voice/Telephony)** → Test independently → Deploy/Demo (voice calling enabled!)
4. **Add User Story 3 (Calendar)** → Test independently → Deploy/Demo (full feature complete!)
5. **Add Phase 6 (Polish)** → E2E tests, documentation, optimization
6. Each story adds value without breaking previous stories

**Total Full Feature Time**: ~2 weeks (with incremental validation)

### Parallel Team Strategy (Optimal)

With three developers available:

1. **All Devs Together**: Complete Setup (Phase 1) + Foundational (Phase 2) - 1 day
2. **Once Foundational is done, split work**:
   - **Developer A**: User Story 1 (Loop Editor) - 1 day
   - **Developer B**: User Story 2 (Voice/Telephony) - 3-4 days
   - **Developer C**: User Story 3 (Calendar) - 3-4 days
3. **All Devs Together**: Phase 6 (Polish) - E2E tests, docs, validation - 1 day
4. Stories complete and integrate independently without conflicts

**Total Parallel Time**: ~1 week (5-6 days)

---

## Validation Checklist

Before marking the feature complete, verify:

- [ ] Loop node editor displays array variable, item variable, iteration limit, break condition fields (not text message fields)
- [ ] Loop nodes execute successfully with arrays up to 1,000 items without errors
- [ ] Voice workflows can make actual phone calls using Twilio
- [ ] TTS messages play during calls and DTMF input is captured correctly
- [ ] Call recordings are saved and accessible via URL
- [ ] Calendar appointments appear in Google Calendar and Outlook after booking
- [ ] Calendar availability checks return real-time status from connected calendars
- [ ] OAuth flow works for both Google and Microsoft calendar connections
- [ ] All new endpoints have Keycloak JWT authentication guards
- [ ] All database queries are scoped by organization_id (multi-tenancy)
- [ ] Structured logging includes organizationId, workflowId, executionId for all operations
- [ ] E2E tests pass for loop execution, voice call flows, and calendar booking
- [ ] Swagger documentation is complete for all new telephony and calendar endpoints
- [ ] Rate limiting is enforced for Twilio (10 req/sec) and calendar providers (per limits)
- [ ] Error handling includes retry logic for transient failures (429, 503)

---

## Notes

- **[P] tasks**: Can run in parallel (different files or independent concerns)
- **[Story] labels**: Map tasks to specific user stories for traceability
- **User story independence**: Each story (US1, US2, US3) can be completed and tested independently
- **Tests not included**: Spec did not explicitly request test creation; tasks focus on implementation
- **MVP recommendation**: Start with User Story 1 (loop editor bug fix) - critical issue affecting existing workflows
- **Parallel work**: After Phase 2, all three user stories can be developed simultaneously by different team members
- **File conflicts**: Minimal - each story touches different files/modules
- **Commit strategy**: Commit after each phase or logical task group
- **Validation checkpoints**: Test each user story independently before moving to next priority
