# Implementation Plan: Frontend Module Spec Pattern & shadcn/ui Migration

**Branch**: `001-module-spec-shadcn-migration` | **Date**: 2026-01-31 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-module-spec-shadcn-migration/spec.md`
**Scope**: botbat-console project only (`/home/turbo/Documents/botbat/platform/botbat-console`)

## Summary

Implement a standardized Module Spec pattern for organized UI/UX architecture and migrate all custom UI components (buttons, inputs, cards, tables, dropdowns) to shadcn/ui while maintaining existing functionality including form bindings, validations, and state management.

## Technical Context

**Language/Version**: TypeScript 5.3.3 with React 18.2.0  
**Primary Dependencies**: 
- Vite 3.2.5 (build tool)
- Tailwind CSS 3.4.13 with tailwindcss-animate
- Radix UI primitives (@radix-ui/react-dialog, react-select, react-tabs, etc.)
- class-variance-authority (CVA) 0.7.1
- lucide-react 0.446.0 (icons)
- MobX 6.12.0 (state management)
- react-router-dom 6.4.5 (routing)
- i18next (internationalization)
- TipTap 3.13.0 (rich text editor)

**Storage**: N/A (API-driven, no local storage changes)  
**Testing**: Manual testing (no test framework in package.json)  
**Target Platform**: Web browser (React SPA)
**Project Type**: Web application - frontend only (botbat-console)
**Performance Goals**: Page load time within 10% of pre-migration baseline  
**Constraints**: Must maintain all existing form bindings, validations, and state management
**Scale/Scope**: ~25-30 custom UI components, ~50+ pages/modules using them

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Note**: Constitution template is not yet configured for this project. Proceeding with standard best practices:

| Principle | Status | Notes |
|-----------|--------|-------|
| No breaking changes to API | ✅ Pass | Frontend-only changes |
| Maintain existing functionality | ✅ Pass | Adapter pattern preserves bindings |
| Incremental migration | ✅ Pass | Module-by-module approach |
| Accessibility compliance | ✅ Pass | shadcn/ui is WCAG 2.1 AA compliant |

## Project Structure

### Documentation (this feature)

```text
specs/001-module-spec-shadcn-migration/
├── plan.md              # This file
├── research.md          # Phase 0 output - component mapping
├── data-model.md        # Phase 1 output - ModuleSpec type definitions
├── quickstart.md        # Phase 1 output - developer guide
├── contracts/           # Phase 1 output - component interfaces
└── tasks.md             # Phase 2 output (via /speckit.tasks)
```

### Source Code (botbat-console)

```text
botbat-console/
├── src/
│   ├── components/
│   │   ├── ui/
│   │   │   ├── adapters/           # UI component adapters (existing)
│   │   │   │   ├── button.tsx
│   │   │   │   ├── card.tsx
│   │   │   │   ├── input.tsx
│   │   │   │   ├── dialog.tsx
│   │   │   │   └── ...
│   │   │   ├── deprecated/         # Old components (to be removed)
│   │   │   ├── Button.tsx          # Custom → shadcn/ui
│   │   │   ├── Card.tsx            # Custom → shadcn/ui
│   │   │   ├── Input.tsx           # Custom → shadcn/ui
│   │   │   ├── Badge.tsx           # Custom → shadcn/ui
│   │   │   ├── Modal.tsx           # Custom → shadcn/ui Dialog
│   │   │   ├── Dropdown.tsx        # Custom → shadcn/ui DropdownMenu
│   │   │   ├── dialog.tsx          # Already Radix-based ✅
│   │   │   ├── select.tsx          # Already Radix-based ✅
│   │   │   ├── tabs.tsx            # Already Radix-based ✅
│   │   │   ├── table.tsx           # Already aligned ✅
│   │   │   └── AdvancedComponents.tsx  # Large file to decompose
│   │   ├── shared/                 # Shared layout components
│   │   └── studio/                 # Workflow studio editors
│   ├── modules/                    # Module spec system (existing)
│   │   ├── registry.ts
│   │   ├── types.ts
│   │   └── specs/                  # Individual module specs
│   ├── pages/                      # Page components using UI
│   ├── lib/
│   │   └── utils.ts                # cn() utility
│   └── styles/
│       └── index.css               # CSS variables, Tailwind
├── components.json                 # shadcn/ui config ✅
├── tailwind.config.cjs             # Tailwind config ✅
└── package.json
```

**Structure Decision**: Web application with existing adapter pattern. The adapters layer (`src/components/ui/adapters/`) provides the migration path - update adapters to use shadcn/ui components while keeping external API stable.

## Current Component Analysis

### Components to Replace with shadcn/ui

| Current Component | Location | Replace With | Priority |
|------------------|----------|--------------|----------|
| Button.tsx | src/components/ui/ | shadcn/ui Button | P1 |
| Card.tsx | src/components/ui/ | shadcn/ui Card | P1 |
| Input.tsx | src/components/ui/ | shadcn/ui Input | P1 |
| Badge.tsx | src/components/ui/ | shadcn/ui Badge | P1 |
| Modal.tsx | src/components/ui/ | shadcn/ui Dialog | P1 |
| Dropdown.tsx | src/components/ui/ | shadcn/ui DropdownMenu | P1 |
| Alert.tsx | src/components/ui/ | shadcn/ui Alert | P2 |
| SearchInput.tsx | src/components/ui/ | shadcn/ui Input + custom | P2 |
| Pagination.tsx | src/components/ui/ | Custom using shadcn/ui | P2 |
| FormField.tsx | src/components/ui/ | shadcn/ui Form patterns | P2 |

### Components Already Radix-based (Compatible)

| Component | Location | Status |
|-----------|----------|--------|
| dialog.tsx | src/components/ui/ | ✅ Keep, minor style updates |
| select.tsx | src/components/ui/ | ✅ Keep, already Radix-based |
| tabs.tsx | src/components/ui/ | ✅ Keep, already Radix-based |
| table.tsx | src/components/ui/ | ✅ Keep, composition-based |
| separator.tsx | src/components/ui/ | ✅ Keep |
| label.tsx | src/components/ui/ | ✅ Keep |

### Components in AdvancedComponents.tsx to Extract

| Component | Action |
|-----------|--------|
| Switch | Extract → shadcn/ui Switch |
| Checkbox | Extract → shadcn/ui Checkbox |
| Radio | Extract → shadcn/ui RadioGroup |
| Tooltip | Extract → shadcn/ui Tooltip |
| Progress | Extract → shadcn/ui Progress |
| Collapse | Extract → shadcn/ui Collapsible |
| Steps, Segmented, Drawer, etc. | Keep as custom (no direct equivalent) |

## Form Validation Pattern Analysis

Current forms use a custom validation pattern:
- `useState` for form data and errors
- `validateForm()` function returns boolean
- Manual error state management
- Error display inline with inputs

**Migration Strategy**: Preserve this pattern exactly. shadcn/ui Input accepts className for error styling. Error display stays the same.

## Complexity Tracking

> No constitution violations identified.

| Consideration | Decision | Rationale |
|--------------|----------|-----------|
| Adapter pattern | Keep | Already exists, enables gradual migration |
| AdvancedComponents file | Decompose | 37KB file needs splitting for maintainability |
| Custom modals | Consolidate | Multiple modal variants → single Dialog wrapper |
