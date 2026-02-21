# Feature Specification: Workflow Node Editor Completion

**Feature Branch**: `001-workflow-node-editors`
**Created**: 2026-01-22
**Status**: Draft
**Input**: User description: "implement all missing editors or the ones that not working all the editors that still not commited in the botrbat-console project is still not working properly . make sure we have all nodes working in frontend and backend."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Fix Critical Loop Editor Bug (Priority: P1)

Workflow designers need to configure loop nodes to iterate over arrays and collections in their workflows. Currently, the loop editor shows text message fields instead of loop iteration controls, causing workflow execution failures.

**Why this priority**: This is a critical bug affecting existing workflows. Users cannot create valid loop nodes, and any workflow using loops will fail at runtime due to field mismatch between UI and backend.

**Independent Test**: Create a workflow with a loop node that iterates over an array variable, configure iteration limit and break condition, execute the workflow, and verify it successfully loops through the array without errors.

**Acceptance Scenarios**:

1. **Given** a workflow designer is configuring a loop node, **When** they open the loop editor, **Then** they see fields for array variable, item variable, iteration limit, and break condition (not text message fields)
2. **Given** a loop node is configured with an array variable and iteration limit, **When** the workflow executes, **Then** the node successfully iterates over each item without field mismatch errors
3. **Given** a loop node has a break condition defined, **When** the condition is met during iteration, **Then** the loop exits early as expected

---

### User Story 2 - Complete Voice/Telephony Node Integration (Priority: P2)

Contact center operators need to build workflows that make outbound calls, play audio messages, record calls, and gather DTMF (keypad) input for IVR systems. Currently, voice nodes have UI editors but lack backend telephony provider integration.

**Why this priority**: Voice capabilities are essential for CPaaS platforms. Without functional voice nodes, users cannot build phone-based workflows, limiting the platform's market fit for call center and telephony use cases.

**Independent Test**: Create a workflow that makes an outbound call, plays a greeting message, gathers DTMF input, and records the call, then execute it and verify the call is placed, audio plays, keypad input is captured, and recording is saved.

**Acceptance Scenarios**:

1. **Given** a workflow contains a make-call node with a phone number, **When** the workflow executes, **Then** an actual phone call is initiated to the specified number
2. **Given** a call is in progress and reaches a play-audio node, **When** the node executes, **Then** the specified audio or text-to-speech message plays to the caller
3. **Given** a call reaches a gather-DTMF node requesting keypad input, **When** the caller presses keys, **Then** the DTMF digits are captured and stored in the specified variable
4. **Given** a call reaches a record-call node, **When** the node executes, **Then** call audio is recorded and the recording URL is stored for later retrieval

---

### User Story 3 - Complete Calendar Appointment Integration (Priority: P3)

Business users need to enable customers to book appointments, check availability, and sync with organizational calendars through workflow automation. Currently, appointment nodes generate placeholder IDs without actual calendar system integration.

**Why this priority**: Appointment booking is a common use case for customer service workflows. Without real calendar integration, workflows cannot manage actual scheduling, reducing practical utility.

**Independent Test**: Create a workflow that checks availability for a time slot, books an appointment if available, and verifies the appointment appears in the connected calendar system (Google Calendar or similar).

**Acceptance Scenarios**:

1. **Given** a workflow contains a check-availability node for a specific time range, **When** the workflow executes, **Then** the system queries the connected calendar and returns actual availability status
2. **Given** a time slot is available and a book-appointment node executes, **When** the appointment is created, **Then** it appears in the connected calendar with correct time, attendees, and details
3. **Given** an appointment is successfully booked, **When** the calendar event is created, **Then** attendees receive calendar invitations via email
4. **Given** a calendar provider is unavailable, **When** availability check or booking occurs, **Then** the workflow handles the error gracefully with appropriate retry or fallback

---

### Edge Cases

