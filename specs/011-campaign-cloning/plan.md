# Implementation Plan: Campaign Cloning

**Branch**: `011-campaign-cloning` | **Date**: 2026-02-07 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/011-campaign-cloning/spec.md`

## Summary

Add one-click campaign cloning that duplicates an existing campaign's configuration (name, template, workflow, channels, audience, mappings) into a new DRAFT campaign and opens the edit wizard. Available from both the campaign detail page and list page via action dropdowns. Uses a dedicated `POST /campaigns/:id/clone` backend endpoint with server-side name disambiguation and resource validation.

## Technical Context

**Language/Version**: TypeScript 5.3.3 (strict mode) with React 18.2.0  
**Primary Dependencies**: React Router v6, react-i18next, Axios (via apiClient), lucide-react, existing UI components (ConfirmationModal, Dropdown, DropdownMenu, Button)  
**Storage**: N/A (API-driven, no local storage changes)  
**Testing**: Manual verification (no unit test framework configured for botbat-console)  
**Target Platform**: Web browser (botbat-console SPA)  
**Project Type**: Web application (frontend modifications only — backend endpoint assumed)  
**Performance Goals**: Clone operation < 5 seconds end-to-end  
**Constraints**: Must reuse existing edit wizard infrastructure, no new pages or routes  
**Scale/Scope**: 3 files modified (service, detail page, list page) + 2 translation files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitution is a blank template — no project-specific principles defined. No gates to enforce. Proceeding.

**Post-Phase 1 re-check**: No violations. Feature is minimal (no new pages, no new components, no new routes). Reuses existing patterns throughout.

## Project Structure

### Documentation (this feature)

```text
specs/011-campaign-cloning/
├── plan.md              # This file
├── research.md          # Phase 0: 8 design decisions
├── data-model.md        # Phase 1: entity field mapping + clone response
├── quickstart.md        # Phase 1: verification steps + common issues
├── contracts/
│   └── clone-campaign.yaml  # Phase 1: OpenAPI spec for clone endpoint
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
botbat-console/
├── src/
│   ├── services/
│   │   └── campaigns.service.ts      # Add cloneCampaign() method
│   ├── pages/
│   │   └── campaigns/
│   │       ├── [id].tsx              # Add Clone action to detail page
│   │       └── index.tsx             # Add Clone action to list page
│   └── components/
│       └── ui/
│           └── ConfirmationModal.tsx  # Reused (no changes)
├── public/
│   └── locales/
│       ├── en/campaigns.json         # Add clone translation keys
│       └── ar/campaigns.json         # Add Arabic clone translations
```

**Structure Decision**: Frontend-only feature. All changes are within the existing `botbat-console` project. No new files created — only modifications to existing service, pages, and translation files.

## Implementation Approach

### Phase 1: Service Layer
Add `cloneCampaign(id: string)` to `campaigns.service.ts` calling `POST /campaigns/${id}/clone`. Returns the new campaign with optional warnings.

### Phase 2: Campaign Detail Page
Add "Clone" to the actions `<Dropdown>` in `[id].tsx`. Wire up:
- `showCloneConfirm` state
- `ConfirmationModal` with `type="info"`
- `handleCloneCampaign()` — calls service, shows warnings as alerts, navigates to `/campaigns/${newId}/edit`
- Loading state to prevent double-clicks

### Phase 3: Campaign List Page
Add "Clone" `<DropdownMenuItem>` to the per-row actions in `index.tsx`. Wire up:
- `cloneConfirm` state (similar to `deleteConfirm` pattern)
- `ConfirmationModal` reuse
- Same clone handler logic

### Phase 4: Translations
Add all clone-related keys to both `en/campaigns.json` and `ar/campaigns.json`.

## Key Design Decisions

See [research.md](./research.md) for full rationale on:
1. Dedicated clone API endpoint (vs. frontend-only clone)
2. Post-clone navigation to edit page (reuses existing wizard)
3. Action placement in both detail + list dropdowns
4. ConfirmationModal with `type="info"` pattern
5. Server-side name disambiguation
6. Invalid resource handling (clear + warn, don't block)
7. Audience data as-is copy (stale refs handled by wizard)
8. Permission model (reuses `create` campaign permission)
