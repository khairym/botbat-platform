# Implementation Plan: Select2 Wizard Refactor

**Branch**: `010-select2-wizard-refactor` | **Date**: 2026-02-06 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/010-select2-wizard-refactor/spec.md`

## Summary

Create a reusable SearchableSelect (Select2-style) component and refactor the campaign creation wizard to use it for channel, template, and workflow selection. Reorganize the wizard steps so channel is selected first (driving template filtering), consolidate setup fields into step 1, and reduce the wizard from 4 disjointed steps to 4 coherent steps.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode) with React 18.2.0
**Primary Dependencies**: Radix UI (Select, Dialog, Dropdown Menu, Tooltip), Tailwind CSS 3.4.13, CVA (class-variance-authority), MobX 6.x, lucide-react, react-icons, react-i18next
**Storage**: N/A (API-driven, MobX stores for client state)
**Testing**: Manual testing (no unit test framework configured in botbat-console)
**Target Platform**: Web (modern browsers, desktop + mobile responsive)
**Project Type**: Web application (monorepo submodule — botbat-console)
**Performance Goals**: Dropdown opens in <200ms even with 100+ options; template search filters in real-time with 300ms debounce
**Constraints**: No new npm dependencies; build on existing Radix UI primitives + Tailwind patterns; maintain backward compatibility with backend API (no backend changes)
**Scale/Scope**: ~2929 lines in create.tsx to refactor; 1 new reusable component; 3 integration points (channel, template, workflow)

## Constitution Check

*GATE: Constitution is a blank template — no project-specific gates defined. Proceeding with standard best practices.*

No violations. Constitution has no defined principles to enforce.

## Project Structure

### Documentation (this feature)

```text
specs/010-select2-wizard-refactor/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (component API contracts)
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)

```text
botbat-console/
├── src/
│   ├── components/
│   │   └── ui/
│   │       ├── select.tsx              # Existing Radix Select (unchanged)
│   │       ├── SearchInput.tsx         # Existing debounced search (reused internally)
│   │       └── searchable-select.tsx   # NEW — Reusable SearchableSelect component
│   ├── pages/
│   │   └── campaigns/
│   │       └── create.tsx             # MODIFIED — Wizard step refactor
│   ├── services/
│   │   ├── templates.service.ts       # Existing (unchanged)
│   │   └── campaigns.service.ts       # Existing (unchanged)
│   └── stores/
│       ├── channels.store.ts          # Existing (unchanged)
│       └── workflows.store.ts         # Existing (unchanged)
```

**Structure Decision**: Frontend-only changes within the existing botbat-console submodule. One new component file (`searchable-select.tsx`), one major refactored file (`create.tsx`). No backend changes required.