- What happens when a telephony provider API is unavailable during call initiation?
- How does the system handle calendar timezone mismatches between user and organization?
- What happens when a loop node attempts to iterate over an empty array?
- How does the system handle DTMF timeout (caller doesn't press any keys)?
- What happens when calendar availability check returns conflicting data from multiple sources?
- How does the loop editor handle nested loops or circular references?
- What happens when call recording storage limit is reached?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display correct configuration fields for loop nodes (array variable, item variable, iteration limit, break condition)
- **FR-002**: Loop nodes MUST execute successfully with proper iteration over array data without field mismatch errors
- **FR-003**: System MUST integrate with at least one telephony provider (Twilio, Vonage, or equivalent) for voice operations
- **FR-004**: Make-call nodes MUST initiate actual phone calls to specified numbers using the telephony provider API
- **FR-005**: Play-audio nodes MUST deliver audio content or text-to-speech messages during active calls
- **FR-006**: Gather-DTMF nodes MUST capture telephone keypad input and store digits in workflow variables
- **FR-007**: Record-call nodes MUST record call audio and provide recording URLs for retrieval
- **FR-008**: System MUST integrate with at least one calendar provider (Google Calendar, Outlook, or equivalent)
- **FR-009**: Check-availability nodes MUST query actual calendar systems and return real-time availability status
- **FR-010**: Book-appointment nodes MUST create calendar events that appear in the connected calendar system
- **FR-011**: System MUST send calendar invitations to appointment attendees via email
- **FR-012**: Users MUST be able to configure telephony provider credentials and calendar provider OAuth tokens
- **FR-013**: System MUST validate loop iteration limits to prevent infinite loops (reasonable maximum threshold)
- **FR-014**: System MUST handle telephony provider failures with appropriate error messages and retry logic
- **FR-015**: System MUST respect calendar timezone settings for appointment booking
- **FR-016**: System MUST provide visual feedback in the workflow editor when nodes are configured incorrectly
- **FR-017**: All node editors MUST pass validation before workflows can be saved or executed

### Constitution-Driven Requirements

- **Multi-Tenancy**: System MUST filter all calendar queries and call records by organization ID
- **API-First**: Voice and calendar features MUST expose REST endpoints with Swagger documentation
- **Security**: Voice and calendar integrations MUST use Keycloak JWT authentication guards
- **Observability**: System MUST log all call events, calendar operations, and node executions with structured logging (JSON)
- **Testing**: Voice call flows and calendar booking MUST have integration tests before deployment

### Key Entities

- **Loop Configuration**: Defines array source, iteration variable name, maximum iterations, and early exit condition
- **Telephony Provider Credentials**: Organization-scoped API keys and configuration for Twilio/Vonage integration
- **Calendar Provider Connection**: OAuth tokens and configuration for Google Calendar/Outlook per organization
- **Call Record**: Metadata for phone calls including duration, recording URL, DTMF input captured, and execution status
- **Calendar Appointment**: Event details including start/end time, attendees, timezone, and synchronization status with external calendar
- **Node Configuration**: Generic structure holding node-specific settings (loop params, call params, appointment params)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Workflow designers can configure and execute loop nodes without field mismatch errors (100% success rate)
- **SC-002**: Voice workflows successfully initiate phone calls with 95%+ connection rate when phone numbers are valid
- **SC-003**: Calendar appointment bookings appear in connected calendars within 5 seconds of workflow execution
- **SC-004**: DTMF input capture has 98%+ accuracy for valid keypad entries during calls
- **SC-005**: Call recordings are accessible via URL within 30 seconds of call completion
- **SC-006**: Calendar availability checks complete within 2 seconds for single-day queries
- **SC-007**: 90% of workflow designers can configure voice and calendar nodes without support assistance
- **SC-008**: System handles telephony provider API failures gracefully with automatic retry (3 attempts with exponential backoff)
- **SC-009**: Loop nodes support arrays up to 1,000 items without performance degradation
- **SC-010**: Calendar timezone conversion maintains 100% accuracy across all supported timezones

### Assumptions

- Organizations will configure their own telephony provider (Twilio/Vonage) API credentials
- Calendar integration will use OAuth 2.0 for Google Calendar and Microsoft Outlook
- Loop iteration limit will default to 100 iterations unless explicitly configured higher
- Call recordings will be stored in the existing file storage system (S3 or equivalent)
- Telephony providers charge per-minute for calls; cost management is organization's responsibility
- Calendar providers have API rate limits that may require request throttling
- DTMF timeout will default to 5 seconds of inactivity
- Text-to-speech for play-audio nodes will use telephony provider's built-in TTS engine
- Appointment duration defaults to 30 minutes unless specified
- Calendar event reminders will use calendar provider's default settings
