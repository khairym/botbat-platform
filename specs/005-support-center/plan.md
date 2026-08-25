# Implementation Plan: Technical Support Help Center

**Branch**: `005-support-center` | **Date**: 2026-02-04 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/005-support-center/spec.md`

## Summary

Implement a full-stack technical support system enabling platform customers to submit and track support tickets through a Help Center module in botbat-console, with backend APIs in botbat-apis using a new `BotbatSupportTicket` data model (separate from existing conversational Tickets), and administrative management in botbat-ops. The system includes knowledge base articles, ticket follow/notification system, and support analytics.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode) across all projects  
**Primary Dependencies**:
- botbat-console: React 18.2.0, MobX 6.12.0, React Router 6.4.5, shadcn/ui + Radix, Axios, CASL 6.7.1
- botbat-apis: NestJS 10.3.9, Prisma 5.7.1, BullMQ 5.63.2, Nodemailer 7.0.9
- botbat-ops: Next.js 14.2.0, TanStack Query 5.28.0, React Hook Form 7.51.0, Zod 3.22.0

**Storage**: PostgreSQL via Prisma ORM (botbat-apis)  
**Testing**: Vitest 2.1.1 (console), Jest 29.7.0 (apis), ESLint + TypeCheck (ops)  
**Target Platform**: Web (browser-based SPA and SSR)  
**Project Type**: Multi-project monorepo (3 applications)  
**Performance Goals**: 
- Ticket submission confirmation within 5 seconds
- Knowledge base search results within 2 seconds
- Support 100+ concurrent Help Center users

**Constraints**: 
- File attachments: 10MB per file, 50MB total per ticket
- Role-based access: Only super-admin, admin, developer can submit/view tickets
- New BotbatSupportTicket model must be completely separate from existing Ticket model

**Scale/Scope**: 
- 15 ticket categories
- Full CRUD for tickets, messages, notes, articles
- Analytics dashboard with export capability

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| Separation of Concerns | PASS | New BotbatSupportTicket model separate from conversational Tickets |
| Testability | PASS | Each component independently testable |
| Observability | PASS | Ticket history logging, audit trails required |
| Security | PASS | Role-based access (super-admin, admin, developer only) |

## Project Structure

### Documentation (this feature)

```text
specs/005-support-center/
├── spec.md              # Feature specification (completed)
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (API contracts)
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
# Multi-project structure (3 applications)

botbat-console/                    # Customer-facing React SPA
├── src/
│   ├── components/
│   │   └── help-center/           # NEW: Help Center UI components
│   │       ├── TicketForm.tsx
│   │       ├── TicketList.tsx
│   │       ├── TicketDetail.tsx
│   │       ├── ArticleSearch.tsx
│   │       ├── ArticleView.tsx
│   │       └── CategoryBrowser.tsx
│   ├── pages/
│   │   └── help-center/           # NEW: Help Center pages
│   │       ├── index.tsx          # Landing page
│   │       ├── tickets/
│   │       │   ├── index.tsx      # My Tickets list
│   │       │   ├── new.tsx        # Submit ticket
│   │       │   └── [id].tsx       # Ticket detail
│   │       └── articles/
│   │           ├── index.tsx      # Browse articles
│   │           └── [id].tsx       # Article view
│   ├── services/
│   │   └── help-center.service.ts # NEW: API client for support
│   └── stores/
│       └── help-center.store.ts   # NEW: MobX store for Help Center
└── tests/

botbat-apis/                       # NestJS backend
├── prisma/
│   └── schema.prisma              # EXTEND: Add BotbatSupport* models
├── src/
│   └── modules/
│       └── support/               # NEW: Support module
│           ├── support.module.ts
│           ├── support.controller.ts
│           ├── support.service.ts
│           ├── dto/
│           │   ├── create-ticket.dto.ts
│           │   ├── update-ticket.dto.ts
│           │   ├── create-message.dto.ts
│           │   └── ...
│           ├── entities/
│           └── events/
│               └── ticket-events.ts
│       └── knowledge-base/        # NEW: Knowledge Base module
│           ├── knowledge-base.module.ts
│           ├── knowledge-base.controller.ts
│           ├── knowledge-base.service.ts
│           └── dto/
└── test/

botbat-ops/                        # Next.js admin dashboard
├── src/
│   ├── app/
│   │   └── support/               # EXTEND: Enhance existing support pages
│   │       ├── tickets/
│   │       │   ├── page.tsx       # Ticket queue (all orgs)
│   │       │   └── [id]/
│   │       │       └── page.tsx   # Ticket detail + response
│   │       ├── articles/
│   │       │   ├── page.tsx       # Article list
│   │       │   ├── new/page.tsx   # Create article
│   │       │   └── [id]/
│   │       │       └── page.tsx   # Edit article
│   │       ├── categories/
│   │       │   └── page.tsx       # Manage categories
│   │       └── analytics/
│   │           └── page.tsx       # Support analytics
│   ├── components/
│   │   └── support/               # NEW: Support-specific components
│   │       ├── TicketQueue.tsx
│   │       ├── TicketResponse.tsx
│   │       ├── ArticleEditor.tsx
│   │       └── SupportMetrics.tsx
│   └── lib/
│       └── api/
│           └── support.ts         # NEW: Support API client
└── tests/
```

**Structure Decision**: Multi-project architecture with clear separation:
- botbat-console: Customer-facing Help Center (submit tickets, view articles)
- botbat-apis: Backend support module with new Prisma models
- botbat-ops: Admin dashboard for ticket management and KB administration

## Complexity Tracking

> No constitution violations requiring justification. The three-project structure is pre-existing and appropriate for the feature scope.

| Aspect | Justification |
|--------|---------------|
| New Prisma models | Required per clarification - BotbatSupportTicket must be separate from conversational Ticket |
| Three-project changes | Existing architecture - console (customer), apis (backend), ops (admin) |
