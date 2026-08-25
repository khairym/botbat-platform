# Implementation Plan: Workflow Node Editor Completion

**Branch**: `001-workflow-node-editors` | **Date**: 2026-01-22 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-workflow-node-editors/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Complete missing and broken workflow node editors in the Botbat CPaaS platform. Fix critical loop editor field mismatch bug (P1), implement voice/telephony integration with Twilio (P2), and add calendar appointment booking with Google Calendar/Outlook (P3). This addresses the 9% of workflow nodes (7 out of 60) that are currently incomplete or non-functional, enabling full workflow automation capabilities for contact centers and business process automation.

## Technical Context

**Language/Version**: TypeScript 4.9+, Node.js 18+, React 18+
**Primary Dependencies**:
- Backend: NestJS 10.x, Prisma ORM, Twilio SDK, Google Calendar API, Microsoft Graph API
- Frontend: React 18, React Flow (workflow editor), Ant Design, TanStack Query
**Storage**: PostgreSQL (Prisma ORM), S3-compatible storage for call recordings
**Testing**: Jest (unit/integration), Playwright (E2E for workflow execution), Supertest (API testing)
**Target Platform**: Linux server (Docker), Web browsers (Chrome, Firefox, Safari)
**Project Type**: Web application (backend: botbat-apis, frontend: botbat-console)
**Performance Goals**:
- Workflow node execution: <100ms per node
- Call initiation: <2 seconds to ring
- Calendar API queries: <2 seconds response time
- Loop iteration: Handle 1,000 items without degradation
**Constraints**:
- API response times: <200ms p95 (constitution requirement)
- Telephony provider API rate limits (Twilio: 100 req/sec)
- Calendar provider rate limits (Google: 1,000 queries per 100 seconds)
- Memory: Node executors must be stateless (no memory leaks during loops)
**Scale/Scope**:
- 60 total workflow node types (7 need completion)
- Support 100+ concurrent workflow executions per organization
- Handle voice calls up to 4 hours duration
- Support calendar bookings across 24 time zones

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Verify compliance with [Botbat CPaaS Platform Constitution](../.specify/memory/constitution.md):

- [x] **Multi-Tenancy First**: YES - All telephony provider credentials and calendar connections scoped by organization_id. Call records and appointments filtered by org_id.
- [x] **API-First Design**: YES - New endpoints for telephony configuration, calendar OAuth, call management. Swagger docs required for all endpoints.
- [x] **Test Coverage for Critical Paths**: YES - Workflow execution is a critical path requiring E2E tests (per constitution). Voice call flows and calendar booking require integration tests.
- [x] **Observability & Audit Trails**: YES - All call events (initiated, completed, failed), calendar operations (booked, cancelled), and node executions logged with structured JSON including org_id, user_id, workflow_id.
- [x] **Modular Architecture**: YES - Telephony service within workflow-execution module, calendar service as new module. Loop editor fix in existing botbat-console structure.
- [x] **Security & Compliance**: YES - Keycloak JWT guards on all new endpoints. OAuth 2.0 for calendar providers. Telephony API keys stored in environment variables (not DB). Input validation on phone numbers, calendar data.
- [x] **Performance Standards**: YES - Voice call initiation async via job queue. Calendar queries cached (2-second SLA). Loop iteration optimized for 1,000 items. Indexes on organization_id for call_records and appointments tables.

**Constitution Compliance**: PASS ✅ - All principles satisfied. No violations requiring justification.

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
botbat-apis/ (Backend)
├── src/modules/
│   ├── omni-workflow-runtime/
│   │   ├── runtime/
│   │   │   ├── executors/
│   │   │   │   ├── loop.executor.ts (FIX: ensure proper field handling)
│   │   │   │   ├── make-call.executor.ts (UPDATE: add Twilio integration)
│   │   │   │   ├── play-audio.executor.ts (UPDATE: implement TTS/audio playback)
│   │   │   │   ├── record-call.executor.ts (UPDATE: add recording logic)
│   │   │   │   ├── gather-dtmf.executor.ts (UPDATE: implement DTMF capture)
│   │   │   │   ├── check-availability.executor.ts (UPDATE: real calendar queries)
│   │   │   │   └── book-appointment.executor.ts (UPDATE: create actual events)
│   │   │   ├── node-executor-registry.service.ts
│   │   │   └── workflow-engine.service.ts
│   │   ├── services/
│   │   │   ├── telephony.service.ts (NEW: Twilio integration)
│   │   │   └── telephony-config.service.ts (NEW: manage org credentials)
│   │   └── dto/
│   │       └── telephony-config.dto.ts (NEW)
│   ├── calendar/ (NEW MODULE)
│   │   ├── calendar.module.ts
│   │   ├── calendar.service.ts (Google Calendar + Outlook integration)
│   │   ├── calendar.controller.ts (OAuth flow, config endpoints)
│   │   ├── entities/
│   │   │   ├── calendar-connection.entity.ts
│   │   │   └── appointment.entity.ts
│   │   └── dto/
│   │       ├── calendar-oauth.dto.ts
│   │       └── book-appointment.dto.ts
│   └── organization/
│       └── entities/
│           └── organization.entity.ts (add telephony_config JSON field)
├── prisma/
│   └── migrations/ (NEW: calendar_connections, appointments, call_records tables)
└── test/
    └── e2e/
        ├── workflow-loop.e2e-spec.ts (NEW)
        ├── workflow-voice.e2e-spec.ts (NEW)
        └── workflow-calendar.e2e-spec.ts (NEW)

botbat-console/ (Frontend)
├── src/components/studio/Editors/
│   ├── loop-editor.tsx (FIX: replace text fields with loop config fields)
│   ├── make-call-editor.tsx (UPDATE: add provider selection UI)
│   ├── play-audio-editor.tsx (UPDATE: add TTS preview)
│   ├── record-call-editor.tsx (UPDATE: add recording format options)
│   ├── gather-dtmf-editor.tsx (UPDATE: add timeout configuration)
│   ├── check-availability-editor.tsx (UPDATE: add calendar picker)
│   └── book-appointment-editor.tsx (UPDATE: add attendee management)
├── src/pages/settings/
│   ├── TelephonySettings.tsx (NEW: Twilio API key config)
│   └── CalendarSettings.tsx (NEW: OAuth connection flow)
└── src/services/
    ├── telephony.service.ts (NEW: API calls for telephony config)
    └── calendar.service.ts (NEW: OAuth flow + API calls)
```

**Structure Decision**: Web application structure with separate backend (botbat-apis) and frontend (botbat-console). Backend follows NestJS modular architecture per constitution. New calendar module created for appointment logic. Telephony service integrated into existing workflow-runtime module. Frontend editors updated in-place within existing studio/Editors directory.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
