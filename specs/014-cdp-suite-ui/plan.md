# Implementation Plan: CDP Suite UI

**Branch**: `014-cdp-suite-ui` | **Date**: 2026-02-08 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/014-cdp-suite-ui/spec.md`

## Summary

Build a complete, professional CDP Suite in **botbat-console** (frontend) and **botbat-apis** (backend) for managing all Apache Unomi CDP entities. The backend already has CRUD for most entity types but is **missing Labels and Consent endpoints** — these require new NestJS controllers and services. The frontend has working pages for profiles, segments, and events, but all other entities lack UI. This feature delivers: (1) new backend endpoints for labels and consent, (2) new/upgraded frontend pages for all entity types, (3) a CDP overview dashboard — all using existing shadcn/ui components and botbat-console patterns.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode) with React 18.2.0 (frontend), NestJS 10.3 (backend)
**Primary Dependencies (Frontend)**: React Router v6, MobX 6.x, Axios 1.6, react-i18next, shadcn/ui (Radix UI + CVA + Tailwind CSS 3.4), Lucide React icons, react-querybuilder, Keycloak.js 24, CASL
**Primary Dependencies (Backend)**: NestJS 10.3, Prisma 5.22, class-validator, class-transformer, @nestjs/axios, cache-manager
**Storage**: Apache Unomi (CDP data engine via REST API) + PostgreSQL via Prisma (botbat-apis)
**Testing**: Vitest + React Testing Library (frontend), Jest + Supertest (backend integration)
**Target Platform**: Desktop web browser (botbat-console) + Node.js server (botbat-apis)
**Project Type**: Full-stack — frontend UI + backend API for labels and consent
**Performance Goals**: Dashboard loads in <3s, profile search returns in <5s, segment preview in <2s
**Constraints**: Organization-scoped data isolation via `x-organization-id` header; Unomi segment filtering is client-side; CASL permission checks on CDP routes
**Scale/Scope**: ~12 new/upgraded route pages, ~35 new components, ~25 new service methods, 2 new backend controllers

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution is not yet configured (template placeholders only). No specific gates to enforce. Proceeding with standard best practices:

- **Simplicity**: Follow existing botbat-console patterns (shadcn/ui components, CDPService class, two-layer page pattern) and botbat-apis patterns (NestJS controllers + services with Unomi proxy)
- **Consistency**: Match existing CDP module structure in both frontend and backend
- **Scope**: Frontend + targeted backend additions (labels controller, consent controller)

## Project Structure

### Documentation (this feature)

```text
specs/014-cdp-suite-ui/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── cdp-frontend-api-contracts.md
└── tasks.md             # Phase 2 output (NOT created by /speckit.plan)
```

### Source Code — Backend (botbat-apis)

```text
botbat-apis/src/modules/cdp/
├── cdp-labels/                          # 🆕 NEW MODULE
│   ├── labels.controller.ts             # Label CRUD endpoints
│   ├── labels.service.ts                # Unomi-backed label operations
│   └── labels.dto.ts                    # Label DTOs with validation
├── cdp-consent/                         # 🆕 NEW MODULE
│   ├── consent.controller.ts            # Consent CRUD endpoints
│   ├── consent.service.ts               # Consent management logic
│   └── consent.dto.ts                   # Consent DTOs with validation
├── cdp-profiles/                        # ✅ Existing — no changes
├── cdp-segments/                        # ✅ Existing — no changes
├── cdp-events/                          # ✅ Existing — no changes
├── cdp-rules/                           # ✅ Existing — no changes
├── cdp-goals/                           # ✅ Existing — no changes
├── cdp-campaigns/                       # ✅ Existing — no changes
├── cdp-lists/                           # ✅ Existing — no changes
├── cdp-definitions/                     # ✅ Existing — no changes
├── cdp-profile-properties/              # ✅ Existing — no changes
├── cdp-profile-session/                 # ✅ Existing — no changes
├── cdp-profile-personas/                # ✅ Existing — no changes
├── cdp-scopes/                          # ✅ Existing — no changes
├── common/                              # ✅ Existing guards, interceptors, pipes — reuse
└── cdp.module.ts                        # ✅ Register new controllers/services
```

### Source Code — Frontend (botbat-console)

```text
botbat-console/src/
├── router/
│   └── routes.ts                        # Add new CDP routes
├── pages/
│   ├── customers/                       # Route wrapper pages (PageHeader + ProtectedRoute)
│   │   ├── people/index.tsx             # ✅ Existing — keep
│   │   ├── segments/index.tsx           # ✅ Existing — keep
│   │   ├── events/index.tsx             # ✅ Existing — already implemented with Unomi
│   │   ├── labels/index.tsx             # 🔄 Replace stub with real implementation
│   │   ├── consent/index.tsx            # 🔄 Replace stub with real implementation
│   │   ├── rules/index.tsx              # 🆕 New page
│   │   ├── definitions/index.tsx        # 🆕 New page
│   │   ├── goals/index.tsx              # 🆕 New page
│   │   ├── properties/index.tsx         # 🆕 New page (wire attributes mock to real API)
│   │   ├── personas/index.tsx           # 🆕 New page
│   │   ├── lists/index.tsx              # 🆕 New page
│   │   └── dashboard/index.tsx          # 🆕 CDP Overview Dashboard
│   └── cdp/
│       ├── people/index.tsx             # ✅ Existing PeopleManagement — migrate to shadcn Table
│       ├── segments/index.tsx           # ✅ Existing SegmentsManagement — enhance
│       ├── profile/[id].tsx             # ✅ Existing ProfileDetails — add sessions/labels tabs
│       ├── events/index.tsx             # ✅ Existing EventExplorer — already working
│       ├── attributes/index.tsx         # 🔄 Existing mock UI — wire to real API
│       ├── labels/index.tsx             # 🔄 Replace "coming soon" with real implementation
│       ├── opt-in-out/index.tsx         # 🔄 Replace "coming soon" with real implementation
│       ├── rules/index.tsx              # 🆕 RulesManagement implementation
│       ├── rules/[id].tsx               # 🆕 RuleEditor (create/edit)
│       ├── definitions/index.tsx        # 🆕 DefinitionsManager implementation
│       ├── goals/index.tsx              # 🆕 GoalsManagement implementation
│       ├── goals/[id].tsx               # 🆕 GoalDetail/Report
│       ├── personas/index.tsx           # 🆕 PersonasManagement implementation
│       ├── lists/index.tsx              # 🆕 ListsManagement implementation
│       └── dashboard/index.tsx          # 🆕 CDPDashboard implementation
├── components/
│   ├── ui/                              # ✅ Existing shadcn/ui components (39 files)
│   │   ├── Button.tsx                   # ✅ CVA variants
│   │   ├── Card.tsx                     # ✅ CardHeader, CardContent, CardFooter
│   │   ├── Badge.tsx                    # ✅ Semantic variants
│   │   ├── Input.tsx                    # ✅ Input, Textarea, Label
│   │   ├── table.tsx                    # ✅ Table, TableHead, TableBody, TableRow, TableCell
│   │   ├── Modal.tsx                    # ✅ Portal-based modal
│   │   ├── Pagination.tsx              # ✅ Custom pagination
│   │   ├── SearchInput.tsx             # ✅ Debounced search
│   │   ├── skeleton.tsx                # ✅ Loading skeleton
│   │   ├── stats-card.tsx              # ✅ Statistics card
│   │   ├── select.tsx                  # ✅ Custom select
│   │   ├── dropdown-menu.tsx           # ✅ Radix dropdown
│   │   ├── separator.tsx               # ✅ Radix separator
│   │   ├── scroll-area.tsx             # ✅ Radix scroll area
│   │   ├── date-time-picker.tsx        # ✅ Date/time selection
│   │   ├── empty-state.tsx             # ✅ Empty state display
│   │   ├── error-state.tsx             # ✅ Error state display
│   │   ├── loading-state.tsx           # ✅ Loading indicator
│   │   ├── tabs.tsx                    # 🆕 Create if missing (for Definitions, Profile detail)
│   │   ├── switch.tsx                  # 🆕 Create if missing (for rule/segment enable toggle)
│   │   ├── dialog.tsx                  # 🆕 Create if missing (for confirmations — or use Modal.tsx)
│   │   └── ...35 more existing files
│   └── cdp/
│       ├── SegmentBuilder/             # ✅ Existing — reuse condition logic for rules & goals
│       ├── ConditionBuilder/           # 🆕 Extracted shared condition builder
│       ├── RuleEditor/                 # 🆕 Rule condition + actions editor
│       ├── EventTimeline/              # 🆕 Reusable event timeline (profile detail + events page)
│       ├── MetadataDisplay/            # 🆕 Shared Unomi metadata viewer (tags, system tags)
│       ├── EntityDependencyWarning/    # 🆕 "Used by X rules" warning before delete
│       ├── ProfileImport/             # 🆕 CSV import wizard with progress
│       └── ConsentManager/            # 🆕 Per-profile consent management component
├── services/
│   └── cdp.service.ts                  # ✅ Extend with labels, consent, rules, goals, definitions,
│                                       #    sessions, personas, lists methods
├── utils/
│   └── unomiTransform.ts               # ✅ Existing — extend if needed
├── stores/                             # No new stores needed
└── public/locales/
    ├── en/customers.json               # ✅ Extend with new translation keys
    └── ar/customers.json               # ✅ Extend with Arabic translations
```

**Structure Decision**: Full-stack implementation — botbat-apis gets 2 new modules (labels, consent) following the existing CDP controller/service/DTO pattern with OrganizationScopeGuard and ScopeInjectionInterceptor. botbat-console gets new/upgraded pages using existing shadcn/ui components (Table, Card, Badge, Button, Input, Modal, Pagination, SearchInput, etc.) and the two-layer page pattern. Any missing shadcn components (tabs, switch, dialog) are created following the established CVA + Radix + cn() pattern.

## Complexity Tracking

No constitution violations to justify — following standard patterns throughout.
