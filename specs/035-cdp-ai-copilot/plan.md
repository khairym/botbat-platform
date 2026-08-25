# Feature 035 — CDP AI Copilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the cdp-action-registry + console-ai orchestrator + botbat-console Copilot UI described in `design.md` — delivering an AI-driven way for marketers to interact with their CDP data via natural language and curated prompt templates, with structured preview-and-confirm safety.

**Architecture:** Approach C from design — a shared `cdp-action-registry` module owns ~29 typed CDP action definitions; a new `console-ai` module orchestrates marketer-facing requests through the registry; `ai-chatbot/tool-engine` is extended to read from the same registry (replacing its 4 hard-coded ops); the `botbat-console` gains a right-dock CopilotPanel, inline AI buttons, and a TemplateLibrary modal.

**Tech Stack:** NestJS 10.3, Prisma 5.22, Zod 3.x (already used), `zod-to-json-schema` (new), `@nestjs/event-emitter` (already used), Gemini via existing `AITextService`, React 18.2, MobX 6.x, Tailwind 3.4, Radix UI, react-i18next, Vitest + RTL (vitest already installed; @testing-library new), Playwright (new).

---

## Pre-flight: Design ↔ reality reconciliations

Three small mismatches between `design.md` and the current codebase. Not redesigns — just truth corrections that affect file paths and dependencies:

1. **Design says `AIProviderService`; actual class is `AITextService`** (in `botbat-apis/src/modules/ai-integration/services/ai-text.service.ts`). It already abstracts Google + OpenRouter providers via config. Plan uses `AITextService`.
2. **Design says "Playwright — existing config"; not installed.** Plan adds Playwright in Phase 14.
3. **Design implies single `locales/en.json`; actual path is `public/locales/{en,ar}/<namespace>.json`.** Plan creates `public/locales/{en,ar}/console-ai.json`.

These are noted at the top so the engineer doesn't pause hunting for missing files.

---

## Phase summary

| # | Phase | Tasks | Outcome |
|---|---|---|---|
| 1 | Registry foundation | 1–6 | `cdp-action-registry` module skeleton with types, service, adapter stubs |
| 2 | Database + redactor | 7–11 | Prisma migrations for 3 new tables; PII redactor; encrypted columns |
| 3 | First action E2E (`segments.create`) | 12–16 | Canonical action recipe — proves the registry contract |
| 4 | console-ai orchestrator + controller | 17–28 | NL → preview → confirm → execute flow with SSE, previewToken HMAC, audit |
| 5 | Frontend foundation | 29–40 | `cdpAiStore`, `CopilotPanel`, `ActionPreviewCard`, segments.create wired E2E in UI |
| 6 | Remaining segments actions | 41–46 | 6 more segment actions |
| 7 | Profiles domain | 47–54 | 8 profile actions |
| 8 | Events domain | 55–58 | 4 event actions |
| 9 | Labels domain | 59–63 | 5 label actions |
| 10 | Lists domain | 64–68 | 5 list actions |
| 11 | TemplateLibrary + InlineActionButton + Cmd+K | 69–76 | Curated-prompt browse UI + page-context affordances |
| 12 | Chatbot tool-engine migration | 77–80 | Existing 4 chatbot ops migrate to registry; backward-compat shim |
| 13 | LLM golden contract tests | 81–86 | Bilingual golden set + runner |
| 14 | Playwright E2E + RTL snapshots | 87–92 | Frontend test infra + 3 E2E flows |
| 15 | OTel dashboard + acceptance verification | 93–95 | Telemetry visible; manual acceptance against design §9.8 |

**Conventions:**
- `[apis]` prefix means the file is in `botbat-apis/`; `[console]` means `botbat-console/`. Paths shown without prefix are relative to that root.
- Commits use Conventional Commits: `feat(035): ...`, `test(035): ...`, `fix(035): ...`, `refactor(035): ...`, `docs(035): ...`. No Co-Authored-By trailer.
- Each task ends with a commit. Frequent commits.
- Tests written first, then implementation (TDD).

---

## Phase 1 — Registry foundation

### Task 1: Add `zod-to-json-schema` dependency to botbat-apis

**Files:**
- Modify: `[apis] package.json`

- [ ] **Step 1: Install the package**

```bash
cd botbat-apis && yarn add zod-to-json-schema@^3.23.0
```

- [ ] **Step 2: Verify install**

Run: `cd botbat-apis && grep "zod-to-json-schema" package.json`
Expected: `"zod-to-json-schema": "^3.23.0",`

- [ ] **Step 3: Commit**

```bash
cd botbat-apis && git add package.json yarn.lock && git commit -m "chore(035): add zod-to-json-schema dependency"
```

---

### Task 2: Create `cdp-action-registry` module skeleton

**Files:**
- Create: `[apis] src/modules/cdp-action-registry/cdp-action-registry.module.ts`
- Create: `[apis] src/modules/cdp-action-registry/index.ts`
- Modify: `[apis] src/app.module.ts`

- [ ] **Step 1: Write the module file**

`src/modules/cdp-action-registry/cdp-action-registry.module.ts`:
```ts
import { Module } from '@nestjs/common';

@Module({
  providers: [],
  exports: [],
})
export class CdpActionRegistryModule {}
```

- [ ] **Step 2: Write the index barrel**

`src/modules/cdp-action-registry/index.ts`:
```ts
export * from './cdp-action-registry.module';
```

- [ ] **Step 3: Wire into AppModule**

In `src/app.module.ts`, add to `imports: [...]` (alphabetical with siblings):
```ts
import { CdpActionRegistryModule } from './modules/cdp-action-registry';
// ...
imports: [
  // ... existing
  CdpActionRegistryModule,
]
```

- [ ] **Step 4: Build to confirm wiring**

Run: `cd botbat-apis && yarn build`
Expected: build succeeds, no TS errors.

- [ ] **Step 5: Commit**

```bash
cd botbat-apis && git add src/app.module.ts src/modules/cdp-action-registry && git commit -m "feat(035): scaffold cdp-action-registry module"
```

---

### Task 3: Define core types (`CdpActionCore`, `CdpAction`, `ParamHint`, `ActionPreview`, `ActionResult`, `ActionCtx`)

**Files:**
- Create: `[apis] src/modules/cdp-action-registry/types.ts`
- Test: `[apis] src/modules/cdp-action-registry/types.spec.ts`

- [ ] **Step 1: Write the failing test**

`src/modules/cdp-action-registry/types.spec.ts`:
```ts
import { z } from 'zod';
import type { CdpAction, ParamHint, ActionPreview } from './types';

describe('CdpAction shape', () => {
  it('accepts a minimal valid action', () => {
    const action: CdpAction<{ name: string }> = {
      id: 'test.action',
      domain: 'segments',
      verb: 'create',
      mutating: true,
      destructive: false,
      i18nKey: 'console-ai.actions.test.action',
      llmDescription: 'Test action',
      paramsSchema: z.object({ name: z.string() }),
      systemPromptFragment: 'When testing...',
      fewShotExamples: [
        { userInput: 'do test', parsedAction: { id: 'test.action', params: { name: 'x' } } },
      ],
      requiredPermission: 'cdp.test.create',
      execute: async () => ({ ok: true, auditPayload: {} }),
    };
    expect(action.id).toBe('test.action');
  });

  it('ParamHint requires pii field', () => {
    const hint: ParamHint = { path: 'name', editor: 'text', pii: 'none' };
    expect(hint.pii).toBe('none');
  });

  it('ActionPreview is structurally valid', () => {
    const preview: ActionPreview = {
      summary: 'x',
      affectedCount: 1,
      diff: { a: 1 },
      warnings: ['w'],
    };
    expect(preview.summary).toBe('x');
  });
});
```

- [ ] **Step 2: Run test, expect failure**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/types.spec.ts`
Expected: FAIL with "Cannot find module './types'".

- [ ] **Step 3: Write `types.ts`**

`src/modules/cdp-action-registry/types.ts`:
```ts
import type { ZodSchema } from 'zod';
import type { ProfilesService } from '../cdp/cdp-profiles/profiles.service';
import type { SegmentsService } from '../cdp/cdp-segments/segmentation.service';
import type { EventsService } from '../cdp/cdp-events/events.service';
import type { LabelsService } from '../cdp/cdp-labels/labels.service';
import type { ListsService } from '../cdp/cdp-lists/lists.service';
import type { IdentityResolutionService } from '../cdp/cdp-identity/identity-resolution.service';

export type Domain = 'profiles' | 'segments' | 'events' | 'labels' | 'lists';
export type Verb = 'read' | 'create' | 'update' | 'delete' | 'analyze';
export type PiiLevel = 'none' | 'low' | 'high';
export type Consumer = 'console-ai' | 'chatbot';

export interface ParamHint {
  path: string;
  editor:
    | 'text' | 'number' | 'date' | 'toggle' | 'select'
    | 'segment-rule-builder' | 'profile-picker' | 'label-picker'
    | 'list-picker' | 'event-type-picker';
  pii: PiiLevel;
  defaultValue?: unknown;
  placeholderI18nKey?: string;
  options?: Array<{ value: string; i18nLabelKey: string }>;
}

export interface ActionPreview {
  summary: string;
  affectedCount?: number;
  diff?: Record<string, unknown>;
  warnings?: string[];
  estimatedRuntimeMs?: number;
}

export interface ActionResult {
  ok: boolean;
  data?: unknown;
  auditPayload: Record<string, unknown>;
  error?: { code: string; message: string };
  jobId?: string;
}

export interface ActionCtx {
  organizationId: string;
  userId: string;
  userPermissions: string[];
  cdp: {
    profiles: ProfilesService;
    segments: SegmentsService;
    events: EventsService;
    labels: LabelsService;
    lists: ListsService;
    identity: IdentityResolutionService;
  };
}

export interface CdpActionCore<TParams = unknown> {
  id: string;
  domain: Domain;
  verb: Verb;
  mutating: boolean;
  destructive: boolean;
  i18nKey: string;
  llmDescription: string;
  paramsSchema: ZodSchema<TParams>;
  systemPromptFragment: string;
  fewShotExamples: Array<{
    userInput: string;
    parsedAction: { id: string; params: TParams };
  }>;
  requiredPermission: string;
  execute: (params: TParams, ctx: ActionCtx) => Promise<ActionResult>;
}

export interface CdpActionConsoleHints<TParams = unknown> {
  paramsHints: ParamHint[];
  curatedPrompts: Array<{ i18nKey: string; fillableSlots?: string[] }>;
  preview: (params: TParams, ctx: ActionCtx) => Promise<ActionPreview>;
  pageContextHooks?: string[];
}

export interface CdpActionChatbotHints {
  subToolToggleKey: string;
}

export interface CdpAction<TParams = unknown> extends CdpActionCore<TParams> {
  console?: CdpActionConsoleHints<TParams>;
  chatbot?: CdpActionChatbotHints;
}
```

- [ ] **Step 4: Run test, expect pass**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/types.spec.ts`
Expected: PASS, 3 tests.

- [ ] **Step 5: Commit**

```bash
cd botbat-apis && git add src/modules/cdp-action-registry/types.ts src/modules/cdp-action-registry/types.spec.ts && git commit -m "feat(035): define CdpAction registry types"
```

---

### Task 4: Build empty action catalog directories with index files

**Files:**
- Create: `[apis] src/modules/cdp-action-registry/catalog/index.ts`
- Create: `[apis] src/modules/cdp-action-registry/catalog/profiles/index.ts`
- Create: `[apis] src/modules/cdp-action-registry/catalog/segments/index.ts`
- Create: `[apis] src/modules/cdp-action-registry/catalog/events/index.ts`
- Create: `[apis] src/modules/cdp-action-registry/catalog/labels/index.ts`
- Create: `[apis] src/modules/cdp-action-registry/catalog/lists/index.ts`

- [ ] **Step 1: Create each domain index file with empty array**

For each domain (`profiles`, `segments`, `events`, `labels`, `lists`), create `catalog/<domain>/index.ts`:

```ts
import type { CdpAction } from '../../types';

export const <DOMAIN>_ACTIONS: CdpAction[] = [];
```

Substitute `<DOMAIN>` with the uppercase singular: `PROFILES`, `SEGMENTS`, `EVENTS`, `LABELS`, `LISTS`.

- [ ] **Step 2: Create root catalog/index.ts**

```ts
import type { CdpAction } from '../types';
import { PROFILES_ACTIONS } from './profiles';
import { SEGMENTS_ACTIONS } from './segments';
import { EVENTS_ACTIONS } from './events';
import { LABELS_ACTIONS } from './labels';
import { LISTS_ACTIONS } from './lists';

export const ALL_ACTIONS: CdpAction[] = [
  ...PROFILES_ACTIONS,
  ...SEGMENTS_ACTIONS,
  ...EVENTS_ACTIONS,
  ...LABELS_ACTIONS,
  ...LISTS_ACTIONS,
];
```

- [ ] **Step 3: Build to confirm**

Run: `cd botbat-apis && yarn build`
Expected: succeeds.

- [ ] **Step 4: Commit**

```bash
cd botbat-apis && git add src/modules/cdp-action-registry/catalog && git commit -m "feat(035): scaffold action catalog directories"
```

---

### Task 5: Implement `ActionRegistryService` with `list()`, `get(id)`, `describeForLLM(consumer, scope, pageContext)`

**Files:**
- Create: `[apis] src/modules/cdp-action-registry/action-registry.service.ts`
- Test: `[apis] src/modules/cdp-action-registry/action-registry.service.spec.ts`
- Modify: `[apis] src/modules/cdp-action-registry/cdp-action-registry.module.ts`

- [ ] **Step 1: Write the failing test**

`src/modules/cdp-action-registry/action-registry.service.spec.ts`:
```ts
import { Test } from '@nestjs/testing';
import { z } from 'zod';
import { ActionRegistryService } from './action-registry.service';
import type { CdpAction } from './types';

const fakeRead: CdpAction<{ q: string }> = {
  id: 'profiles.search',
  domain: 'profiles',
  verb: 'read',
  mutating: false,
  destructive: false,
  i18nKey: 'k',
  llmDescription: 'd',
  paramsSchema: z.object({ q: z.string() }),
  systemPromptFragment: '',
  fewShotExamples: [{ userInput: 'find x', parsedAction: { id: 'profiles.search', params: { q: 'x' } } }],
  requiredPermission: 'cdp.profiles.read',
  execute: async () => ({ ok: true, auditPayload: {} }),
};

const fakeWrite: CdpAction<{ name: string }> = {
  ...fakeRead,
  id: 'segments.create',
  domain: 'segments',
  verb: 'create',
  mutating: true,
  paramsSchema: z.object({ name: z.string() }),
  fewShotExamples: [{ userInput: 'create seg', parsedAction: { id: 'segments.create', params: { name: 'x' } } }],
  requiredPermission: 'cdp.segments.create',
  console: {
    paramsHints: [{ path: 'name', editor: 'text', pii: 'none' }],
    curatedPrompts: [],
    preview: async () => ({ summary: 'x' }),
    pageContextHooks: ['/cdp/segments'],
  },
  chatbot: { subToolToggleKey: 'segment_create' },
};

describe('ActionRegistryService', () => {
  let service: ActionRegistryService;

  beforeEach(async () => {
    const mod = await Test.createTestingModule({
      providers: [
        { provide: 'ALL_ACTIONS', useValue: [fakeRead, fakeWrite] },
        ActionRegistryService,
      ],
    }).compile();
    service = mod.get(ActionRegistryService);
  });

  it('list() returns all actions', () => {
    expect(service.list()).toHaveLength(2);
  });

  it('get() returns by id', () => {
    expect(service.get('segments.create')?.id).toBe('segments.create');
    expect(service.get('nope')).toBeUndefined();
  });

  it('describeForLLM filters by user permissions', () => {
    const out = service.describeForLLM('console-ai', ['cdp.profiles.read']);
    expect(out.map(a => a.id)).toEqual(['profiles.search']);
  });

  it('describeForLLM filters by consumer (only actions with that consumer hint)', () => {
    const out = service.describeForLLM('chatbot', ['cdp.profiles.read', 'cdp.segments.create']);
    // fakeRead has no chatbot hint → excluded; fakeWrite has → included
    expect(out.map(a => a.id)).toEqual(['segments.create']);
  });

  it('describeForLLM filters by pageContext for console-ai', () => {
    const out = service.describeForLLM('console-ai', ['cdp.segments.create'], '/cdp/segments');
    expect(out.map(a => a.id)).toContain('segments.create');
    const outOther = service.describeForLLM('console-ai', ['cdp.segments.create'], '/cdp/profiles');
    // segments.create has hooks ['/cdp/segments'], doesn't match /cdp/profiles
    expect(outOther.map(a => a.id)).not.toContain('segments.create');
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/action-registry.service.spec.ts`
Expected: FAIL with module-not-found.

- [ ] **Step 3: Write the service**

`src/modules/cdp-action-registry/action-registry.service.ts`:
```ts
import { Inject, Injectable } from '@nestjs/common';
import type { CdpAction, Consumer } from './types';

@Injectable()
export class ActionRegistryService {
  constructor(
    @Inject('ALL_ACTIONS') private readonly allActions: CdpAction[],
  ) {}

  list(): CdpAction[] {
    return [...this.allActions];
  }

  get(id: string): CdpAction | undefined {
    return this.allActions.find(a => a.id === id);
  }

  describeForLLM(
    consumer: Consumer,
    userPermissions: string[],
    pageContext?: string,
  ): CdpAction[] {
    return this.allActions.filter(action => {
      // 1. Permission gate (defense-in-depth — orchestrator re-checks)
      if (!userPermissions.includes(action.requiredPermission)) return false;
      // 2. Consumer gate
      if (consumer === 'console-ai' && !action.console) return false;
      if (consumer === 'chatbot' && !action.chatbot) return false;
      // 3. Page-context gate (console-ai only)
      if (consumer === 'console-ai' && pageContext && action.console?.pageContextHooks) {
        const hooks = action.console.pageContextHooks;
        const matches = hooks.some(hook => matchesRoute(hook, pageContext));
        if (!matches) return false;
      }
      return true;
    });
  }
}

function matchesRoute(pattern: string, path: string): boolean {
  // Convert /cdp/profile/:id → ^/cdp/profile/[^/]+$
  const regex = new RegExp(
    '^' + pattern.replace(/:[^/]+/g, '[^/]+').replace(/\//g, '\\/') + '$',
  );
  return regex.test(path);
}
```

- [ ] **Step 4: Wire service into module with `ALL_ACTIONS` provider**

`src/modules/cdp-action-registry/cdp-action-registry.module.ts`:
```ts
import { Module } from '@nestjs/common';
import { ActionRegistryService } from './action-registry.service';
import { ALL_ACTIONS } from './catalog';

@Module({
  providers: [
    { provide: 'ALL_ACTIONS', useValue: ALL_ACTIONS },
    ActionRegistryService,
  ],
  exports: [ActionRegistryService],
})
export class CdpActionRegistryModule {}
```

- [ ] **Step 5: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/action-registry.service.spec.ts`
Expected: PASS, 5 tests.

- [ ] **Step 6: Commit**

```bash
cd botbat-apis && git add src/modules/cdp-action-registry && git commit -m "feat(035): add ActionRegistryService with consumer/permission/page filters"
```

---

### Task 6: Implement adapter helpers — `console-ai.adapter.ts` and `chatbot-tool.adapter.ts`

**Files:**
- Create: `[apis] src/modules/cdp-action-registry/adapters/console-ai.adapter.ts`
- Create: `[apis] src/modules/cdp-action-registry/adapters/chatbot-tool.adapter.ts`
- Test: `[apis] src/modules/cdp-action-registry/adapters/chatbot-tool.adapter.spec.ts`

- [ ] **Step 1: Write console-ai adapter**

`src/modules/cdp-action-registry/adapters/console-ai.adapter.ts`:
```ts
import type { CdpAction, CdpActionConsoleHints } from '../types';

export interface ConsoleActionView<TParams = unknown> {
  id: string;
  domain: string;
  verb: string;
  mutating: boolean;
  destructive: boolean;
  i18nKey: string;
  paramsHints: CdpActionConsoleHints<TParams>['paramsHints'];
  curatedPrompts: CdpActionConsoleHints<TParams>['curatedPrompts'];
  pageContextHooks?: string[];
}

export function toConsoleView(a: CdpAction): ConsoleActionView | null {
  if (!a.console) return null;
  return {
    id: a.id,
    domain: a.domain,
    verb: a.verb,
    mutating: a.mutating,
    destructive: a.destructive,
    i18nKey: a.i18nKey,
    paramsHints: a.console.paramsHints,
    curatedPrompts: a.console.curatedPrompts,
    pageContextHooks: a.console.pageContextHooks,
  };
}
```

- [ ] **Step 2: Write the chatbot adapter test**

`src/modules/cdp-action-registry/adapters/chatbot-tool.adapter.spec.ts`:
```ts
import { z } from 'zod';
import { toChatbotTool, OLD_KEY_TO_ACTION_ID } from './chatbot-tool.adapter';
import type { CdpAction } from '../types';

const fakeAction: CdpAction = {
  id: 'segments.create',
  domain: 'segments',
  verb: 'create',
  mutating: true,
  destructive: false,
  i18nKey: 'k',
  llmDescription: 'Create a segment.',
  paramsSchema: z.object({ name: z.string().describe('Segment name') }),
  systemPromptFragment: '',
  fewShotExamples: [{ userInput: 'x', parsedAction: { id: 'segments.create', params: { name: 'x' } } }],
  requiredPermission: 'cdp.segments.create',
  execute: async () => ({ ok: true, auditPayload: {} }),
  chatbot: { subToolToggleKey: 'segment_create' },
};

describe('chatbot-tool adapter', () => {
  it('toChatbotTool produces JSON Schema parameters', () => {
    const tool = toChatbotTool(fakeAction);
    expect(tool).not.toBeNull();
    expect(tool!.name).toBe('segments.create');
    expect(tool!.description).toBe('Create a segment.');
    expect(tool!.parameters).toMatchObject({ type: 'object' });
    expect(tool!.parameters.properties).toHaveProperty('name');
    expect(tool!.subToolToggleKey).toBe('segment_create');
  });

  it('toChatbotTool returns null when chatbot hints missing', () => {
    const noChatbot = { ...fakeAction, chatbot: undefined };
    expect(toChatbotTool(noChatbot)).toBeNull();
  });

  it('OLD_KEY_TO_ACTION_ID maps backward-compat keys', () => {
    expect(OLD_KEY_TO_ACTION_ID['profile_lookup']).toEqual(['profiles.search', 'profiles.get']);
    expect(OLD_KEY_TO_ACTION_ID['event_tracking']).toEqual(['events.track']);
    expect(OLD_KEY_TO_ACTION_ID['segment_check']).toEqual(['segments.preview']);
    expect(OLD_KEY_TO_ACTION_ID['list_management']).toEqual(['lists.add_members', 'lists.remove_members']);
  });
});
```

- [ ] **Step 3: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/adapters/chatbot-tool.adapter.spec.ts`
Expected: FAIL.

- [ ] **Step 4: Write the chatbot adapter**

`src/modules/cdp-action-registry/adapters/chatbot-tool.adapter.ts`:
```ts
import { zodToJsonSchema } from 'zod-to-json-schema';
import type { CdpAction } from '../types';

export interface ChatbotToolDefinition {
  name: string;            // action id, e.g., 'segments.create'
  description: string;     // llmDescription
  parameters: object;      // JSON Schema derived from paramsSchema
  subToolToggleKey: string;
  requiredPermission: string;
}

export function toChatbotTool(a: CdpAction): ChatbotToolDefinition | null {
  if (!a.chatbot) return null;
  return {
    name: a.id,
    description: a.llmDescription,
    parameters: zodToJsonSchema(a.paramsSchema, { target: 'openApi3' }) as object,
    subToolToggleKey: a.chatbot.subToolToggleKey,
    requiredPermission: a.requiredPermission,
  };
}

/** Maps old chatbot CdpToolService op keys to new registry action ids.
 *  Used for backwards compat with existing toolConfig.tools.cdp.subTools.* settings. */
export const OLD_KEY_TO_ACTION_ID: Record<string, string[]> = {
  profile_lookup: ['profiles.search', 'profiles.get'],
  event_tracking: ['events.track'],
  segment_check: ['segments.preview'],
  list_management: ['lists.add_members', 'lists.remove_members'],
};
```

- [ ] **Step 5: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/adapters`
Expected: PASS, 3 tests.

- [ ] **Step 6: Commit**

```bash
cd botbat-apis && git add src/modules/cdp-action-registry/adapters && git commit -m "feat(035): add console + chatbot registry adapters"
```

---

## Phase 2 — Database & redactor

### Task 7: Add Prisma models — `ConsoleAiSession`, `ConsoleAiMessage`, `ConsoleAiActionAudit`, enums

**Files:**
- Modify: `[apis] prisma/schema.prisma`
- Migration: `[apis] prisma/migrations/<timestamp>_add_console_ai/migration.sql`

- [ ] **Step 1: Append models to `prisma/schema.prisma`**

At the bottom of `prisma/schema.prisma`:

```prisma
enum ConsoleAiMessageRole {
  USER
  ASSISTANT
  SYSTEM
}

enum ConsoleAiActionAuditVerb {
  PREVIEW
  CONFIRM
  EXECUTE
  DENY
  CANCEL
  ERROR
  READ
}

model ConsoleAiSession {
  id               String   @id @default(cuid())
  organizationId   String
  userId           String
  startedAt        DateTime @default(now())
  endedAt          DateTime?
  pageContextStart String?

  messages         ConsoleAiMessage[]
  audits           ConsoleAiActionAudit[]

  @@index([userId, startedAt])
  @@index([organizationId, startedAt])
}

model ConsoleAiMessage {
  id               String   @id @default(cuid())
  sessionId        String
  session          ConsoleAiSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  role             ConsoleAiMessageRole
  content          String   @db.Text
  toolCallActionId String?
  toolCallParams   Json?
  inputTokens      Int?
  outputTokens     Int?
  createdAt        DateTime @default(now())

  @@index([sessionId, createdAt])
}

model ConsoleAiActionAudit {
  id               String   @id @default(cuid())
  organizationId   String
  userId           String
  sessionId        String?
  session          ConsoleAiSession? @relation(fields: [sessionId], references: [id], onDelete: SetNull)
  actionId         String
  verb             ConsoleAiActionAuditVerb
  paramsRedacted   Json
  previewSummary   String?
  affectedCount    Int?
  ok               Boolean
  errorClass       String?
  errorMessage     String?
  entityType       String?
  entityId         String?
  durationMs       Int
  modelUsed        String?
  createdAt        DateTime @default(now())

  @@index([organizationId, createdAt])
  @@index([userId, createdAt])
  @@index([actionId, createdAt])
  @@index([entityType, entityId])
}
```

- [ ] **Step 2: Generate the migration**

```bash
cd botbat-apis && yarn prisma migrate dev --name add_console_ai
```

Expected: migration directory created; client regenerated; no errors.

- [ ] **Step 3: Verify Prisma client generates the new models**

Run: `cd botbat-apis && yarn prisma generate && grep -c "ConsoleAiSession\|ConsoleAiMessage\|ConsoleAiActionAudit" src/generated/*.ts | head`
Expected: counts > 0.

- [ ] **Step 4: Commit**

```bash
cd botbat-apis && git add prisma/schema.prisma prisma/migrations && git commit -m "feat(035): add console_ai Prisma models + migration"
```

---

### Task 8: Implement PII redactor service

**Files:**
- Create: `[apis] src/modules/console-ai/audit/redactor.service.ts`
- Test: `[apis] src/modules/console-ai/audit/redactor.service.spec.ts`

- [ ] **Step 1: Write the failing test**

`src/modules/console-ai/audit/redactor.service.spec.ts`:
```ts
import { Test } from '@nestjs/testing';
import { RedactorService } from './redactor.service';
import type { ParamHint } from '../../cdp-action-registry/types';

describe('RedactorService', () => {
  let service: RedactorService;

  beforeEach(async () => {
    const mod = await Test.createTestingModule({ providers: [RedactorService] }).compile();
    service = mod.get(RedactorService);
  });

  const hints: ParamHint[] = [
    { path: 'name', editor: 'text', pii: 'none' },
    { path: 'email', editor: 'text', pii: 'high' },
    { path: 'address.city', editor: 'text', pii: 'low' },
    { path: 'address.street', editor: 'text', pii: 'high' },
  ];

  it('preserves none-pii fields', () => {
    const out = service.redact({ name: 'VIP segment', email: 'a@b.c' }, hints);
    expect(out.name).toBe('VIP segment');
  });

  it('fully masks high-pii fields', () => {
    const out = service.redact({ name: 'x', email: 'jane.doe@example.com' }, hints);
    expect(out.email).toBe('***');
  });

  it('partial-masks low-pii fields (preserves first chars)', () => {
    const out = service.redact({ address: { city: 'Cairo', street: '12 Main St' } }, hints);
    expect(out.address.city).toBe('Cairo');
    expect(out.address.street).toBe('***');
  });

  it('handles missing nested paths gracefully', () => {
    const out = service.redact({ name: 'x' }, hints);
    expect(out.name).toBe('x');
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/console-ai/audit/redactor.service.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Write the redactor**

`src/modules/console-ai/audit/redactor.service.ts`:
```ts
import { Injectable } from '@nestjs/common';
import type { ParamHint } from '../../cdp-action-registry/types';

@Injectable()
export class RedactorService {
  redact(params: Record<string, any>, hints: ParamHint[]): Record<string, any> {
    const cloned = JSON.parse(JSON.stringify(params ?? {}));
    for (const hint of hints) {
      if (hint.pii === 'none') continue;
      const value = this.getPath(cloned, hint.path);
      if (value === undefined) continue;
      const replacement = hint.pii === 'high' ? '***' : this.partialMask(value);
      this.setPath(cloned, hint.path, replacement);
    }
    return cloned;
  }

  private partialMask(value: unknown): string {
    // 'low' = preserve nothing for street-like; for design simplicity, mask fully too.
    // Distinct from 'high' so audit consumers can tell the field WAS present but redacted.
    return '***';
  }

  private getPath(obj: any, path: string): any {
    return path.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), obj);
  }

  private setPath(obj: any, path: string, value: any): void {
    const parts = path.split('.');
    const last = parts.pop()!;
    const target = parts.reduce((acc, key) => acc?.[key], obj);
    if (target && typeof target === 'object') target[last] = value;
  }
}
```

- [ ] **Step 4: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/console-ai/audit/redactor.service.spec.ts`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/audit && git commit -m "feat(035): add PII redactor service"
```

---

### Task 9: Add at-rest encryption helper for `ConsoleAiMessage.content` / `toolCallParams`

**Files:**
- Create: `[apis] src/modules/console-ai/audit/crypto.service.ts`
- Test: `[apis] src/modules/console-ai/audit/crypto.service.spec.ts`

> Note: this uses Node's `crypto` AES-256-GCM keyed by `CONSOLE_AI_ENCRYPTION_KEY` env var (32-byte hex). Plaintext stored only for reads inside the request lifetime; persisted form is `iv:ciphertext:tag` base64.

- [ ] **Step 1: Write the test**

`src/modules/console-ai/audit/crypto.service.spec.ts`:
```ts
import { Test } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { CryptoService } from './crypto.service';

describe('CryptoService', () => {
  let service: CryptoService;
  beforeAll(() => {
    process.env.CONSOLE_AI_ENCRYPTION_KEY = 'a'.repeat(64); // 32 bytes hex
  });
  beforeEach(async () => {
    const mod = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      providers: [CryptoService],
    }).compile();
    service = mod.get(CryptoService);
  });

  it('roundtrips a string', () => {
    const cipher = service.encrypt('hello world');
    expect(cipher).not.toContain('hello');
    expect(service.decrypt(cipher)).toBe('hello world');
  });

  it('roundtrips JSON payload via encryptJson/decryptJson', () => {
    const payload = { name: 'VIP', conditions: { country: 'EG' } };
    const cipher = service.encryptJson(payload);
    expect(service.decryptJson(cipher)).toEqual(payload);
  });

  it('different ciphertexts for the same plaintext (random IV)', () => {
    const a = service.encrypt('x');
    const b = service.encrypt('x');
    expect(a).not.toBe(b);
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/console-ai/audit/crypto.service.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Write the service**

`src/modules/console-ai/audit/crypto.service.ts`:
```ts
import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ALGO = 'aes-256-gcm';
const IV_BYTES = 12;

@Injectable()
export class CryptoService implements OnModuleInit {
  private key!: Buffer;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const hex = this.config.get<string>('CONSOLE_AI_ENCRYPTION_KEY');
    if (!hex || hex.length !== 64) {
      throw new Error('CONSOLE_AI_ENCRYPTION_KEY must be a 32-byte hex string (64 chars)');
    }
    this.key = Buffer.from(hex, 'hex');
  }

  encrypt(plaintext: string): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGO, this.key, iv);
    const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return [iv.toString('base64'), ct.toString('base64'), tag.toString('base64')].join(':');
  }

  decrypt(payload: string): string {
    const [ivB64, ctB64, tagB64] = payload.split(':');
    const decipher = createDecipheriv(ALGO, this.key, Buffer.from(ivB64, 'base64'));
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
    const pt = Buffer.concat([
      decipher.update(Buffer.from(ctB64, 'base64')),
      decipher.final(),
    ]);
    return pt.toString('utf8');
  }

  encryptJson<T>(value: T): string {
    return this.encrypt(JSON.stringify(value));
  }

  decryptJson<T>(payload: string): T {
    return JSON.parse(this.decrypt(payload)) as T;
  }
}
```

- [ ] **Step 4: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/console-ai/audit/crypto.service.spec.ts`
Expected: PASS, 3 tests.

- [ ] **Step 5: Document the env var requirement**

Append to `[apis] .env.example`:
```
# Used by Feature 035 (CDP AI Copilot) to encrypt ConsoleAiMessage.content / toolCallParams
# Must be 32 bytes encoded as 64 hex chars. Generate with: openssl rand -hex 32
CONSOLE_AI_ENCRYPTION_KEY=
```

- [ ] **Step 6: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/audit/crypto.service.ts src/modules/console-ai/audit/crypto.service.spec.ts .env.example && git commit -m "feat(035): add at-rest crypto helper for console-ai messages"
```

---

### Task 10: Implement `AuditService` writing to `ConsoleAiActionAudit`

**Files:**
- Create: `[apis] src/modules/console-ai/audit/audit.service.ts`
- Test: `[apis] src/modules/console-ai/audit/audit.service.spec.ts`

- [ ] **Step 1: Write the test**

`src/modules/console-ai/audit/audit.service.spec.ts`:
```ts
import { Test } from '@nestjs/testing';
import { AuditService, type RecordInput } from './audit.service';
import { RedactorService } from './redactor.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('AuditService', () => {
  let service: AuditService;
  let prisma: { consoleAiActionAudit: { create: jest.Mock } };

  beforeEach(async () => {
    prisma = { consoleAiActionAudit: { create: jest.fn().mockResolvedValue({ id: 'audit1' }) } };
    const mod = await Test.createTestingModule({
      providers: [
        AuditService,
        RedactorService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = mod.get(AuditService);
  });

  it('writes a redacted audit row', async () => {
    const input: RecordInput = {
      organizationId: 'org1',
      userId: 'user1',
      sessionId: 'sess1',
      actionId: 'segments.create',
      verb: 'EXECUTE',
      params: { name: 'vips', email: 'a@b.c' },
      paramsHints: [
        { path: 'name', editor: 'text', pii: 'none' },
        { path: 'email', editor: 'text', pii: 'high' },
      ],
      previewSummary: 'Created VIPs',
      affectedCount: 100,
      ok: true,
      durationMs: 250,
      modelUsed: 'gemini-2.5-flash',
      entityType: 'segment',
      entityId: 'seg1',
    };
    await service.record(input);
    expect(prisma.consoleAiActionAudit.create).toHaveBeenCalledTimes(1);
    const arg = prisma.consoleAiActionAudit.create.mock.calls[0][0].data;
    expect(arg.paramsRedacted).toMatchObject({ name: 'vips', email: '***' });
    expect(arg.previewSummary).toBe('Created VIPs');
    expect(arg.entityId).toBe('seg1');
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/console-ai/audit/audit.service.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Write the service**

`src/modules/console-ai/audit/audit.service.ts`:
```ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { RedactorService } from './redactor.service';
import type { ParamHint } from '../../cdp-action-registry/types';
import type { ConsoleAiActionAuditVerb } from '@prisma/client';

export interface RecordInput {
  organizationId: string;
  userId: string;
  sessionId?: string;
  actionId: string;
  verb: ConsoleAiActionAuditVerb;
  params: Record<string, any>;
  paramsHints: ParamHint[];
  previewSummary?: string;
  affectedCount?: number;
  ok: boolean;
  errorClass?: string;
  errorMessage?: string;
  entityType?: string;
  entityId?: string;
  durationMs: number;
  modelUsed?: string;
}

@Injectable()
export class AuditService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redactor: RedactorService,
  ) {}

  async record(input: RecordInput): Promise<void> {
    await this.prisma.consoleAiActionAudit.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId,
        sessionId: input.sessionId,
        actionId: input.actionId,
        verb: input.verb,
        paramsRedacted: this.redactor.redact(input.params, input.paramsHints),
        previewSummary: input.previewSummary,
        affectedCount: input.affectedCount,
        ok: input.ok,
        errorClass: input.errorClass,
        errorMessage: input.errorMessage,
        entityType: input.entityType,
        entityId: input.entityId,
        durationMs: input.durationMs,
        modelUsed: input.modelUsed,
      },
    });
  }
}
```

- [ ] **Step 4: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/console-ai/audit/audit.service.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/audit/audit.service* && git commit -m "feat(035): add AuditService"
```

---

### Task 11: Add right-to-erasure scrub for audit rows when a profile is deleted

**Files:**
- Create: `[apis] src/modules/console-ai/audit/audit-scrub.service.ts`
- Modify: `[apis] src/modules/cdp/cdp-profiles/profiles.service.ts` (emit `cdp.profile.deleted` event after delete)
- Test: `[apis] src/modules/console-ai/audit/audit-scrub.service.spec.ts`

- [ ] **Step 1: Write the test**

`src/modules/console-ai/audit/audit-scrub.service.spec.ts`:
```ts
import { Test } from '@nestjs/testing';
import { AuditScrubService } from './audit-scrub.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('AuditScrubService', () => {
  let service: AuditScrubService;
  let prisma: { consoleAiActionAudit: { updateMany: jest.Mock } };

  beforeEach(async () => {
    prisma = { consoleAiActionAudit: { updateMany: jest.fn().mockResolvedValue({ count: 3 }) } };
    const mod = await Test.createTestingModule({
      providers: [AuditScrubService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = mod.get(AuditScrubService);
  });

  it('scrubs paramsRedacted and previewSummary for matching entity', async () => {
    await service.onProfileDeleted({ profileId: 'p1', organizationId: 'org1' });
    expect(prisma.consoleAiActionAudit.updateMany).toHaveBeenCalledWith({
      where: { entityType: 'profile', entityId: 'p1', organizationId: 'org1' },
      data: { paramsRedacted: {}, previewSummary: null },
    });
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/console-ai/audit/audit-scrub.service.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Write the service**

`src/modules/console-ai/audit/audit-scrub.service.ts`:
```ts
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '../../../prisma/prisma.service';

export interface ProfileDeletedEvent {
  profileId: string;
  organizationId: string;
}

@Injectable()
export class AuditScrubService {
  constructor(private readonly prisma: PrismaService) {}

  @OnEvent('cdp.profile.deleted')
  async onProfileDeleted(event: ProfileDeletedEvent): Promise<void> {
    await this.prisma.consoleAiActionAudit.updateMany({
      where: {
        entityType: 'profile',
        entityId: event.profileId,
        organizationId: event.organizationId,
      },
      data: { paramsRedacted: {}, previewSummary: null },
    });
  }
}
```

- [ ] **Step 4: Emit the event from `ProfilesService.delete()`**

In `src/modules/cdp/cdp-profiles/profiles.service.ts`:
1. Add `EventEmitter2` to constructor (if not already present): `import { EventEmitter2 } from '@nestjs/event-emitter'; constructor(..., private readonly eventEmitter: EventEmitter2) {}`
2. After the delete operation in the `delete()` method, add:
```ts
this.eventEmitter.emit('cdp.profile.deleted', { profileId: id, organizationId: orgId });
```

(Match the existing param names in the service.)

- [ ] **Step 5: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/console-ai/audit/audit-scrub.service.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/audit/audit-scrub.service* src/modules/cdp/cdp-profiles/profiles.service.ts && git commit -m "feat(035): scrub console-ai audit rows on profile deletion"
```

---

## Phase 3 — First action end-to-end (`segments.create`)

This phase implements the canonical action recipe. Subsequent action tasks (Phases 6–10) follow exactly the same pattern: write test → run → write action → run → commit.

### Task 12: Define `segments.create` action

**Files:**
- Create: `[apis] src/modules/cdp-action-registry/catalog/segments/create.action.ts`
- Modify: `[apis] src/modules/cdp-action-registry/catalog/segments/index.ts`
- Test: `[apis] src/modules/cdp-action-registry/catalog/segments/create.action.spec.ts`

- [ ] **Step 1: Write the failing test**

`src/modules/cdp-action-registry/catalog/segments/create.action.spec.ts`:
```ts
import { createSegmentAction } from './create.action';

describe('segments.create action', () => {
  it('has the correct id and metadata', () => {
    expect(createSegmentAction.id).toBe('segments.create');
    expect(createSegmentAction.domain).toBe('segments');
    expect(createSegmentAction.verb).toBe('create');
    expect(createSegmentAction.mutating).toBe(true);
    expect(createSegmentAction.destructive).toBe(false);
  });

  it('paramsSchema accepts a valid payload', () => {
    const result = createSegmentAction.paramsSchema.safeParse({
      name: 'VIPs EU',
      conditions: { type: 'condition', parameterValues: {} },
      activate: true,
    });
    expect(result.success).toBe(true);
  });

  it('paramsSchema rejects empty name', () => {
    const result = createSegmentAction.paramsSchema.safeParse({ name: '', conditions: {} });
    expect(result.success).toBe(false);
  });

  it('has at least one few-shot example', () => {
    expect(createSegmentAction.fewShotExamples.length).toBeGreaterThanOrEqual(1);
  });

  it('has console hints with paramsHints and curatedPrompts', () => {
    expect(createSegmentAction.console).toBeDefined();
    expect(createSegmentAction.console!.paramsHints.length).toBeGreaterThan(0);
    expect(createSegmentAction.console!.curatedPrompts.length).toBeGreaterThan(0);
  });

  it('has chatbot hints with subToolToggleKey', () => {
    expect(createSegmentAction.chatbot?.subToolToggleKey).toBe('segment_create');
  });

  it('preview() returns a summary with the segment name and match count', async () => {
    const ctx: any = {
      organizationId: 'org1',
      userId: 'user1',
      cdp: {
        segments: { previewMatch: jest.fn().mockResolvedValue(847) },
      },
    };
    const out = await createSegmentAction.console!.preview(
      { name: 'VIPs EU', conditions: {} as any, activate: true },
      ctx,
    );
    expect(out.summary).toContain('VIPs EU');
    expect(out.summary).toContain('847');
    expect(out.affectedCount).toBe(847);
  });

  it('execute() calls SegmentsService.create with the right shape', async () => {
    const create = jest.fn().mockResolvedValue({ id: 'seg1', name: 'VIPs EU' });
    const ctx: any = {
      organizationId: 'org1',
      userId: 'user1',
      cdp: { segments: { create } },
    };
    const result = await createSegmentAction.execute(
      { name: 'VIPs EU', conditions: {} as any, activate: true },
      ctx,
    );
    expect(create).toHaveBeenCalled();
    expect(result.ok).toBe(true);
    expect(result.auditPayload).toMatchObject({ id: 'seg1', name: 'VIPs EU' });
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/catalog/segments/create.action.spec.ts`
Expected: FAIL with module-not-found.

- [ ] **Step 3: Write the action**

`src/modules/cdp-action-registry/catalog/segments/create.action.ts`:
```ts
import { z } from 'zod';
import type { CdpAction } from '../../types';

const SegmentConditionTreeSchema = z.object({
  type: z.string().optional(),
  parameterValues: z.record(z.any()).optional(),
}).passthrough();

export const CreateSegmentParamsSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().optional(),
  conditions: SegmentConditionTreeSchema,
  activate: z.boolean().default(true),
});

export type CreateSegmentParams = z.infer<typeof CreateSegmentParamsSchema>;

export const createSegmentAction: CdpAction<CreateSegmentParams> = {
  id: 'segments.create',
  domain: 'segments',
  verb: 'create',
  mutating: true,
  destructive: false,
  i18nKey: 'console-ai.actions.segments.create',
  llmDescription:
    'Create a new audience segment from a condition tree. Persisted, usable by ' +
    'campaigns. Use when the user wants to define a reusable audience by ' +
    'characteristics or behaviors. Do NOT use for ad-hoc one-time profile ' +
    'lookups (use profiles.search instead).',
  paramsSchema: CreateSegmentParamsSchema,
  systemPromptFragment:
    'When matching to this action, infer name from intent if not stated; ' +
    'always reflect the natural-language conditions back in the preview.',
  fewShotExamples: [
    {
      userInput: 'create a segment of VIP customers in EU who haven\'t opened email in 30 days',
      parsedAction: {
        id: 'segments.create',
        params: {
          name: 'VIPs EU inactive 30d',
          conditions: { type: 'profilePropertyCondition', parameterValues: {} },
          activate: true,
        },
      },
    },
    {
      userInput: 'make a new audience: cart abandoners last 7 days',
      parsedAction: {
        id: 'segments.create',
        params: {
          name: 'Cart abandoners 7d',
          conditions: { type: 'eventCondition', parameterValues: {} },
          activate: true,
        },
      },
    },
  ],
  requiredPermission: 'cdp.segments.create',
  execute: async (params, ctx) => {
    const seg = await (ctx.cdp.segments as any).create({
      name: params.name,
      description: params.description,
      conditions: params.conditions,
      active: params.activate,
      organizationId: ctx.organizationId,
      ownerId: ctx.userId,
    });
    return {
      ok: true,
      data: seg,
      auditPayload: { id: seg.id, name: seg.name },
    };
  },
  console: {
    paramsHints: [
      { path: 'conditions', editor: 'segment-rule-builder', pii: 'low' },
      { path: 'name', editor: 'text', pii: 'none', placeholderI18nKey: 'console-ai.hints.segment.name' },
      { path: 'description', editor: 'text', pii: 'none' },
      { path: 'activate', editor: 'toggle', pii: 'none', defaultValue: true },
    ],
    curatedPrompts: [
      { i18nKey: 'console-ai.examples.segments.create.vip-eu' },
      { i18nKey: 'console-ai.examples.segments.create.cart-abandoners' },
      { i18nKey: 'console-ai.examples.segments.create.inactive-90d' },
      { i18nKey: 'console-ai.examples.segments.create.high-value' },
      { i18nKey: 'console-ai.examples.segments.create.first-purchase-30d' },
    ],
    preview: async (params, ctx) => {
      const matchCount: number = await (ctx.cdp.segments as any).previewMatch(
        params.conditions,
        ctx.organizationId,
      );
      return {
        summary: `Create segment "${params.name}" matching ${matchCount} profiles`,
        affectedCount: matchCount,
        diff: { name: params.name, activate: params.activate },
        warnings: matchCount === 0 ? ['No profiles match these conditions'] : undefined,
      };
    },
    pageContextHooks: ['/cdp/segments', '/cdp/segments/new'],
  },
  chatbot: { subToolToggleKey: 'segment_create' },
};
```

- [ ] **Step 4: Register in domain index**

`src/modules/cdp-action-registry/catalog/segments/index.ts`:
```ts
import type { CdpAction } from '../../types';
import { createSegmentAction } from './create.action';

export const SEGMENTS_ACTIONS: CdpAction[] = [createSegmentAction];
```

- [ ] **Step 5: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/catalog/segments/create.action.spec.ts`
Expected: PASS, 8 tests.

- [ ] **Step 6: Commit**

```bash
cd botbat-apis && git add src/modules/cdp-action-registry/catalog/segments && git commit -m "feat(035): add segments.create action (canonical recipe)"
```

---

### Task 13: Add a registry-level contract test that asserts every action conforms

**Files:**
- Create: `[apis] src/modules/cdp-action-registry/catalog/contract.spec.ts`

- [ ] **Step 1: Write the contract test**

`src/modules/cdp-action-registry/catalog/contract.spec.ts`:
```ts
import { ALL_ACTIONS } from './index';

describe('action catalog contract', () => {
  it.each(ALL_ACTIONS.map(a => [a.id, a]))(
    '%s: has all required core fields',
    (_id, action) => {
      expect(action.id).toMatch(/^[a-z]+\.[a-z_]+$/);
      expect(['profiles', 'segments', 'events', 'labels', 'lists']).toContain(action.domain);
      expect(['read', 'create', 'update', 'delete', 'analyze']).toContain(action.verb);
      expect(typeof action.mutating).toBe('boolean');
      expect(typeof action.destructive).toBe('boolean');
      expect(action.i18nKey).toMatch(/^console-ai\./);
      expect(action.llmDescription.length).toBeGreaterThan(20);
      expect(action.paramsSchema).toBeDefined();
      expect(action.fewShotExamples.length).toBeGreaterThanOrEqual(1);
      expect(action.requiredPermission).toMatch(/^cdp\./);
      expect(typeof action.execute).toBe('function');
    },
  );

  it.each(ALL_ACTIONS.filter(a => a.console).map(a => [a.id, a]))(
    '%s: console hints are well-formed',
    (_id, action) => {
      expect(action.console!.paramsHints.length).toBeGreaterThan(0);
      expect(action.console!.curatedPrompts.length).toBeGreaterThan(0);
      for (const hint of action.console!.paramsHints) {
        expect(hint.path).toBeTruthy();
        expect(['none', 'low', 'high']).toContain(hint.pii);
      }
      expect(typeof action.console!.preview).toBe('function');
    },
  );

  it('action ids are unique', () => {
    const ids = ALL_ACTIONS.map(a => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
```

- [ ] **Step 2: Run, expect pass (segments.create already conforms)**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/catalog/contract.spec.ts`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
cd botbat-apis && git add src/modules/cdp-action-registry/catalog/contract.spec.ts && git commit -m "test(035): add catalog contract test"
```

---

### Task 14: Add EN locale entries for `segments.create` (label, hints, curated prompts)

**Files:**
- Create: `[console] public/locales/en/console-ai.json`
- Create: `[console] public/locales/ar/console-ai.json`

- [ ] **Step 1: Create EN locale file**

`public/locales/en/console-ai.json`:
```json
{
  "panel": {
    "title": "CDP Copilot",
    "placeholder": "Ask about your customers...",
    "browseTemplates": "Browse templates",
    "loading": "Thinking...",
    "errorAiUnavailable": "AI service unavailable — please try again in a moment.",
    "errorPermission": "You don't have permission to {{action}}.",
    "errorUnclear": "I had trouble with the {{field}} value — could you rephrase?"
  },
  "preview": {
    "confirm": "Confirm",
    "cancel": "Cancel",
    "edit": "Edit",
    "matchCount": "{{count}} profiles match",
    "destructiveTypeName": "Type the {{entityType}} name to confirm:"
  },
  "actions": {
    "segments.create": "Create segment"
  },
  "hints": {
    "segment": {
      "name": "Segment name (e.g., VIPs EU)"
    }
  },
  "examples": {
    "segments": {
      "create": {
        "vip-eu": "Create a segment of VIPs in EU inactive 30 days",
        "cart-abandoners": "Create a segment of cart abandoners from the last 7 days",
        "inactive-90d": "Create a segment of customers inactive for 90 days",
        "high-value": "Create a segment of high-value customers (LTV > $500)",
        "first-purchase-30d": "Create a segment of customers who made their first purchase in last 30 days"
      }
    }
  }
}
```

- [ ] **Step 2: Create AR locale file**

`public/locales/ar/console-ai.json`:
```json
{
  "panel": {
    "title": "مساعد بيانات العملاء",
    "placeholder": "اسأل عن عملائك...",
    "browseTemplates": "تصفح القوالب",
    "loading": "جارٍ التفكير...",
    "errorAiUnavailable": "خدمة الذكاء الاصطناعي غير متاحة — يرجى المحاولة بعد قليل.",
    "errorPermission": "ليس لديك صلاحية لـ {{action}}.",
    "errorUnclear": "واجهت صعوبة في قيمة {{field}} — هل يمكنك إعادة الصياغة؟"
  },
  "preview": {
    "confirm": "تأكيد",
    "cancel": "إلغاء",
    "edit": "تعديل",
    "matchCount": "{{count}} عميل مطابق",
    "destructiveTypeName": "اكتب اسم {{entityType}} للتأكيد:"
  },
  "actions": {
    "segments.create": "إنشاء شريحة"
  },
  "hints": {
    "segment": {
      "name": "اسم الشريحة (مثال: عملاء مميزون أوروبا)"
    }
  },
  "examples": {
    "segments": {
      "create": {
        "vip-eu": "أنشئ شريحة من العملاء المميزين في أوروبا غير النشطين منذ 30 يومًا",
        "cart-abandoners": "أنشئ شريحة من تاركي عربات التسوق خلال آخر 7 أيام",
        "inactive-90d": "أنشئ شريحة من العملاء غير النشطين منذ 90 يومًا",
        "high-value": "أنشئ شريحة من العملاء ذوي القيمة العالية (LTV > $500)",
        "first-purchase-30d": "أنشئ شريحة من العملاء الذين أجروا أول عملية شراء في آخر 30 يومًا"
      }
    }
  }
}
```

- [ ] **Step 3: Commit**

```bash
cd botbat-console && git add public/locales/en/console-ai.json public/locales/ar/console-ai.json && git commit -m "feat(035): add console-ai locale namespace (EN + AR)"
```

---

### Task 15: Wire `cdp-action-registry` to use `cdp/*` services for `ActionCtx.cdp`

**Files:**
- Create: `[apis] src/modules/cdp-action-registry/action-ctx-builder.service.ts`
- Test: `[apis] src/modules/cdp-action-registry/action-ctx-builder.service.spec.ts`
- Modify: `[apis] src/modules/cdp-action-registry/cdp-action-registry.module.ts`

- [ ] **Step 1: Write the test**

`src/modules/cdp-action-registry/action-ctx-builder.service.spec.ts`:
```ts
import { Test } from '@nestjs/testing';
import { ActionCtxBuilderService } from './action-ctx-builder.service';
import { ProfilesService } from '../cdp/cdp-profiles/profiles.service';
import { SegmentsService } from '../cdp/cdp-segments/segmentation.service';
import { EventsService } from '../cdp/cdp-events/events.service';
import { LabelsService } from '../cdp/cdp-labels/labels.service';
import { ListsService } from '../cdp/cdp-lists/lists.service';
import { IdentityResolutionService } from '../cdp/cdp-identity/identity-resolution.service';

describe('ActionCtxBuilderService', () => {
  it('builds an ActionCtx with all CDP services bound', async () => {
    const stubs = {
      profiles: { __k: 'p' },
      segments: { __k: 's' },
      events: { __k: 'e' },
      labels: { __k: 'l' },
      lists: { __k: 'li' },
      identity: { __k: 'i' },
    };
    const mod = await Test.createTestingModule({
      providers: [
        ActionCtxBuilderService,
        { provide: ProfilesService, useValue: stubs.profiles },
        { provide: SegmentsService, useValue: stubs.segments },
        { provide: EventsService, useValue: stubs.events },
        { provide: LabelsService, useValue: stubs.labels },
        { provide: ListsService, useValue: stubs.lists },
        { provide: IdentityResolutionService, useValue: stubs.identity },
      ],
    }).compile();
    const builder = mod.get(ActionCtxBuilderService);
    const ctx = builder.build({ organizationId: 'org1', userId: 'u1', userPermissions: [] });
    expect(ctx.cdp.profiles).toBe(stubs.profiles);
    expect(ctx.cdp.segments).toBe(stubs.segments);
    expect(ctx.cdp.events).toBe(stubs.events);
    expect(ctx.cdp.labels).toBe(stubs.labels);
    expect(ctx.cdp.lists).toBe(stubs.lists);
    expect(ctx.cdp.identity).toBe(stubs.identity);
    expect(ctx.organizationId).toBe('org1');
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/action-ctx-builder.service.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Write the service**

`src/modules/cdp-action-registry/action-ctx-builder.service.ts`:
```ts
import { Injectable } from '@nestjs/common';
import { ProfilesService } from '../cdp/cdp-profiles/profiles.service';
import { SegmentsService } from '../cdp/cdp-segments/segmentation.service';
import { EventsService } from '../cdp/cdp-events/events.service';
import { LabelsService } from '../cdp/cdp-labels/labels.service';
import { ListsService } from '../cdp/cdp-lists/lists.service';
import { IdentityResolutionService } from '../cdp/cdp-identity/identity-resolution.service';
import type { ActionCtx } from './types';

export interface CtxBuildInput {
  organizationId: string;
  userId: string;
  userPermissions: string[];
}

@Injectable()
export class ActionCtxBuilderService {
  constructor(
    private readonly profiles: ProfilesService,
    private readonly segments: SegmentsService,
    private readonly events: EventsService,
    private readonly labels: LabelsService,
    private readonly lists: ListsService,
    private readonly identity: IdentityResolutionService,
  ) {}

  build(input: CtxBuildInput): ActionCtx {
    return {
      organizationId: input.organizationId,
      userId: input.userId,
      userPermissions: input.userPermissions,
      cdp: {
        profiles: this.profiles,
        segments: this.segments,
        events: this.events,
        labels: this.labels,
        lists: this.lists,
        identity: this.identity,
      },
    };
  }
}
```

- [ ] **Step 4: Wire into module**

In `src/modules/cdp-action-registry/cdp-action-registry.module.ts`:
```ts
import { Module } from '@nestjs/common';
import { CdpModule } from '../cdp/cdp.module';
import { ActionRegistryService } from './action-registry.service';
import { ActionCtxBuilderService } from './action-ctx-builder.service';
import { ALL_ACTIONS } from './catalog';

@Module({
  imports: [CdpModule],
  providers: [
    { provide: 'ALL_ACTIONS', useValue: ALL_ACTIONS },
    ActionRegistryService,
    ActionCtxBuilderService,
  ],
  exports: [ActionRegistryService, ActionCtxBuilderService],
})
export class CdpActionRegistryModule {}
```

> If `CdpModule` doesn't currently export `ProfilesService`/`SegmentsService`/etc., add them to its `exports: [...]`. Verify via `grep -E "exports" src/modules/cdp/cdp.module.ts`.

- [ ] **Step 5: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/cdp-action-registry/action-ctx-builder.service.spec.ts && yarn build`
Expected: PASS, build succeeds.

- [ ] **Step 6: Commit**

```bash
cd botbat-apis && git add src/modules/cdp-action-registry/action-ctx-builder.service* src/modules/cdp-action-registry/cdp-action-registry.module.ts src/modules/cdp/cdp.module.ts && git commit -m "feat(035): wire CDP services into ActionCtxBuilder"
```

---

### Task 16: End-to-end smoke test — `segments.create` action runs through registry

**Files:**
- Create: `[apis] test/console-ai/segments-create.e2e-spec.ts`

- [ ] **Step 1: Write the smoke test**

`test/console-ai/segments-create.e2e-spec.ts`:
```ts
import { Test, TestingModule } from '@nestjs/testing';
import { ActionRegistryService } from '../../src/modules/cdp-action-registry/action-registry.service';
import { ActionCtxBuilderService } from '../../src/modules/cdp-action-registry/action-ctx-builder.service';
import { CdpActionRegistryModule } from '../../src/modules/cdp-action-registry/cdp-action-registry.module';

describe('segments.create — end-to-end through registry', () => {
  let registry: ActionRegistryService;
  let ctxBuilder: ActionCtxBuilderService;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [CdpActionRegistryModule],
    })
      .overrideProvider('SegmentsService')
      .useValue({
        create: jest.fn().mockResolvedValue({ id: 'seg42', name: 'VIPs EU' }),
        previewMatch: jest.fn().mockResolvedValue(847),
      })
      .compile();
    registry = moduleRef.get(ActionRegistryService);
    ctxBuilder = moduleRef.get(ActionCtxBuilderService);
  });

  it('preview then execute the canonical action', async () => {
    const action = registry.get('segments.create')!;
    const ctx = ctxBuilder.build({ organizationId: 'org1', userId: 'u1', userPermissions: ['cdp.segments.create'] });
    const params = { name: 'VIPs EU', conditions: {} as any, activate: true };

    const preview = await action.console!.preview(params, ctx);
    expect(preview.affectedCount).toBe(847);

    const result = await action.execute(params, ctx);
    expect(result.ok).toBe(true);
    expect(result.auditPayload).toMatchObject({ id: 'seg42', name: 'VIPs EU' });
  });
});
```

- [ ] **Step 2: Run, expect pass**

Run: `cd botbat-apis && yarn test:e2e --testPathPattern=segments-create`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
cd botbat-apis && git add test/console-ai/segments-create.e2e-spec.ts && git commit -m "test(035): e2e smoke test segments.create through registry"
```

---

## Phase 4 — console-ai orchestrator + controller

### Task 17: Create `console-ai` module skeleton

**Files:**
- Create: `[apis] src/modules/console-ai/console-ai.module.ts`
- Create: `[apis] src/modules/console-ai/index.ts`
- Modify: `[apis] src/app.module.ts`

- [ ] **Step 1: Write the module file**

`src/modules/console-ai/console-ai.module.ts`:
```ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CdpActionRegistryModule } from '../cdp-action-registry';
import { AiIntegrationModule } from '../ai-integration/ai-integration.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditService } from './audit/audit.service';
import { AuditScrubService } from './audit/audit-scrub.service';
import { RedactorService } from './audit/redactor.service';
import { CryptoService } from './audit/crypto.service';

@Module({
  imports: [ConfigModule, CdpActionRegistryModule, AiIntegrationModule, PrismaModule],
  providers: [AuditService, AuditScrubService, RedactorService, CryptoService],
  exports: [],
})
export class ConsoleAiModule {}
```

- [ ] **Step 2: Barrel export**

`src/modules/console-ai/index.ts`:
```ts
export * from './console-ai.module';
```

- [ ] **Step 3: Wire in AppModule**

In `src/app.module.ts` `imports: [...]`:
```ts
import { ConsoleAiModule } from './modules/console-ai';
// ...
imports: [
  // ... existing
  ConsoleAiModule,
]
```

- [ ] **Step 4: Build to confirm**

Run: `cd botbat-apis && yarn build`
Expected: succeeds.

- [ ] **Step 5: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/console-ai.module.ts src/modules/console-ai/index.ts src/app.module.ts && git commit -m "feat(035): scaffold console-ai module"
```

---

### Task 18: Implement `SessionService` (CRUD on `ConsoleAiSession` + `ConsoleAiMessage`)

**Files:**
- Create: `[apis] src/modules/console-ai/session/session.service.ts`
- Test: `[apis] src/modules/console-ai/session/session.service.spec.ts`
- Modify: `[apis] src/modules/console-ai/console-ai.module.ts`

- [ ] **Step 1: Write the test**

`src/modules/console-ai/session/session.service.spec.ts`:
```ts
import { Test } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { SessionService } from './session.service';
import { CryptoService } from '../audit/crypto.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('SessionService', () => {
  let service: SessionService;
  let prisma: any;
  let crypto: { encrypt: jest.Mock; decrypt: jest.Mock; encryptJson: jest.Mock; decryptJson: jest.Mock };

  beforeAll(() => { process.env.CONSOLE_AI_ENCRYPTION_KEY = 'a'.repeat(64); });
  beforeEach(async () => {
    prisma = {
      consoleAiSession: { create: jest.fn().mockResolvedValue({ id: 's1' }), findUnique: jest.fn() },
      consoleAiMessage: { create: jest.fn().mockResolvedValue({ id: 'm1' }), findMany: jest.fn().mockResolvedValue([]) },
    };
    crypto = {
      encrypt: jest.fn(s => `enc(${s})`),
      decrypt: jest.fn(s => s.replace(/^enc\((.*)\)$/, '$1')),
      encryptJson: jest.fn(v => `encJson(${JSON.stringify(v)})`),
      decryptJson: jest.fn(s => JSON.parse(s.replace(/^encJson\((.*)\)$/, '$1'))),
    };
    const mod = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      providers: [
        SessionService,
        { provide: PrismaService, useValue: prisma },
        { provide: CryptoService, useValue: crypto },
      ],
    }).compile();
    service = mod.get(SessionService);
  });

  it('startSession creates a row', async () => {
    const s = await service.startSession({ organizationId: 'o1', userId: 'u1', pageContextStart: '/cdp/segments' });
    expect(s.id).toBe('s1');
    expect(prisma.consoleAiSession.create).toHaveBeenCalled();
  });

  it('appendUserMessage encrypts content', async () => {
    await service.appendUserMessage({ sessionId: 's1', content: 'hello' });
    expect(crypto.encrypt).toHaveBeenCalledWith('hello');
    const arg = prisma.consoleAiMessage.create.mock.calls[0][0].data;
    expect(arg.content).toBe('enc(hello)');
    expect(arg.role).toBe('USER');
  });

  it('appendAssistantToolCall stores encrypted toolCallParams', async () => {
    await service.appendAssistantToolCall({
      sessionId: 's1', toolCallActionId: 'segments.create', toolCallParams: { name: 'x' },
      inputTokens: 10, outputTokens: 5,
    });
    const arg = prisma.consoleAiMessage.create.mock.calls[0][0].data;
    expect(arg.role).toBe('ASSISTANT');
    expect(arg.toolCallActionId).toBe('segments.create');
    expect(arg.toolCallParams).toBe('encJson({"name":"x"})');
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/console-ai/session/session.service.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Write the service**

`src/modules/console-ai/session/session.service.ts`:
```ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CryptoService } from '../audit/crypto.service';

export interface StartSessionInput {
  organizationId: string;
  userId: string;
  pageContextStart?: string;
}

export interface AppendUserMessageInput {
  sessionId: string;
  content: string;
}

export interface AppendAssistantToolCallInput {
  sessionId: string;
  toolCallActionId: string;
  toolCallParams: Record<string, any>;
  inputTokens?: number;
  outputTokens?: number;
}

export interface AppendAssistantTextInput {
  sessionId: string;
  content: string;
  inputTokens?: number;
  outputTokens?: number;
}

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
  ) {}

  async startSession(input: StartSessionInput) {
    return this.prisma.consoleAiSession.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId,
        pageContextStart: input.pageContextStart,
      },
    });
  }

  async appendUserMessage(input: AppendUserMessageInput) {
    return this.prisma.consoleAiMessage.create({
      data: {
        sessionId: input.sessionId,
        role: 'USER',
        content: this.crypto.encrypt(input.content),
      },
    });
  }

  async appendAssistantText(input: AppendAssistantTextInput) {
    return this.prisma.consoleAiMessage.create({
      data: {
        sessionId: input.sessionId,
        role: 'ASSISTANT',
        content: this.crypto.encrypt(input.content),
        inputTokens: input.inputTokens,
        outputTokens: input.outputTokens,
      },
    });
  }

  async appendAssistantToolCall(input: AppendAssistantToolCallInput) {
    return this.prisma.consoleAiMessage.create({
      data: {
        sessionId: input.sessionId,
        role: 'ASSISTANT',
        content: this.crypto.encrypt(`[tool_call:${input.toolCallActionId}]`),
        toolCallActionId: input.toolCallActionId,
        toolCallParams: this.crypto.encryptJson(input.toolCallParams),
        inputTokens: input.inputTokens,
        outputTokens: input.outputTokens,
      },
    });
  }

  async getHistory(sessionId: string, limit = 50): Promise<Array<{ role: 'USER' | 'ASSISTANT'; content: string }>> {
    const rows = await this.prisma.consoleAiMessage.findMany({
      where: { sessionId, role: { in: ['USER', 'ASSISTANT'] } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.reverse().map(row => ({
      role: row.role as 'USER' | 'ASSISTANT',
      content: this.crypto.decrypt(row.content),
    }));
  }
}
```

- [ ] **Step 4: Add `SessionService` to module providers**

In `console-ai.module.ts`, add `SessionService` to `providers: [...]` and `exports: [...]`.

- [ ] **Step 5: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/console-ai/session/session.service.spec.ts`
Expected: PASS, 3 tests.

- [ ] **Step 6: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/session src/modules/console-ai/console-ai.module.ts && git commit -m "feat(035): add SessionService for console-ai"
```

---

### Task 19: Implement `PreviewTokenService` (HMAC-signed previewToken)

**Files:**
- Create: `[apis] src/modules/console-ai/orchestrator/preview-token.service.ts`
- Test: `[apis] src/modules/console-ai/orchestrator/preview-token.service.spec.ts`

- [ ] **Step 1: Write the test**

`src/modules/console-ai/orchestrator/preview-token.service.spec.ts`:
```ts
import { Test } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { PreviewTokenService } from './preview-token.service';

describe('PreviewTokenService', () => {
  let service: PreviewTokenService;
  beforeAll(() => { process.env.CONSOLE_AI_PREVIEW_TOKEN_SECRET = 'unit-secret'; });
  beforeEach(async () => {
    const mod = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      providers: [PreviewTokenService],
    }).compile();
    service = mod.get(PreviewTokenService);
  });

  it('signs and verifies a token', () => {
    const token = service.sign({ sessionId: 's1', actionId: 'segments.create', params: { name: 'x' } });
    const result = service.verify(token, { sessionId: 's1', actionId: 'segments.create', params: { name: 'x' } });
    expect(result.valid).toBe(true);
  });

  it('rejects tampered params', () => {
    const token = service.sign({ sessionId: 's1', actionId: 'segments.create', params: { name: 'x' } });
    const result = service.verify(token, { sessionId: 's1', actionId: 'segments.create', params: { name: 'TAMPERED' } });
    expect(result.valid).toBe(false);
    expect(result.reason).toBe('tampered');
  });

  it('rejects expired tokens', () => {
    const token = service.sign({ sessionId: 's1', actionId: 'segments.create', params: { name: 'x' } }, -1000);
    const result = service.verify(token, { sessionId: 's1', actionId: 'segments.create', params: { name: 'x' } });
    expect(result.valid).toBe(false);
    expect(result.reason).toBe('expired');
  });

  it('binds destructive typed name into the payload', () => {
    const token = service.sign({
      sessionId: 's1', actionId: 'segments.delete',
      params: { id: 'seg1' }, destructiveTypedName: 'VIPs EU',
    });
    const ok = service.verify(token, {
      sessionId: 's1', actionId: 'segments.delete',
      params: { id: 'seg1' }, destructiveTypedName: 'VIPs EU',
    });
    expect(ok.valid).toBe(true);
    const wrong = service.verify(token, {
      sessionId: 's1', actionId: 'segments.delete',
      params: { id: 'seg1' }, destructiveTypedName: 'wrong',
    });
    expect(wrong.valid).toBe(false);
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/console-ai/orchestrator/preview-token.service.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Write the service**

`src/modules/console-ai/orchestrator/preview-token.service.ts`:
```ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

export interface PreviewTokenPayload {
  sessionId: string;
  actionId: string;
  params: Record<string, any>;
  destructiveTypedName?: string;
}

export type VerifyResult =
  | { valid: true }
  | { valid: false; reason: 'expired' | 'tampered' | 'malformed' };

const DEFAULT_TTL_MS = 5 * 60 * 1000;

@Injectable()
export class PreviewTokenService {
  constructor(private readonly config: ConfigService) {}

  sign(payload: PreviewTokenPayload, ttlMs: number = DEFAULT_TTL_MS): string {
    const expiresAt = Date.now() + ttlMs;
    const canonical = this.canonicalize({ ...payload, expiresAt });
    const sig = this.hmac(canonical);
    return Buffer.from(JSON.stringify({ canonical, sig }), 'utf8').toString('base64');
  }

  verify(token: string, payload: PreviewTokenPayload): VerifyResult {
    let parsed: { canonical: string; sig: string };
    try {
      parsed = JSON.parse(Buffer.from(token, 'base64').toString('utf8'));
    } catch {
      return { valid: false, reason: 'malformed' };
    }
    const expected = this.hmac(parsed.canonical);
    const a = Buffer.from(parsed.sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return { valid: false, reason: 'tampered' };
    }
    const canonicalNow = this.canonicalize({ ...payload, expiresAt: 0 });
    const canonicalParsed = parsed.canonical.replace(/"expiresAt":\d+/, '"expiresAt":0');
    if (canonicalNow !== canonicalParsed) {
      return { valid: false, reason: 'tampered' };
    }
    const expMatch = parsed.canonical.match(/"expiresAt":(\d+)/);
    if (!expMatch) return { valid: false, reason: 'malformed' };
    if (Date.now() > parseInt(expMatch[1], 10)) {
      return { valid: false, reason: 'expired' };
    }
    return { valid: true };
  }

  private canonicalize(p: PreviewTokenPayload & { expiresAt: number }): string {
    return JSON.stringify({
      sessionId: p.sessionId,
      actionId: p.actionId,
      params: this.sortKeys(p.params),
      destructiveTypedName: p.destructiveTypedName ?? null,
      expiresAt: p.expiresAt,
    });
  }

  private sortKeys(value: any): any {
    if (Array.isArray(value)) return value.map(v => this.sortKeys(v));
    if (value && typeof value === 'object') {
      const sorted: Record<string, any> = {};
      for (const k of Object.keys(value).sort()) sorted[k] = this.sortKeys(value[k]);
      return sorted;
    }
    return value;
  }

  private hmac(input: string): string {
    const secret = this.config.get<string>('CONSOLE_AI_PREVIEW_TOKEN_SECRET') ?? '';
    if (!secret) throw new Error('CONSOLE_AI_PREVIEW_TOKEN_SECRET not set');
    return createHmac('sha256', secret).update(input).digest('hex');
  }
}
```

- [ ] **Step 4: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/console-ai/orchestrator/preview-token.service.spec.ts`
Expected: PASS, 4 tests.

- [ ] **Step 5: Add to module providers and document env var**

Add `PreviewTokenService` to `console-ai.module.ts` providers/exports. Append to `.env.example`:
```
# HMAC secret for previewToken — separate from encryption key
CONSOLE_AI_PREVIEW_TOKEN_SECRET=
```

- [ ] **Step 6: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/orchestrator/preview-token.service* src/modules/console-ai/console-ai.module.ts .env.example && git commit -m "feat(035): add PreviewTokenService HMAC sign/verify"
```

---

### Task 20: Implement `PromptAssemblerService`

**Files:**
- Create: `[apis] src/modules/console-ai/orchestrator/prompt-assembler.service.ts`
- Test: `[apis] src/modules/console-ai/orchestrator/prompt-assembler.service.spec.ts`

- [ ] **Step 1: Write the test**

```ts
// src/modules/console-ai/orchestrator/prompt-assembler.service.spec.ts
import { Test } from '@nestjs/testing';
import { z } from 'zod';
import { PromptAssemblerService } from './prompt-assembler.service';
import type { CdpAction } from '../../cdp-action-registry/types';

const action: CdpAction = {
  id: 'segments.create',
  domain: 'segments', verb: 'create', mutating: true, destructive: false,
  i18nKey: 'k', llmDescription: 'Create a segment',
  paramsSchema: z.object({ name: z.string() }),
  systemPromptFragment: 'When creating a segment, infer name if missing.',
  fewShotExamples: [{ userInput: 'create vips', parsedAction: { id: 'segments.create', params: { name: 'VIPs' } } }],
  requiredPermission: 'cdp.segments.create',
  execute: async () => ({ ok: true, auditPayload: {} }),
};

describe('PromptAssemblerService', () => {
  let service: PromptAssemblerService;
  beforeEach(async () => {
    const mod = await Test.createTestingModule({ providers: [PromptAssemblerService] }).compile();
    service = mod.get(PromptAssemblerService);
  });

  it('assembles a system prompt with action fragments and few-shot examples', () => {
    const prompt = service.assemble({ actions: [action], userLanguage: 'en', pageContext: '/cdp/segments' });
    expect(prompt).toContain('Create a segment');
    expect(prompt).toContain('When creating a segment, infer name if missing.');
    expect(prompt).toContain('create vips');
    expect(prompt).toContain('same language as the user');
  });

  it('assembles same prompt regardless of user language (English canonical)', () => {
    const en = service.assemble({ actions: [action], userLanguage: 'en' });
    const ar = service.assemble({ actions: [action], userLanguage: 'ar' });
    expect(en).toBe(ar);
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/console-ai/orchestrator/prompt-assembler.service.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Write the service**

```ts
// src/modules/console-ai/orchestrator/prompt-assembler.service.ts
import { Injectable } from '@nestjs/common';
import type { CdpAction } from '../../cdp-action-registry/types';

export interface AssembleInput {
  actions: CdpAction[];
  userLanguage: string;
  pageContext?: string;
}

@Injectable()
export class PromptAssemblerService {
  assemble(input: AssembleInput): string {
    const parts: string[] = [];
    parts.push(
      'You are an AI assistant for marketers using a Customer Data Platform (CDP).',
      'You help them perform CDP actions by mapping natural language to typed actions.',
      'Always respond in the same language as the user\'s most recent message.',
      'When you choose an action, return a tool_call. Otherwise return text.',
      'Available actions:',
    );
    for (const a of input.actions) {
      parts.push(`- ${a.id}: ${a.llmDescription}`);
      if (a.systemPromptFragment) parts.push(`  Notes: ${a.systemPromptFragment}`);
    }
    parts.push('', 'Examples (showing intended action choice):');
    for (const a of input.actions) {
      for (const ex of a.fewShotExamples) {
        parts.push(`- User: "${ex.userInput}" → action: ${a.id} with params: ${JSON.stringify(ex.parsedAction.params)}`);
      }
    }
    if (input.pageContext) {
      parts.push('', `Current page context: ${input.pageContext}`);
    }
    return parts.join('\n');
  }
}
```

- [ ] **Step 4: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/console-ai/orchestrator/prompt-assembler.service.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/orchestrator/prompt-assembler.service* && git commit -m "feat(035): add PromptAssemblerService"
```

---

### Task 21: Implement `OrchestratorService` (the heart of console-ai)

**Files:**
- Create: `[apis] src/modules/console-ai/orchestrator/orchestrator.service.ts`
- Test: `[apis] src/modules/console-ai/orchestrator/orchestrator.service.spec.ts`

- [ ] **Step 1: Write the test (covers happy path + permission deny + ambiguous)**

```ts
// src/modules/console-ai/orchestrator/orchestrator.service.spec.ts
import { Test } from '@nestjs/testing';
import { z } from 'zod';
import { OrchestratorService } from './orchestrator.service';
import { ActionRegistryService } from '../../cdp-action-registry/action-registry.service';
import { ActionCtxBuilderService } from '../../cdp-action-registry/action-ctx-builder.service';
import { PromptAssemblerService } from './prompt-assembler.service';
import { PreviewTokenService } from './preview-token.service';
import { AITextService } from '../../ai-integration/services/ai-text.service';
import { SessionService } from '../session/session.service';
import { AuditService } from '../audit/audit.service';
import type { CdpAction } from '../../cdp-action-registry/types';

const segCreate: CdpAction = {
  id: 'segments.create',
  domain: 'segments', verb: 'create', mutating: true, destructive: false,
  i18nKey: 'k', llmDescription: 'Create a segment',
  paramsSchema: z.object({ name: z.string().min(1), conditions: z.any() }),
  systemPromptFragment: '',
  fewShotExamples: [{ userInput: 'x', parsedAction: { id: 'segments.create', params: { name: 'x', conditions: {} } } }],
  requiredPermission: 'cdp.segments.create',
  execute: jest.fn().mockResolvedValue({ ok: true, data: { id: 's1' }, auditPayload: { id: 's1' } }),
  console: {
    paramsHints: [{ path: 'name', editor: 'text', pii: 'none' }],
    curatedPrompts: [],
    preview: jest.fn().mockResolvedValue({ summary: 'Create x', affectedCount: 5 }),
  },
};

describe('OrchestratorService', () => {
  let service: OrchestratorService;
  let aiText: { generate: jest.Mock };
  let session: any;
  let audit: { record: jest.Mock };
  let registry: ActionRegistryService;

  beforeAll(() => { process.env.CONSOLE_AI_PREVIEW_TOKEN_SECRET = 'test'; });

  beforeEach(async () => {
    aiText = { generate: jest.fn() };
    session = {
      startSession: jest.fn().mockResolvedValue({ id: 'sess1' }),
      appendUserMessage: jest.fn().mockResolvedValue({}),
      appendAssistantText: jest.fn().mockResolvedValue({}),
      appendAssistantToolCall: jest.fn().mockResolvedValue({}),
      getHistory: jest.fn().mockResolvedValue([]),
    };
    audit = { record: jest.fn().mockResolvedValue(undefined) };

    const mod = await Test.createTestingModule({
      providers: [
        OrchestratorService,
        PromptAssemblerService,
        PreviewTokenService,
        { provide: 'ALL_ACTIONS', useValue: [segCreate] },
        ActionRegistryService,
        {
          provide: ActionCtxBuilderService,
          useValue: { build: ({ organizationId, userId, userPermissions }) => ({
            organizationId, userId, userPermissions, cdp: {} as any,
          }) },
        },
        { provide: AITextService, useValue: aiText },
        { provide: SessionService, useValue: session },
        { provide: AuditService, useValue: audit },
        { provide: 'ConfigService', useValue: { get: () => 'test' } },
      ],
    })
      .useMocker(token => {
        if (token === Symbol.for('CONFIG_SERVICE')) return { get: () => 'test' };
        return undefined;
      })
      .compile();
    service = mod.get(OrchestratorService);
    registry = mod.get(ActionRegistryService);
  });

  it('plan() returns a preview when AI emits a valid tool_call', async () => {
    aiText.generate.mockResolvedValue({
      type: 'tool_call', toolCall: { id: 'segments.create', params: { name: 'VIPs', conditions: {} } },
      inputTokens: 10, outputTokens: 5,
    });
    const out = await service.plan({
      organizationId: 'o1', userId: 'u1', userPermissions: ['cdp.segments.create'],
      sessionId: 'sess1', message: 'create VIPs', pageContext: '/cdp/segments', userLanguage: 'en',
    });
    expect(out.kind).toBe('preview');
    if (out.kind === 'preview') {
      expect(out.actionId).toBe('segments.create');
      expect(out.preview.affectedCount).toBe(5);
      expect(out.previewToken).toBeTruthy();
    }
  });

  it('plan() returns text when AI emits text', async () => {
    aiText.generate.mockResolvedValue({ type: 'text', text: 'I need more details', inputTokens: 8, outputTokens: 4 });
    const out = await service.plan({
      organizationId: 'o1', userId: 'u1', userPermissions: ['cdp.segments.create'],
      sessionId: 'sess1', message: 'huh?', userLanguage: 'en',
    });
    expect(out.kind).toBe('text');
    if (out.kind === 'text') expect(out.text).toBe('I need more details');
  });

  it('plan() retries once when params are invalid', async () => {
    aiText.generate
      .mockResolvedValueOnce({ type: 'tool_call', toolCall: { id: 'segments.create', params: { name: '', conditions: {} } }, inputTokens: 5, outputTokens: 3 })
      .mockResolvedValueOnce({ type: 'tool_call', toolCall: { id: 'segments.create', params: { name: 'fixed', conditions: {} } }, inputTokens: 4, outputTokens: 3 });
    const out = await service.plan({
      organizationId: 'o1', userId: 'u1', userPermissions: ['cdp.segments.create'],
      sessionId: 'sess1', message: 'create', userLanguage: 'en',
    });
    expect(aiText.generate).toHaveBeenCalledTimes(2);
    expect(out.kind).toBe('preview');
  });

  it('plan() denies when permission missing', async () => {
    aiText.generate.mockResolvedValue({
      type: 'tool_call', toolCall: { id: 'segments.create', params: { name: 'x', conditions: {} } },
      inputTokens: 5, outputTokens: 3,
    });
    const out = await service.plan({
      organizationId: 'o1', userId: 'u1', userPermissions: [],
      sessionId: 'sess1', message: 'create', userLanguage: 'en',
    });
    expect(out.kind).toBe('denied');
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ verb: 'DENY' }));
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-apis && yarn test src/modules/console-ai/orchestrator/orchestrator.service.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Write the service**

```ts
// src/modules/console-ai/orchestrator/orchestrator.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ActionRegistryService } from '../../cdp-action-registry/action-registry.service';
import { ActionCtxBuilderService } from '../../cdp-action-registry/action-ctx-builder.service';
import { PromptAssemblerService } from './prompt-assembler.service';
import { PreviewTokenService } from './preview-token.service';
import { AITextService } from '../../ai-integration/services/ai-text.service';
import { SessionService } from '../session/session.service';
import { AuditService } from '../audit/audit.service';
import type { ActionPreview, CdpAction } from '../../cdp-action-registry/types';

export interface PlanInput {
  organizationId: string;
  userId: string;
  userPermissions: string[];
  sessionId: string;
  message: string;
  pageContext?: string;
  userLanguage: 'en' | 'ar' | string;
}

export type PlanOutput =
  | { kind: 'text'; text: string }
  | { kind: 'preview'; actionId: string; params: Record<string, any>; preview: ActionPreview; previewToken: string }
  | { kind: 'denied'; actionId: string; reason: string }
  | { kind: 'error'; message: string };

export interface ExecuteInput {
  organizationId: string;
  userId: string;
  userPermissions: string[];
  sessionId: string;
  actionId: string;
  params: Record<string, any>;
  previewToken: string;
  destructiveTypedName?: string;
}

export type ExecuteOutput =
  | { kind: 'result'; summary: string; entityType?: string; entityId?: string; data?: any }
  | { kind: 'token-invalid'; reason: 'tampered' | 'expired' | 'malformed' }
  | { kind: 'denied' }
  | { kind: 'error'; message: string };

@Injectable()
export class OrchestratorService {
  private readonly logger = new Logger(OrchestratorService.name);

  constructor(
    private readonly registry: ActionRegistryService,
    private readonly ctxBuilder: ActionCtxBuilderService,
    private readonly prompts: PromptAssemblerService,
    private readonly tokens: PreviewTokenService,
    private readonly aiText: AITextService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
  ) {}

  async plan(input: PlanInput): Promise<PlanOutput> {
    await this.sessions.appendUserMessage({ sessionId: input.sessionId, content: input.message });
    const visibleActions = this.registry.describeForLLM('console-ai', input.userPermissions, input.pageContext);
    const history = await this.sessions.getHistory(input.sessionId);
    const systemPrompt = this.prompts.assemble({
      actions: visibleActions,
      userLanguage: input.userLanguage,
      pageContext: input.pageContext,
    });

    return this.runPlanLoop(input, systemPrompt, visibleActions, history, /* retries */ 0);
  }

  private async runPlanLoop(
    input: PlanInput,
    systemPrompt: string,
    visibleActions: CdpAction[],
    history: Array<{ role: 'USER' | 'ASSISTANT'; content: string }>,
    retries: number,
  ): Promise<PlanOutput> {
    const llm = await this.aiText.generate({
      systemPrompt,
      messages: [...history, { role: 'USER', content: input.message }],
      tools: visibleActions.map(a => ({ id: a.id, description: a.llmDescription })),
    } as any);

    if (llm.type === 'text') {
      await this.sessions.appendAssistantText({
        sessionId: input.sessionId, content: llm.text,
        inputTokens: llm.inputTokens, outputTokens: llm.outputTokens,
      });
      return { kind: 'text', text: llm.text };
    }

    const action = this.registry.get(llm.toolCall.id);
    if (!action || !action.console) {
      return { kind: 'error', message: `Unknown or non-console action: ${llm.toolCall.id}` };
    }

    const parsed = action.paramsSchema.safeParse(llm.toolCall.params);
    if (!parsed.success) {
      if (retries < 1) {
        // Retry once with the validation error fed back
        const repairMessage = `The previous tool_call had invalid params: ${JSON.stringify(parsed.error.flatten())}. Please correct.`;
        return this.runPlanLoop(
          { ...input, message: repairMessage },
          systemPrompt,
          visibleActions,
          [...history, { role: 'USER', content: input.message }, { role: 'ASSISTANT', content: '[invalid tool_call]' }],
          retries + 1,
        );
      }
      return { kind: 'error', message: 'Could not parse intent into a valid action.' };
    }

    if (!input.userPermissions.includes(action.requiredPermission)) {
      const t0 = Date.now();
      await this.audit.record({
        organizationId: input.organizationId,
        userId: input.userId,
        sessionId: input.sessionId,
        actionId: action.id,
        verb: 'DENY',
        params: parsed.data as Record<string, any>,
        paramsHints: action.console.paramsHints,
        ok: false,
        durationMs: Date.now() - t0,
      });
      return { kind: 'denied', actionId: action.id, reason: 'permission' };
    }

    await this.sessions.appendAssistantToolCall({
      sessionId: input.sessionId,
      toolCallActionId: action.id,
      toolCallParams: parsed.data as Record<string, any>,
      inputTokens: llm.inputTokens, outputTokens: llm.outputTokens,
    });

    const ctx = this.ctxBuilder.build({
      organizationId: input.organizationId,
      userId: input.userId,
      userPermissions: input.userPermissions,
    });
    const preview = await action.console.preview(parsed.data, ctx);

    await this.audit.record({
      organizationId: input.organizationId,
      userId: input.userId,
      sessionId: input.sessionId,
      actionId: action.id,
      verb: 'PREVIEW',
      params: parsed.data as Record<string, any>,
      paramsHints: action.console.paramsHints,
      previewSummary: preview.summary,
      affectedCount: preview.affectedCount,
      ok: true,
      durationMs: 0,
    });

    const previewToken = this.tokens.sign({
      sessionId: input.sessionId, actionId: action.id, params: parsed.data as Record<string, any>,
    });

    return { kind: 'preview', actionId: action.id, params: parsed.data as Record<string, any>, preview, previewToken };
  }

  async execute(input: ExecuteInput): Promise<ExecuteOutput> {
    const t0 = Date.now();
    const action = this.registry.get(input.actionId);
    if (!action) return { kind: 'error', message: 'Unknown action' };

    const verify = this.tokens.verify(input.previewToken, {
      sessionId: input.sessionId, actionId: input.actionId, params: input.params,
      destructiveTypedName: input.destructiveTypedName,
    });
    if (!verify.valid) return { kind: 'token-invalid', reason: verify.reason };

    if (!input.userPermissions.includes(action.requiredPermission)) {
      return { kind: 'denied' };
    }

    const ctx = this.ctxBuilder.build({
      organizationId: input.organizationId,
      userId: input.userId,
      userPermissions: input.userPermissions,
    });

    try {
      const result = await action.execute(input.params as any, ctx);
      const durationMs = Date.now() - t0;
      await this.audit.record({
        organizationId: input.organizationId,
        userId: input.userId,
        sessionId: input.sessionId,
        actionId: action.id,
        verb: 'EXECUTE',
        params: input.params,
        paramsHints: action.console?.paramsHints ?? [],
        ok: result.ok,
        errorClass: result.error?.code,
        errorMessage: result.error?.message,
        entityType: action.domain.replace(/s$/, ''),
        entityId: result.auditPayload?.id ? String(result.auditPayload.id) : undefined,
        durationMs,
      });
      const summary = `${action.id} completed`;
      return {
        kind: 'result',
        summary,
        entityType: action.domain.replace(/s$/, ''),
        entityId: result.auditPayload?.id ? String(result.auditPayload.id) : undefined,
        data: result.data,
      };
    } catch (err: any) {
      await this.audit.record({
        organizationId: input.organizationId,
        userId: input.userId,
        sessionId: input.sessionId,
        actionId: action.id,
        verb: 'ERROR',
        params: input.params,
        paramsHints: action.console?.paramsHints ?? [],
        ok: false,
        errorClass: err?.constructor?.name ?? 'Error',
        errorMessage: err?.message,
        durationMs: Date.now() - t0,
      });
      return { kind: 'error', message: err?.message ?? 'Execute failed' };
    }
  }
}
```

- [ ] **Step 4: Run, expect pass**

Run: `cd botbat-apis && yarn test src/modules/console-ai/orchestrator/orchestrator.service.spec.ts`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/orchestrator/orchestrator.service* && git commit -m "feat(035): add OrchestratorService (plan + execute)"
```

> Note: `AITextService.generate` is invoked with `systemPrompt`, `messages`, `tools`. If the existing service has a different shape, adapt the call site here. The test mocks the service, so the contract is owned by this orchestrator.

---

### Task 22: Adapt `AITextService.generate` to support tool-calling response shape

**Files:**
- Modify: `[apis] src/modules/ai-integration/services/ai-text.service.ts`
- Modify: `[apis] src/modules/ai-integration/interfaces/ai-agent.interface.ts` (or wherever the response type lives)

> Investigate the existing `generate`/`completion` method in `AITextService`. It currently produces `TextCompletionResponse`. Add (don't replace) a method `generateWithTools(input)` returning either `{ type: 'text'; text; inputTokens?; outputTokens? }` or `{ type: 'tool_call'; toolCall: { id; params }; inputTokens?; outputTokens? }`.

- [ ] **Step 1: Read the existing `AITextService` to understand the current API**

Run: `cd botbat-apis && grep -n "async \(generate\|complete\|stream\)" src/modules/ai-integration/services/ai-text.service.ts`

- [ ] **Step 2: Add the typed response interface**

In `src/modules/ai-integration/interfaces/ai-agent.interface.ts` (append):
```ts
export type ToolEnabledLLMResponse =
  | { type: 'text'; text: string; inputTokens?: number; outputTokens?: number }
  | { type: 'tool_call'; toolCall: { id: string; params: Record<string, any> }; inputTokens?: number; outputTokens?: number };

export interface ToolEnabledLLMRequest {
  systemPrompt: string;
  messages: Array<{ role: 'USER' | 'ASSISTANT'; content: string }>;
  tools: Array<{ id: string; description: string; parametersJsonSchema?: object }>;
  model?: string;
  temperature?: number;
}
```

- [ ] **Step 3: Add `generateWithTools` to `AITextService`**

Append to `AITextService` class:
```ts
async generateWithTools(req: ToolEnabledLLMRequest): Promise<ToolEnabledLLMResponse> {
  // Delegate to the underlying provider's tool-calling path.
  // For Google (Gemini), use functionDeclarations; for OpenRouter, use OpenAI-style tools.
  const provider = (this as any).provider;
  if (!provider.generateWithTools) {
    throw new Error('Underlying provider does not support tool-calling');
  }
  return provider.generateWithTools(req);
}
```

- [ ] **Step 4: Implement `generateWithTools` on `GoogleTextProvider`**

Open `src/modules/ai-integration/stores/llm/providers/google/google-text.provider.ts`. Add method that:
- Calls Gemini's `generateContent` with `tools: [{ functionDeclarations: req.tools.map(t => ({ name: t.id, description: t.description, parameters: t.parametersJsonSchema ?? {} })) }]`
- If response contains a function call: returns `{ type: 'tool_call', toolCall: { id, params }, inputTokens, outputTokens }`
- Otherwise: returns `{ type: 'text', text, inputTokens, outputTokens }`

(Refer to the existing `generate`/streaming logic in this file for SDK setup. Mirror the model selection.)

- [ ] **Step 5: Stub it on `OpenRouterTextProvider` (throwing an error is acceptable for v1)**

In `open-router-text.provider.ts`:
```ts
async generateWithTools(): Promise<never> {
  throw new Error('OpenRouter tool-calling not yet implemented for console-ai (use Google provider)');
}
```

- [ ] **Step 6: Update OrchestratorService to call `generateWithTools` instead of `generate`**

Replace `this.aiText.generate(...)` in `orchestrator.service.ts` with `this.aiText.generateWithTools(...)`. Update the test's mock object accordingly.

- [ ] **Step 7: Run all related tests**

Run: `cd botbat-apis && yarn test src/modules/console-ai`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
cd botbat-apis && git add src/modules/ai-integration src/modules/console-ai/orchestrator && git commit -m "feat(035): add tool-enabled LLM call path (Google provider)"
```

---

### Task 23: Add `console-ai.controller.ts` with `POST /console-ai/sessions`, `/messages`, `/actions/execute`

**Files:**
- Create: `[apis] src/modules/console-ai/console-ai.controller.ts`
- Create: `[apis] src/modules/console-ai/dto/start-session.dto.ts`
- Create: `[apis] src/modules/console-ai/dto/post-message.dto.ts`
- Create: `[apis] src/modules/console-ai/dto/execute-action.dto.ts`
- Modify: `[apis] src/modules/console-ai/console-ai.module.ts`

- [ ] **Step 1: Write DTOs**

`dto/start-session.dto.ts`:
```ts
import { IsOptional, IsString } from 'class-validator';
export class StartSessionDto {
  @IsOptional() @IsString() pageContextStart?: string;
}
```

`dto/post-message.dto.ts`:
```ts
import { IsString, IsOptional } from 'class-validator';
export class PostMessageDto {
  @IsString() sessionId!: string;
  @IsString() message!: string;
  @IsOptional() @IsString() pageContext?: string;
  @IsOptional() @IsString() userLanguage?: string;
}
```

`dto/execute-action.dto.ts`:
```ts
import { IsString, IsObject, IsOptional } from 'class-validator';
export class ExecuteActionDto {
  @IsString() sessionId!: string;
  @IsString() actionId!: string;
  @IsObject() params!: Record<string, any>;
  @IsString() previewToken!: string;
  @IsOptional() @IsString() destructiveTypedName?: string;
}
```

- [ ] **Step 2: Write the controller**

`console-ai.controller.ts`:
```ts
import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { OrchestratorService } from './orchestrator/orchestrator.service';
import { SessionService } from './session/session.service';
import { StartSessionDto } from './dto/start-session.dto';
import { PostMessageDto } from './dto/post-message.dto';
import { ExecuteActionDto } from './dto/execute-action.dto';
// Use the project's existing auth guard. Verify the import path before committing:
//   grep -rEn "^import.*Guard.*from" src/modules/cdp/cdp-segments | head
// then mirror that import here.
// import { AuthGuard } from '<existing path>';

interface AuthenticatedRequest extends Request {
  user: { id: string; organizationId: string; permissions: string[]; locale?: string };
}

@Controller('console-ai')
// @UseGuards(AuthGuard)  // enable once import path is set
export class ConsoleAiController {
  constructor(
    private readonly orchestrator: OrchestratorService,
    private readonly sessions: SessionService,
  ) {}

  @Post('sessions')
  async startSession(@Body() dto: StartSessionDto, @Req() req: AuthenticatedRequest) {
    const session = await this.sessions.startSession({
      organizationId: req.user.organizationId,
      userId: req.user.id,
      pageContextStart: dto.pageContextStart,
    });
    return { sessionId: session.id };
  }

  @Post('messages')
  async postMessage(@Body() dto: PostMessageDto, @Req() req: AuthenticatedRequest) {
    return this.orchestrator.plan({
      organizationId: req.user.organizationId,
      userId: req.user.id,
      userPermissions: req.user.permissions,
      sessionId: dto.sessionId,
      message: dto.message,
      pageContext: dto.pageContext,
      userLanguage: dto.userLanguage ?? req.user.locale ?? 'en',
    });
  }

  @Post('actions/execute')
  async executeAction(@Body() dto: ExecuteActionDto, @Req() req: AuthenticatedRequest) {
    return this.orchestrator.execute({
      organizationId: req.user.organizationId,
      userId: req.user.id,
      userPermissions: req.user.permissions,
      sessionId: dto.sessionId,
      actionId: dto.actionId,
      params: dto.params,
      previewToken: dto.previewToken,
      destructiveTypedName: dto.destructiveTypedName,
    });
  }
}
```

- [ ] **Step 3: Resolve the auth guard import**

```bash
cd botbat-apis && grep -rEn "@UseGuards" src/modules/cdp/cdp-segments | head -3
```

Use the same guard import in the controller, uncomment `@UseGuards(...)`, and confirm the request user shape (`req.user.organizationId` etc.) matches what the guard injects. Adjust property names if the project uses `req.user.orgId` or similar.

- [ ] **Step 4: Wire controller into module**

In `console-ai.module.ts`:
```ts
@Module({
  imports: [ConfigModule, CdpActionRegistryModule, AiIntegrationModule, PrismaModule],
  controllers: [ConsoleAiController],
  providers: [
    AuditService, AuditScrubService, RedactorService, CryptoService,
    SessionService, PreviewTokenService, PromptAssemblerService, OrchestratorService,
  ],
  exports: [],
})
```

- [ ] **Step 5: Build to confirm**

Run: `cd botbat-apis && yarn build`
Expected: succeeds.

- [ ] **Step 6: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/console-ai.controller.ts src/modules/console-ai/dto src/modules/console-ai/console-ai.module.ts && git commit -m "feat(035): add console-ai HTTP controller"
```

---

### Task 24: Add e2e test for the controller (sessions/messages/execute)

**Files:**
- Create: `[apis] test/console-ai/console-ai.e2e-spec.ts`

- [ ] **Step 1: Write the e2e test**

```ts
// test/console-ai/console-ai.e2e-spec.ts
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { ConsoleAiModule } from '../../src/modules/console-ai/console-ai.module';
import { OrchestratorService } from '../../src/modules/console-ai/orchestrator/orchestrator.service';
import { SessionService } from '../../src/modules/console-ai/session/session.service';

describe('ConsoleAiController (e2e)', () => {
  let app: INestApplication;
  beforeAll(async () => {
    process.env.CONSOLE_AI_ENCRYPTION_KEY = 'a'.repeat(64);
    process.env.CONSOLE_AI_PREVIEW_TOKEN_SECRET = 'test';

    const mod = await Test.createTestingModule({ imports: [ConsoleAiModule] })
      .overrideProvider(OrchestratorService).useValue({
        plan: jest.fn().mockResolvedValue({ kind: 'text', text: 'hi' }),
        execute: jest.fn().mockResolvedValue({ kind: 'result', summary: 'done' }),
      })
      .overrideProvider(SessionService).useValue({
        startSession: jest.fn().mockResolvedValue({ id: 's1' }),
      })
      .compile();
    app = mod.createNestApplication();
    // Inject a fake user — replace with real guard in production
    app.use((req: any, _: any, next: any) => {
      req.user = { id: 'u1', organizationId: 'o1', permissions: ['cdp.segments.create'] };
      next();
    });
    await app.init();
  });

  it('POST /console-ai/sessions returns sessionId', async () => {
    const res = await request(app.getHttpServer()).post('/console-ai/sessions').send({});
    expect(res.status).toBe(201);
    expect(res.body.sessionId).toBe('s1');
  });

  it('POST /console-ai/messages returns plan output', async () => {
    const res = await request(app.getHttpServer())
      .post('/console-ai/messages')
      .send({ sessionId: 's1', message: 'hi', userLanguage: 'en' });
    expect(res.status).toBe(201);
    expect(res.body.kind).toBe('text');
  });

  it('POST /console-ai/actions/execute returns result', async () => {
    const res = await request(app.getHttpServer())
      .post('/console-ai/actions/execute')
      .send({ sessionId: 's1', actionId: 'segments.create', params: {}, previewToken: 'fake' });
    expect(res.status).toBe(201);
    expect(res.body.kind).toBe('result');
  });
});
```

- [ ] **Step 2: Run, expect pass**

Run: `cd botbat-apis && yarn test:e2e --testPathPattern=console-ai.e2e`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
cd botbat-apis && git add test/console-ai/console-ai.e2e-spec.ts && git commit -m "test(035): e2e tests for console-ai controller"
```

---

### Task 25: Add OTel telemetry events to OrchestratorService

**Files:**
- Modify: `[apis] src/modules/console-ai/orchestrator/orchestrator.service.ts`

- [ ] **Step 1: Locate the existing OTel pattern**

Run: `cd botbat-apis && grep -rn "createCounter\|@Span\|opentelemetry" src/modules/observability | head -10`. Identify the helper module + how other services emit events.

- [ ] **Step 2: Inject the telemetry helper and emit events**

In `orchestrator.service.ts`, after each significant step (plan completes, action_matched, action_executed, action_match_failed), emit:
```
console_ai.message_received     { sessionId, lengthChars, hasPageContext }
console_ai.action_matched       { actionId, latencyMs, model, inputTokens, outputTokens }
console_ai.action_match_failed  { reason }
console_ai.preview_built        { actionId, latencyMs, affectedCount, warningCount }
console_ai.action_executed      { actionId, latencyMs, ok, errorClass? }
console_ai.token_usage          { sessionId, inputTokens, outputTokens }
```

(Use whatever counter/histogram API the existing observability module exposes. If unsure, follow the pattern in `src/modules/campaign/campaign.service.ts` or another service that already emits.)

- [ ] **Step 3: Build + test**

Run: `cd botbat-apis && yarn build && yarn test src/modules/console-ai`
Expected: succeeds.

- [ ] **Step 4: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/orchestrator/orchestrator.service.ts && git commit -m "feat(035): emit OTel telemetry events from orchestrator"
```

---

### Task 26: Add SSE streaming endpoint for messages

**Files:**
- Modify: `[apis] src/modules/console-ai/console-ai.controller.ts`

> The MVP `POST /console-ai/messages` returns a single JSON response. For long-running text replies and progress streams (recalculate jobs), we need SSE.

- [ ] **Step 1: Replace the simple controller method with SSE**

Update the `postMessage` method to:
```ts
import { Sse, MessageEvent } from '@nestjs/common';
import { Observable, from, switchMap } from 'rxjs';

@Sse('messages/stream')
streamMessage(@Body() dto: PostMessageDto, @Req() req: AuthenticatedRequest): Observable<MessageEvent> {
  return from(this.orchestrator.plan({
    organizationId: req.user.organizationId,
    userId: req.user.id,
    userPermissions: req.user.permissions,
    sessionId: dto.sessionId,
    message: dto.message,
    pageContext: dto.pageContext,
    userLanguage: dto.userLanguage ?? req.user.locale ?? 'en',
  })).pipe(
    switchMap(async (output) => ({ data: output, type: output.kind })),
  );
}
```

(Keep the original `POST messages` for non-streaming clients.)

- [ ] **Step 2: Build + verify**

Run: `cd botbat-apis && yarn build`
Expected: succeeds.

- [ ] **Step 3: Commit**

```bash
cd botbat-apis && git add src/modules/console-ai/console-ai.controller.ts && git commit -m "feat(035): add SSE streaming endpoint for plan output"
```

---

### Task 27: Add concurrency-conflict check to execute path

**Files:**
- Modify: `[apis] src/modules/console-ai/orchestrator/orchestrator.service.ts`

> For mutating actions on existing entities (update/delete), the `params` should include the entity id and an `expectedUpdatedAt` snapshot captured at preview time. Execute checks the current `updatedAt` and rejects if it changed.

- [ ] **Step 1: Extend `CdpActionConsoleHints` to optionally declare an `entityIdParamPath` and `entityType`**

In `cdp-action-registry/types.ts`:
```ts
export interface CdpActionConsoleHints<TParams = unknown> {
  paramsHints: ParamHint[];
  curatedPrompts: Array<{ i18nKey: string; fillableSlots?: string[] }>;
  preview: (params: TParams, ctx: ActionCtx) => Promise<ActionPreview>;
  pageContextHooks?: string[];
  /** When set, orchestrator includes this entity's updatedAt in previewToken and re-checks at execute. */
  concurrencyCheck?: {
    entityType: 'segment' | 'profile' | 'list' | 'label';
    entityIdParamPath: string;       // e.g., 'id' or 'segmentId'
  };
}
```

- [ ] **Step 2: Augment `PreviewTokenService` payload to optionally carry `concurrencySnapshot`**

In `preview-token.service.ts`, extend `PreviewTokenPayload`:
```ts
export interface PreviewTokenPayload {
  sessionId: string;
  actionId: string;
  params: Record<string, any>;
  destructiveTypedName?: string;
  concurrencySnapshot?: { entityType: string; entityId: string; updatedAt: string };
}
```

Include it in `canonicalize` output.

- [ ] **Step 3: In orchestrator `plan()`, fetch updatedAt for concurrency-tracked entities**

Inside the preview branch, if `action.console.concurrencyCheck` is set:
```ts
const cc = action.console.concurrencyCheck;
const entityId = parsed.data[cc.entityIdParamPath];
const current = await this.fetchEntityUpdatedAt(cc.entityType, entityId, ctx);
const previewToken = this.tokens.sign({
  sessionId: input.sessionId, actionId: action.id, params: parsed.data,
  concurrencySnapshot: { entityType: cc.entityType, entityId, updatedAt: current.toISOString() },
});
```

Add a private `fetchEntityUpdatedAt(type, id, ctx)` that calls the appropriate `cdp/*` service to read updatedAt.

- [ ] **Step 4: In `execute()`, re-check updatedAt**

After token verify, if the token's payload has `concurrencySnapshot`, fetch current `updatedAt` from the relevant `cdp/*` service and compare. If different, return `{ kind: 'error', message: 'conflict' }`. (Or `{ kind: 'concurrency-conflict' }` — add as a new ExecuteOutput variant.)

- [ ] **Step 5: Add a unit test for conflict detection**

Append to `orchestrator.service.spec.ts` a case where the entity's updatedAt changes between plan and execute. Mock `cdp.segments.findOne` to return different `updatedAt`s.

- [ ] **Step 6: Run + commit**

Run: `cd botbat-apis && yarn test src/modules/console-ai`
Expected: PASS.

```bash
cd botbat-apis && git add src/modules/cdp-action-registry/types.ts src/modules/console-ai/orchestrator && git commit -m "feat(035): concurrency conflict detection at execute"
```

---

### Task 28: Backend integration test — preview → execute round-trip with real Postgres (Testcontainers)

**Files:**
- Create: `[apis] test/console-ai/segments-create-roundtrip.e2e-spec.ts`

- [ ] **Step 1: Inspect existing Testcontainer pattern in repo**

Run: `cd botbat-apis && grep -rln "testcontainers\|Testcontainers" test src 2>/dev/null | head`. If no pattern exists, fall back to a real `.env.test` Postgres.

- [ ] **Step 2: Write the round-trip test**

```ts
// test/console-ai/segments-create-roundtrip.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { ConsoleAiModule } from '../../src/modules/console-ai/console-ai.module';
import { OrchestratorService } from '../../src/modules/console-ai/orchestrator/orchestrator.service';
import { SessionService } from '../../src/modules/console-ai/session/session.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import { AITextService } from '../../src/modules/ai-integration/services/ai-text.service';

describe('segments.create — preview → execute round-trip', () => {
  let app: TestingModule;
  let orch: OrchestratorService;
  let session: SessionService;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.CONSOLE_AI_ENCRYPTION_KEY = 'a'.repeat(64);
    process.env.CONSOLE_AI_PREVIEW_TOKEN_SECRET = 'test';

    app = await Test.createTestingModule({ imports: [ConsoleAiModule] })
      .overrideProvider(AITextService).useValue({
        generateWithTools: jest.fn().mockResolvedValue({
          type: 'tool_call',
          toolCall: { id: 'segments.create', params: { name: 'IT VIPs', conditions: { type: 'profilePropertyCondition', parameterValues: {} }, activate: true } },
          inputTokens: 5, outputTokens: 5,
        }),
      })
      .compile();
    orch = app.get(OrchestratorService);
    session = app.get(SessionService);
    prisma = app.get(PrismaService);
  });

  afterAll(async () => { await app.close(); });

  it('full flow: start session → plan → execute → audit', async () => {
    const s = await session.startSession({ organizationId: 'org-it', userId: 'user-it' });
    const planned = await orch.plan({
      organizationId: 'org-it', userId: 'user-it',
      userPermissions: ['cdp.segments.create'],
      sessionId: s.id, message: 'create IT VIPs', userLanguage: 'en',
    });
    expect(planned.kind).toBe('preview');
    if (planned.kind !== 'preview') return;

    const executed = await orch.execute({
      organizationId: 'org-it', userId: 'user-it',
      userPermissions: ['cdp.segments.create'],
      sessionId: s.id, actionId: planned.actionId, params: planned.params,
      previewToken: planned.previewToken,
    });
    expect(executed.kind).toBe('result');

    const audits = await prisma.consoleAiActionAudit.findMany({
      where: { sessionId: s.id }, orderBy: { createdAt: 'asc' },
    });
    expect(audits.map(a => a.verb)).toEqual(['PREVIEW', 'EXECUTE']);
  });
});
```

- [ ] **Step 3: Run, expect pass (real DB)**

Run: `cd botbat-apis && yarn test:e2e --testPathPattern=segments-create-roundtrip`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
cd botbat-apis && git add test/console-ai/segments-create-roundtrip.e2e-spec.ts && git commit -m "test(035): integration round-trip for segments.create"
```

---

## Phase 5 — Frontend foundation (botbat-console)

### Task 29: Add Vitest + React Testing Library dev deps

**Files:**
- Modify: `[console] package.json`
- Create: `[console] vitest.config.ts`
- Create: `[console] src/test/setup.ts`

- [ ] **Step 1: Install dev deps**

```bash
cd botbat-console && yarn add -D \
  @testing-library/react@^16.0.0 \
  @testing-library/jest-dom@^6.4.0 \
  @testing-library/user-event@^14.5.0 \
  jsdom@^25.0.0
```

- [ ] **Step 2: Add `test` script to package.json**

In `package.json` `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest",
"test:cov": "vitest run --coverage",
```

- [ ] **Step 3: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    css: true,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
});
```

- [ ] **Step 4: Create `src/test/setup.ts`**

```ts
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => cleanup());
```

- [ ] **Step 5: Add a sanity test**

`src/test/sanity.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

describe('vitest setup', () => {
  it('renders text', () => {
    render(<p>hello</p>);
    expect(screen.getByText('hello')).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Run, expect pass**

Run: `cd botbat-console && yarn test`
Expected: 1 test passes.

- [ ] **Step 7: Commit**

```bash
cd botbat-console && git add package.json yarn.lock vitest.config.ts src/test && git commit -m "chore(035): add Vitest + React Testing Library setup"
```

---

### Task 30: Create `console-ai.service.ts` (axios client wrapping the new endpoints)

**Files:**
- Create: `[console] src/services/console-ai.service.ts`
- Test: `[console] src/services/console-ai.service.test.ts`

- [ ] **Step 1: Inspect the existing service pattern**

Run: `cd botbat-console && head -30 src/services/campaigns.service.ts`. Mirror its axios setup (probably uses an `apiClient` from `core/`).

- [ ] **Step 2: Write the failing test**

```ts
// src/services/console-ai.service.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { consoleAiService } from './console-ai.service';
import { apiClient } from '../core/axios';

vi.mock('../core/axios', () => ({
  apiClient: { post: vi.fn() },
}));

describe('consoleAiService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('startSession POSTs to /console-ai/sessions', async () => {
    (apiClient.post as any).mockResolvedValue({ data: { sessionId: 's1' } });
    const out = await consoleAiService.startSession({ pageContextStart: '/cdp/segments' });
    expect(apiClient.post).toHaveBeenCalledWith('/console-ai/sessions', { pageContextStart: '/cdp/segments' });
    expect(out.sessionId).toBe('s1');
  });

  it('postMessage POSTs to /console-ai/messages', async () => {
    (apiClient.post as any).mockResolvedValue({ data: { kind: 'text', text: 'hi' } });
    const out = await consoleAiService.postMessage({ sessionId: 's1', message: 'hi', userLanguage: 'en' });
    expect(out.kind).toBe('text');
  });

  it('executeAction POSTs to /console-ai/actions/execute', async () => {
    (apiClient.post as any).mockResolvedValue({ data: { kind: 'result', summary: 'done' } });
    const out = await consoleAiService.executeAction({ sessionId: 's1', actionId: 'segments.create', params: {}, previewToken: 'tok' });
    expect(out.kind).toBe('result');
  });
});
```

- [ ] **Step 3: Run, expect failure**

Run: `cd botbat-console && yarn test src/services/console-ai.service.test.ts`
Expected: FAIL.

- [ ] **Step 4: Write the service**

```ts
// src/services/console-ai.service.ts
import { apiClient } from '../core/axios';

export interface StartSessionInput { pageContextStart?: string; }
export interface PostMessageInput { sessionId: string; message: string; pageContext?: string; userLanguage?: string; }
export interface ExecuteActionInput {
  sessionId: string; actionId: string; params: Record<string, any>;
  previewToken: string; destructiveTypedName?: string;
}

export type PlanOutput =
  | { kind: 'text'; text: string }
  | { kind: 'preview'; actionId: string; params: Record<string, any>; preview: { summary: string; affectedCount?: number; warnings?: string[] }; previewToken: string }
  | { kind: 'denied'; actionId: string; reason: string }
  | { kind: 'error'; message: string };

export type ExecuteOutput =
  | { kind: 'result'; summary: string; entityType?: string; entityId?: string; data?: any }
  | { kind: 'token-invalid'; reason: string }
  | { kind: 'denied' }
  | { kind: 'error'; message: string };

export const consoleAiService = {
  async startSession(input: StartSessionInput): Promise<{ sessionId: string }> {
    const { data } = await apiClient.post('/console-ai/sessions', input);
    return data;
  },
  async postMessage(input: PostMessageInput): Promise<PlanOutput> {
    const { data } = await apiClient.post('/console-ai/messages', input);
    return data;
  },
  async executeAction(input: ExecuteActionInput): Promise<ExecuteOutput> {
    const { data } = await apiClient.post('/console-ai/actions/execute', input);
    return data;
  },
};
```

- [ ] **Step 5: Run, expect pass**

Run: `cd botbat-console && yarn test src/services/console-ai.service.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
cd botbat-console && git add src/services/console-ai.service.ts src/services/console-ai.service.test.ts && git commit -m "feat(035): add console-ai axios service"
```

---

### Task 31: Create `cdpAiStore` (MobX) — session, history, drafts

**Files:**
- Create: `[console] src/stores/cdpAiStore.ts`
- Test: `[console] src/stores/cdpAiStore.test.ts`

- [ ] **Step 1: Write the test**

```ts
// src/stores/cdpAiStore.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { cdpAiStore } from './cdpAiStore';
import { consoleAiService } from '../services/console-ai.service';

vi.mock('../services/console-ai.service', () => ({
  consoleAiService: {
    startSession: vi.fn().mockResolvedValue({ sessionId: 's1' }),
    postMessage: vi.fn(),
    executeAction: vi.fn(),
  },
}));

describe('cdpAiStore', () => {
  beforeEach(() => {
    cdpAiStore.reset();
    vi.clearAllMocks();
  });

  it('starts a session lazily on first send', async () => {
    (consoleAiService.postMessage as any).mockResolvedValue({ kind: 'text', text: 'hi' });
    await cdpAiStore.send('hello', { pageContext: '/cdp/segments', userLanguage: 'en' });
    expect(consoleAiService.startSession).toHaveBeenCalledOnce();
    expect(cdpAiStore.sessionId).toBe('s1');
    expect(cdpAiStore.messages).toEqual([
      { role: 'user', content: 'hello' },
      { role: 'assistant', kind: 'text', content: 'hi' },
    ]);
  });

  it('captures a preview into pendingPreview', async () => {
    (consoleAiService.postMessage as any).mockResolvedValue({
      kind: 'preview', actionId: 'segments.create',
      params: { name: 'x' }, preview: { summary: 'create x' }, previewToken: 'tok',
    });
    await cdpAiStore.send('create', { pageContext: '/cdp/segments', userLanguage: 'en' });
    expect(cdpAiStore.pendingPreview?.actionId).toBe('segments.create');
  });

  it('confirm() executes pending preview and clears it', async () => {
    (consoleAiService.postMessage as any).mockResolvedValue({
      kind: 'preview', actionId: 'segments.create',
      params: { name: 'x' }, preview: { summary: 's' }, previewToken: 'tok',
    });
    (consoleAiService.executeAction as any).mockResolvedValue({ kind: 'result', summary: 'done' });
    await cdpAiStore.send('go', { pageContext: '/cdp/segments', userLanguage: 'en' });
    await cdpAiStore.confirm();
    expect(consoleAiService.executeAction).toHaveBeenCalled();
    expect(cdpAiStore.pendingPreview).toBeUndefined();
  });

  it('cancel() drops pendingPreview without executing', async () => {
    (consoleAiService.postMessage as any).mockResolvedValue({
      kind: 'preview', actionId: 'segments.create',
      params: {}, preview: { summary: 's' }, previewToken: 'tok',
    });
    await cdpAiStore.send('go', { pageContext: '/cdp/segments', userLanguage: 'en' });
    cdpAiStore.cancel();
    expect(cdpAiStore.pendingPreview).toBeUndefined();
    expect(consoleAiService.executeAction).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-console && yarn test src/stores/cdpAiStore.test.ts`
Expected: FAIL.

- [ ] **Step 3: Write the store**

```ts
// src/stores/cdpAiStore.ts
import { makeAutoObservable, runInAction } from 'mobx';
import { consoleAiService, type PlanOutput, type ExecuteOutput } from '../services/console-ai.service';

export interface UserChatMessage { role: 'user'; content: string; }
export interface AssistantTextMessage { role: 'assistant'; kind: 'text'; content: string; }
export interface AssistantToolMessage { role: 'assistant'; kind: 'tool'; actionId: string; summary: string; entityId?: string; }
export interface AssistantErrorMessage { role: 'assistant'; kind: 'error'; message: string; }
export type ChatMessage = UserChatMessage | AssistantTextMessage | AssistantToolMessage | AssistantErrorMessage;

export interface PendingPreview {
  actionId: string;
  params: Record<string, any>;
  summary: string;
  affectedCount?: number;
  warnings?: string[];
  previewToken: string;
  destructive?: boolean;
}

class CdpAiStore {
  sessionId?: string;
  messages: ChatMessage[] = [];
  pendingPreview?: PendingPreview;
  draft: string = '';
  isSending: boolean = false;
  isPanelOpen: boolean = true;

  constructor() {
    makeAutoObservable(this);
  }

  reset(): void {
    this.sessionId = undefined;
    this.messages = [];
    this.pendingPreview = undefined;
    this.draft = '';
    this.isSending = false;
  }

  setDraft(value: string) { this.draft = value; }
  togglePanel() { this.isPanelOpen = !this.isPanelOpen; }

  async send(message: string, opts: { pageContext?: string; userLanguage: string }): Promise<void> {
    if (!this.sessionId) {
      const s = await consoleAiService.startSession({ pageContextStart: opts.pageContext });
      runInAction(() => { this.sessionId = s.sessionId; });
    }
    runInAction(() => {
      this.messages.push({ role: 'user', content: message });
      this.draft = '';
      this.isSending = true;
    });
    let out: PlanOutput;
    try {
      out = await consoleAiService.postMessage({
        sessionId: this.sessionId!, message, pageContext: opts.pageContext, userLanguage: opts.userLanguage,
      });
    } finally {
      runInAction(() => { this.isSending = false; });
    }
    runInAction(() => {
      if (out.kind === 'text') {
        this.messages.push({ role: 'assistant', kind: 'text', content: out.text });
      } else if (out.kind === 'preview') {
        this.pendingPreview = {
          actionId: out.actionId, params: out.params, summary: out.preview.summary,
          affectedCount: out.preview.affectedCount, warnings: out.preview.warnings,
          previewToken: out.previewToken,
        };
      } else if (out.kind === 'denied') {
        this.messages.push({ role: 'assistant', kind: 'error', message: `Permission denied for ${out.actionId}` });
      } else {
        this.messages.push({ role: 'assistant', kind: 'error', message: out.message });
      }
    });
  }

  async confirm(destructiveTypedName?: string): Promise<void> {
    if (!this.pendingPreview || !this.sessionId) return;
    const preview = this.pendingPreview;
    runInAction(() => { this.isSending = true; });
    let out: ExecuteOutput;
    try {
      out = await consoleAiService.executeAction({
        sessionId: this.sessionId,
        actionId: preview.actionId,
        params: preview.params,
        previewToken: preview.previewToken,
        destructiveTypedName,
      });
    } finally {
      runInAction(() => { this.isSending = false; });
    }
    runInAction(() => {
      this.pendingPreview = undefined;
      if (out.kind === 'result') {
        this.messages.push({
          role: 'assistant', kind: 'tool',
          actionId: preview.actionId, summary: out.summary, entityId: out.entityId,
        });
      } else {
        this.messages.push({
          role: 'assistant', kind: 'error',
          message: out.kind === 'error' ? out.message : out.kind,
        });
      }
    });
  }

  cancel(): void {
    this.pendingPreview = undefined;
  }
}

export const cdpAiStore = new CdpAiStore();
```

- [ ] **Step 4: Run, expect pass**

Run: `cd botbat-console && yarn test src/stores/cdpAiStore.test.ts`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
cd botbat-console && git add src/stores/cdpAiStore.ts src/stores/cdpAiStore.test.ts && git commit -m "feat(035): add cdpAiStore (MobX) for Copilot session state"
```

---

### Task 32: Create `ActionPreviewCard` component

**Files:**
- Create: `[console] src/components/cdp-ai/ActionPreviewCard/index.tsx`
- Test: `[console] src/components/cdp-ai/ActionPreviewCard/ActionPreviewCard.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/cdp-ai/ActionPreviewCard/ActionPreviewCard.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ActionPreviewCard } from './index';

const baseProps = {
  actionId: 'segments.create',
  summary: 'Create segment "VIPs EU" matching 847 profiles',
  affectedCount: 847,
  warnings: ['Overlaps 62% with VIPs EU'],
  destructive: false,
  onConfirm: vi.fn(),
  onCancel: vi.fn(),
  onEdit: vi.fn(),
  isLoading: false,
};

describe('ActionPreviewCard', () => {
  it('renders summary and action id', () => {
    render(<ActionPreviewCard {...baseProps} />);
    expect(screen.getByText(/VIPs EU/)).toBeInTheDocument();
    expect(screen.getByText('segments.create')).toBeInTheDocument();
  });

  it('renders warnings', () => {
    render(<ActionPreviewCard {...baseProps} />);
    expect(screen.getByText(/Overlaps 62%/)).toBeInTheDocument();
  });

  it('Confirm calls onConfirm', async () => {
    const onConfirm = vi.fn();
    render(<ActionPreviewCard {...baseProps} onConfirm={onConfirm} />);
    await userEvent.click(screen.getByRole('button', { name: /confirm/i }));
    expect(onConfirm).toHaveBeenCalledWith(undefined);
  });

  it('destructive variant requires typed name', async () => {
    const onConfirm = vi.fn();
    render(<ActionPreviewCard {...baseProps} destructive entityName="VIPs EU" onConfirm={onConfirm} />);
    const confirmBtn = screen.getByRole('button', { name: /confirm/i });
    expect(confirmBtn).toBeDisabled();
    await userEvent.type(screen.getByPlaceholderText(/VIPs EU/), 'VIPs EU');
    expect(confirmBtn).not.toBeDisabled();
    await userEvent.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalledWith('VIPs EU');
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-console && yarn test src/components/cdp-ai/ActionPreviewCard`
Expected: FAIL.

- [ ] **Step 3: Write the component**

```tsx
// src/components/cdp-ai/ActionPreviewCard/index.tsx
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export interface ActionPreviewCardProps {
  actionId: string;
  summary: string;
  affectedCount?: number;
  warnings?: string[];
  destructive?: boolean;
  entityName?: string;
  onConfirm: (typedName?: string) => void;
  onCancel: () => void;
  onEdit?: () => void;
  isLoading?: boolean;
}

export function ActionPreviewCard(props: ActionPreviewCardProps) {
  const { t } = useTranslation('console-ai');
  const [typed, setTyped] = useState('');
  const canConfirm = props.destructive ? typed === props.entityName : true;

  return (
    <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3 text-sm">
      <div className="flex justify-between items-center mb-2">
        <span className="font-semibold">{props.summary}</span>
        <span className="text-xs px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono">{props.actionId}</span>
      </div>

      {typeof props.affectedCount === 'number' && (
        <div className="text-xs opacity-75 mb-1">
          {t('preview.matchCount', { count: props.affectedCount })}
        </div>
      )}

      {props.warnings && props.warnings.length > 0 && (
        <ul className="text-xs text-amber-300 space-y-0.5 mb-2">
          {props.warnings.map((w, i) => <li key={i}>⚠ {w}</li>)}
        </ul>
      )}

      {props.destructive && props.entityName && (
        <div className="mb-2">
          <label className="block text-xs opacity-70 mb-1">
            {t('preview.destructiveTypeName', { entityType: props.entityName })}
          </label>
          <input
            value={typed}
            onChange={e => setTyped(e.target.value)}
            placeholder={props.entityName}
            className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-sm"
          />
        </div>
      )}

      <div className="flex gap-2 mt-2">
        <button onClick={props.onCancel} disabled={props.isLoading}
                className="flex-1 rounded border border-white/15 bg-white/5 px-3 py-1 text-sm">
          {t('preview.cancel')}
        </button>
        {props.onEdit && (
          <button onClick={props.onEdit} disabled={props.isLoading}
                  className="flex-1 rounded border border-white/15 bg-white/5 px-3 py-1 text-sm">
            {t('preview.edit')}
          </button>
        )}
        <button
          onClick={() => props.onConfirm(props.destructive ? typed : undefined)}
          disabled={!canConfirm || props.isLoading}
          className={`flex-1 rounded px-3 py-1 text-sm font-semibold ${
            props.destructive
              ? 'border border-rose-500/60 bg-rose-500/15 text-rose-200 disabled:opacity-50'
              : 'border border-emerald-500/60 bg-emerald-500/20 text-emerald-200 disabled:opacity-50'
          }`}
        >
          {t('preview.confirm')}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run, expect pass**

Run: `cd botbat-console && yarn test src/components/cdp-ai/ActionPreviewCard`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
cd botbat-console && git add src/components/cdp-ai/ActionPreviewCard && git commit -m "feat(035): add ActionPreviewCard component"
```

---

### Task 33: Create `CopilotPanel` component

**Files:**
- Create: `[console] src/components/cdp-ai/CopilotPanel/index.tsx`
- Create: `[console] src/components/cdp-ai/CopilotPanel/MessageList.tsx`
- Create: `[console] src/components/cdp-ai/CopilotPanel/InputBar.tsx`
- Test: `[console] src/components/cdp-ai/CopilotPanel/CopilotPanel.test.tsx`

- [ ] **Step 1: Write the test**

```tsx
// src/components/cdp-ai/CopilotPanel/CopilotPanel.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CopilotPanel } from './index';
import { cdpAiStore } from '../../../stores/cdpAiStore';

vi.mock('../../../services/console-ai.service', () => ({
  consoleAiService: {
    startSession: vi.fn().mockResolvedValue({ sessionId: 's1' }),
    postMessage: vi.fn().mockResolvedValue({ kind: 'text', text: 'hello back' }),
    executeAction: vi.fn(),
  },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'en' } }),
}));

describe('CopilotPanel', () => {
  it('shows the title and input', () => {
    cdpAiStore.reset();
    render(<CopilotPanel pageContext="/cdp/segments" />);
    expect(screen.getByText('panel.title')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('panel.placeholder')).toBeInTheDocument();
  });

  it('sends a message and renders the assistant text reply', async () => {
    cdpAiStore.reset();
    render(<CopilotPanel pageContext="/cdp/segments" />);
    await userEvent.type(screen.getByPlaceholderText('panel.placeholder'), 'hi');
    await userEvent.keyboard('{Enter}');
    expect(await screen.findByText('hello back')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run, expect failure**

Run: `cd botbat-console && yarn test src/components/cdp-ai/CopilotPanel`
Expected: FAIL.

- [ ] **Step 3: Write `MessageList.tsx`**

```tsx
// src/components/cdp-ai/CopilotPanel/MessageList.tsx
import { observer } from 'mobx-react-lite';
import { cdpAiStore } from '../../../stores/cdpAiStore';
import { ActionPreviewCard } from '../ActionPreviewCard';

export const MessageList = observer(() => (
  <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
    {cdpAiStore.messages.map((m, i) => {
      if (m.role === 'user') {
        return <div key={i} className="ms-auto max-w-[88%] rounded bg-white/8 px-2 py-1 text-sm">{m.content}</div>;
      }
      if (m.kind === 'text') {
        return <div key={i} className="max-w-[88%] rounded bg-sky-500/10 px-2 py-1 text-sm">{m.content}</div>;
      }
      if (m.kind === 'tool') {
        return <div key={i} className="max-w-[88%] rounded bg-emerald-500/10 px-2 py-1 text-sm">✓ {m.summary}</div>;
      }
      return <div key={i} className="max-w-[88%] rounded bg-rose-500/10 px-2 py-1 text-sm text-rose-200">{m.message}</div>;
    })}
    {cdpAiStore.pendingPreview && (
      <ActionPreviewCard
        actionId={cdpAiStore.pendingPreview.actionId}
        summary={cdpAiStore.pendingPreview.summary}
        affectedCount={cdpAiStore.pendingPreview.affectedCount}
        warnings={cdpAiStore.pendingPreview.warnings}
        destructive={cdpAiStore.pendingPreview.destructive}
        onConfirm={(name) => cdpAiStore.confirm(name)}
        onCancel={() => cdpAiStore.cancel()}
        isLoading={cdpAiStore.isSending}
      />
    )}
  </div>
));
```

- [ ] **Step 4: Write `InputBar.tsx`**

```tsx
// src/components/cdp-ai/CopilotPanel/InputBar.tsx
import { observer } from 'mobx-react-lite';
import { useTranslation } from 'react-i18next';
import { cdpAiStore } from '../../../stores/cdpAiStore';

export const InputBar = observer((props: { pageContext?: string }) => {
  const { t, i18n } = useTranslation('console-ai');
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cdpAiStore.draft.trim() || cdpAiStore.isSending) return;
    cdpAiStore.send(cdpAiStore.draft, { pageContext: props.pageContext, userLanguage: i18n.language });
  };
  return (
    <form onSubmit={onSubmit} className="border-t border-white/10 p-2">
      <input
        type="text"
        value={cdpAiStore.draft}
        onChange={e => cdpAiStore.setDraft(e.target.value)}
        placeholder={t('panel.placeholder')}
        disabled={cdpAiStore.isSending}
        className="w-full bg-white/5 border border-white/10 rounded px-2 py-1.5 text-sm focus:outline-none focus:border-sky-500/60"
      />
    </form>
  );
});
```

- [ ] **Step 5: Write `CopilotPanel/index.tsx`**

```tsx
// src/components/cdp-ai/CopilotPanel/index.tsx
import { observer } from 'mobx-react-lite';
import { useTranslation } from 'react-i18next';
import { cdpAiStore } from '../../../stores/cdpAiStore';
import { MessageList } from './MessageList';
import { InputBar } from './InputBar';

export interface CopilotPanelProps { pageContext?: string; }

export const CopilotPanel = observer((props: CopilotPanelProps) => {
  const { t } = useTranslation('console-ai');
  if (!cdpAiStore.isPanelOpen) return null;
  return (
    <aside className="flex flex-col w-[340px] border-s border-white/10 bg-slate-900/40">
      <header className="flex items-center justify-between px-3 py-2 border-b border-white/10">
        <span className="text-sm font-semibold">✨ {t('panel.title')}</span>
        <button onClick={() => cdpAiStore.togglePanel()} className="text-xs opacity-60 hover:opacity-100">×</button>
      </header>
      <MessageList />
      <InputBar pageContext={props.pageContext} />
    </aside>
  );
});
```

- [ ] **Step 6: Run, expect pass**

Run: `cd botbat-console && yarn test src/components/cdp-ai/CopilotPanel`
Expected: PASS, 2 tests.

- [ ] **Step 7: Commit**

```bash
cd botbat-console && git add src/components/cdp-ai/CopilotPanel && git commit -m "feat(035): add CopilotPanel component (chat UI)"
```

---

### Task 34: Mount CopilotPanel in CDP layout

**Files:**
- Modify: `[console] src/pages/cdp/index.tsx` (or the CDP layout component — verify)
- Modify: `[console] src/i18n.ts` (add `console-ai` namespace)

- [ ] **Step 1: Locate the CDP layout**

Run: `cd botbat-console && head -40 src/pages/cdp/index.tsx`. Identify the wrapping layout.

- [ ] **Step 2: Add `console-ai` to i18n namespaces**

In `src/i18n.ts` find the `ns: [...]` array and add `'console-ai'`.

- [ ] **Step 3: Mount the panel in the CDP layout**

Modify the component that wraps all `/cdp/*` routes:
```tsx
import { CopilotPanel } from '../../components/cdp-ai/CopilotPanel';
import { useLocation } from 'react-router-dom';

// inside the layout's return:
const location = useLocation();
return (
  <div className="flex h-full">
    <main className="flex-1 min-w-0">{children}</main>
    <CopilotPanel pageContext={location.pathname} />
  </div>
);
```

(Adapt to actual layout shape — the existing CDP layout may already use a flex/grid wrapper.)

- [ ] **Step 4: Manually run dev server**

Run: `cd botbat-console && yarn dev`. Navigate to `/cdp/segments`. Verify the panel renders on the right and is RTL-aware (switch language to Arabic via the existing language switcher; verify the panel docks to the left, header is RTL).

- [ ] **Step 5: Commit**

```bash
cd botbat-console && git add src/pages/cdp src/i18n.ts && git commit -m "feat(035): mount CopilotPanel in CDP layout"
```

---

### Task 35: Add RTL snapshot test for CopilotPanel + ActionPreviewCard

**Files:**
- Create: `[console] src/components/cdp-ai/__snapshots__/rtl.test.tsx`

- [ ] **Step 1: Write the snapshot test**

```tsx
// src/components/cdp-ai/__snapshots__/rtl.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { CopilotPanel } from '../CopilotPanel';
import { ActionPreviewCard } from '../ActionPreviewCard';
import { cdpAiStore } from '../../../stores/cdpAiStore';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'ar' } }),
}));

describe('RTL snapshots', () => {
  it('CopilotPanel in RTL', () => {
    cdpAiStore.reset();
    const { container } = render(<div dir="rtl"><CopilotPanel pageContext="/cdp/segments" /></div>);
    expect(container.firstChild).toMatchSnapshot();
  });

  it('ActionPreviewCard destructive in RTL', () => {
    const { container } = render(
      <div dir="rtl">
        <ActionPreviewCard
          actionId="segments.delete" summary="ds" destructive entityName="VIPs"
          onConfirm={() => {}} onCancel={() => {}}
        />
      </div>,
    );
    expect(container.firstChild).toMatchSnapshot();
  });
});
```

- [ ] **Step 2: Run, expect pass (creates snapshots)**

Run: `cd botbat-console && yarn test src/components/cdp-ai/__snapshots__`
Expected: PASS — snapshot files created.

- [ ] **Step 3: Commit**

```bash
cd botbat-console && git add src/components/cdp-ai/__snapshots__ && git commit -m "test(035): RTL snapshots for CopilotPanel and ActionPreviewCard"
```

---

### Task 36: Manual smoke test — segments.create end-to-end through the UI

> Not a coded test; explicit manual gate before moving to bulk action implementation.

- [ ] **Step 1: Start the apis**

Run: `cd botbat-apis && yarn start:dev`. Confirm the new endpoints respond (check `/console-ai/sessions` is registered in the routes log).

- [ ] **Step 2: Start the console**

Run: `cd botbat-console && yarn dev`. Open the browser at `/cdp/segments`.

- [ ] **Step 3: Verify the flow**

Type "create a segment of cart abandoners last 7 days". Verify:
1. Loading indicator appears.
2. AI returns a preview card (action id chip = `segments.create`, an affected count, Cancel/Confirm buttons).
3. Click **Confirm** → success message appears in the chat panel; the new segment shows up in the segments list (refresh if not auto-refetched).
4. Switch language to Arabic. Repeat with: "أنشئ شريحة من تاركي عربات التسوق خلال آخر 7 أيام". Confirm Arabic preview text and successful execution.

- [ ] **Step 4: Document results**

Append a short note to a working-doc file or commit message with screenshots if useful. No code commit unless issues found and fixed.

---

## Phase 6 — Remaining segments actions (6 actions)

Each task in this phase follows the canonical recipe from Task 12:
- Write the failing test (`<action>.action.spec.ts`) asserting id/metadata, paramsSchema accepts known-good and rejects known-bad, has fewShotExamples, has console hints (where relevant), preview/execute call the right service.
- Run; expect FAIL.
- Write the action file and add to `catalog/segments/index.ts`.
- Run; expect PASS.
- Add curated-prompt entries to `[console] public/locales/{en,ar}/console-ai.json` under `examples.segments.<action>.*` and `actions.segments.<action>` for the label.
- Commit: `feat(035): add segments.<action> action`.

> **Reminder:** the existing `SegmentsService` API can be confirmed by reading `src/modules/cdp/cdp-segments/segmentation.service.ts`. Adapt method names if they differ from those used below (`list`, `update`, `previewMatch`, `recalculate`, `archive`, `remove`).

### Task 37: `segments.list` action

`catalog/segments/list.action.ts`:
```ts
import { z } from 'zod';
import type { CdpAction } from '../../types';

export const ListSegmentsParamsSchema = z.object({
  filter: z.string().optional(),
  limit: z.number().int().min(1).max(200).default(50),
});
export type ListSegmentsParams = z.infer<typeof ListSegmentsParamsSchema>;

export const listSegmentsAction: CdpAction<ListSegmentsParams> = {
  id: 'segments.list', domain: 'segments', verb: 'read',
  mutating: false, destructive: false,
  i18nKey: 'console-ai.actions.segments.list',
  llmDescription: 'List existing segments. Use to find segments by name or filter, or to get an overview of available audiences.',
  paramsSchema: ListSegmentsParamsSchema,
  systemPromptFragment: 'When the user asks "what segments do I have" or "show me X segments", use this.',
  fewShotExamples: [
    { userInput: 'show me my segments', parsedAction: { id: 'segments.list', params: { limit: 50 } } },
    { userInput: 'find segments containing "vip"', parsedAction: { id: 'segments.list', params: { filter: 'vip', limit: 50 } } },
  ],
  requiredPermission: 'cdp.segments.read',
  execute: async (params, ctx) => {
    const items = await (ctx.cdp.segments as any).list({
      organizationId: ctx.organizationId, filter: params.filter, limit: params.limit,
    });
    return { ok: true, data: items, auditPayload: { count: items.length } };
  },
  console: {
    paramsHints: [
      { path: 'filter', editor: 'text', pii: 'none' },
      { path: 'limit', editor: 'number', pii: 'none', defaultValue: 50 },
    ],
    curatedPrompts: [
      { i18nKey: 'console-ai.examples.segments.list.all' },
      { i18nKey: 'console-ai.examples.segments.list.containing' },
      { i18nKey: 'console-ai.examples.segments.list.recent' },
    ],
    preview: async () => ({ summary: 'List segments' }),
    pageContextHooks: ['/cdp/segments'],
  },
  chatbot: { subToolToggleKey: 'segments_list' },
};
```

Test (`list.action.spec.ts`): assert id, schema accepts/rejects, 2 examples, list() called on execute.

Locale entries (`en/console-ai.json` add):
```json
"actions.segments.list": "List segments",
"examples.segments.list.all": "Show me all my segments",
"examples.segments.list.containing": "Find segments containing {term}",
"examples.segments.list.recent": "Show segments created in the last 30 days"
```
And matching AR strings.

Commit: `feat(035): add segments.list action`.

### Task 38: `segments.update` action

`catalog/segments/update.action.ts` — params: `{ id: string, name?: string, description?: string, conditions?: tree, activate?: boolean }`. Execute calls `segments.update(id, fields)`. Add `console.concurrencyCheck = { entityType: 'segment', entityIdParamPath: 'id' }` so updatedAt is captured at preview. Curated prompts: "Rename segment X to Y", "Update conditions of segment X". Permission: `cdp.segments.update`.

### Task 39: `segments.preview` action

Read-only: params `{ conditions: tree }`. Calls `segments.previewMatch`. Returns count + sample profiles. mutating: false. Permission: `cdp.segments.read`. Curated prompts: "How many cart abandoners are there?", "Preview a segment of high-value EU customers".

### Task 40: `segments.recalculate` action

Mutating, long-running. Params: `{ id: string }`. Execute returns `{ ok, jobId }` from `segments.recalculate(id)` (which kicks off a BullMQ job — verify the existing service exposes a job-id-returning method; if not, document the API extension needed). Permission: `cdp.segments.update`.

### Task 41: `segments.archive` action

Mutating but reversible. Params: `{ id: string }`. Calls `segments.archive(id)`. Curated: "Archive the cart abandoners segment". Permission: `cdp.segments.update`. concurrencyCheck.

### Task 42: `segments.delete` action

**Destructive.** Params: `{ id: string }`. Calls `segments.remove(id)`. Set `destructive: true` in the core. The orchestrator will require typed entity name in the previewToken. Curated: "Delete segment X". Permission: `cdp.segments.delete`. concurrencyCheck.

> All 6 tasks share the identical TDD structure. Confirm `SEGMENTS_ACTIONS` exports all 7 segment actions (`createSegmentAction` + the 6 above). Run `yarn test src/modules/cdp-action-registry/catalog/segments` between each — the contract test from Task 13 keeps everything honest.

---

## Phase 7 — Profiles domain (8 actions)

Same recipe per action. Profile-specific notes: profile params with email, phone, name should use `pii: 'high'` in `paramsHints`. Profile-page InlineActionButtons surface on `/cdp/profile/:id`.

### Task 43: `profiles.search` action

Params: `{ query: string, limit?: number }`. Read. Calls `profiles.search(query, limit)`. Curated: "Find profiles containing 'gmail.com'", "Show profiles with VIP label". Permission: `cdp.profiles.read`. `paramsHints[].pii`: `query` is `'high'` (may contain emails).

### Task 44: `profiles.get` action

Params: `{ profileId: string }`. Read. Calls `profiles.findOne(id)`. `pageContextHooks: ['/cdp/profile/:id']`. Curated: "Summarize this profile", "Show me details for this customer".

### Task 45: `profiles.create` action

Params: `{ email?, phone?, firstName?, lastName?, attributes? }` (Zod `.refine()` ensures at least one identifier). Calls `profiles.create(data)`. **Mutating, not destructive.** All identifier fields `pii: 'high'`. Permission: `cdp.profiles.create`.

### Task 46: `profiles.update_attributes` action

Params: `{ profileId: string, attributes: Record<string, unknown> }`. Mutating. concurrencyCheck. Permission: `cdp.profiles.update`. Curated: "Update tier to gold for customer X".

### Task 47: `profiles.assign_label` action

Params: `{ profileId: string, labelId: string }`. Mutating, low-risk. Calls `labels.assignToProfile(profileId, labelId)` (verify method name in `labels.service.ts`). Permission: `cdp.profiles.update`. Curated: "Tag this customer as VIP".

### Task 48: `profiles.remove_label` action

Symmetric to assign. Calls `labels.removeFromProfile(profileId, labelId)`.

### Task 49: `profiles.merge` action

Params: `{ primaryProfileId: string, secondaryProfileId: string }`. Mutating. Calls `identity.mergeProfiles(...)`. Permission: `cdp.profiles.update`. Heavy preview: warns about events being reattributed. Curated: "Merge duplicate profiles for jane@example.com".

### Task 50: `profiles.delete` action

**Destructive.** Params: `{ profileId: string }`. Calls `profiles.remove(id)` which already emits the `cdp.profile.deleted` event from Task 11. concurrencyCheck. Permission: `cdp.profiles.delete`. Curated: "Delete profile X".

---

## Phase 8 — Events domain (4 actions)

### Task 51: `events.list` action

Params: `{ profileId?: string, eventType?: string, since?: ISO date, limit?: number }`. Read. Calls `events.list(filter)`. Curated: "Show events for this profile", "Show all 'purchase' events last 7 days". Permission: `cdp.events.read`.

### Task 52: `events.summarize` action

Read, analytical. Params: `{ window: 'day' | 'week' | 'month' | 'quarter' }`. Calls `events.summarize(window, orgId)` — may need a new helper on `EventsService`; if so add a small method that aggregates `count by eventType` over the window. Curated: "Summarize this week's activity". Permission: `cdp.events.read`.

### Task 53: `events.track` action

Mutating. Params: `{ profileId: string, eventType: string, properties?: Record<string, unknown> }`. Calls `events.track(...)`. Inherits the existing chatbot `event_tracking` toggle key. Permission: `cdp.events.create`.

### Task 54: `events.retention_lookup` action

Read. Params: `{ cohortDefinition: tree, periods: number }`. Calls existing event retention service or extends it. Permission: `cdp.events.read`. (If retention helper isn't yet implemented, surface that as a non-blocker by returning a "not yet supported" stub and tracking it in §11 of the design's open questions.)

---

## Phase 9 — Labels domain (5 actions)

### Task 55: `labels.list`
Params: none. Calls `labels.list(orgId)`. Curated: "Show all my labels". Permission: `cdp.labels.read`.

### Task 56: `labels.create`
Params: `{ name: string, color?: string }`. Calls `labels.create(...)`. Permission: `cdp.labels.create`. Mutating.

### Task 57: `labels.update`
Params: `{ id: string, name?: string, color?: string }`. concurrencyCheck. Permission: `cdp.labels.update`.

### Task 58: `labels.delete`
Destructive. Params: `{ id: string }`. concurrencyCheck. Curated: "Delete the X label". Permission: `cdp.labels.delete`.

### Task 59: `labels.bulk_assign`
Params: `{ labelId: string, profileIds: string[] }` (max 1000). Calls `labels.bulkAssign(...)`. Mutating, large blast radius — preview warns when `profileIds.length > 100`. Permission: `cdp.labels.update`.

---

## Phase 10 — Lists domain (5 actions)

### Task 60: `lists.list`
Read. Permission: `cdp.lists.read`.

### Task 61: `lists.create`
Params: `{ name: string, description?: string }`. Permission: `cdp.lists.create`. Mutating.

### Task 62: `lists.update`
Params: `{ id, name?, description? }`. concurrencyCheck. Permission: `cdp.lists.update`.

### Task 63: `lists.add_members`
Params: `{ listId: string, profileIds: string[] }`. Maps to existing chatbot `list_management` toggle (alongside `lists.remove_members`). Permission: `cdp.lists.update`.

### Task 64: `lists.remove_members`
Symmetric. Permission: `cdp.lists.update`.

---

## Phase 11 — TemplateLibrary + InlineActionButton + Cmd+K

### Task 65: Add `consoleAiPreferencesService` (favorites/recents persistence)

**Files:**
- Modify: `[apis] prisma/schema.prisma` (add `ConsoleAiUserPreferences` model)
- Create: `[apis] src/modules/console-ai/preferences/preferences.service.ts`
- Create: `[apis] src/modules/console-ai/preferences/preferences.controller.ts`
- Create: `[console] src/services/console-ai-preferences.service.ts`

Prisma model:
```prisma
model ConsoleAiUserPreferences {
  id              String   @id @default(cuid())
  organizationId  String
  userId          String   @unique
  favorites       String[]                @default([])  // action ids
  recents         Json     @default("[]")               // [{ actionId, lastUsed }]
  updatedAt       DateTime @updatedAt
  @@index([organizationId])
}
```

Backend service: `getPreferences(userId)`, `addFavorite(userId, actionId)`, `removeFavorite(...)`, `recordRecent(userId, actionId)`.

Controller endpoints: `GET /console-ai/preferences`, `POST /console-ai/preferences/favorites`, `DELETE /console-ai/preferences/favorites/:actionId`.

Migration: `yarn prisma migrate dev --name add_console_ai_preferences`. Commit.

### Task 66: Create `TemplateLibrary` modal

**Files:**
- Create: `[console] src/components/cdp-ai/TemplateLibrary/index.tsx`
- Create: `[console] src/components/cdp-ai/TemplateLibrary/TemplateCard.tsx`
- Create: `[console] src/components/cdp-ai/TemplateLibrary/SlotFillForm.tsx`
- Create: `[console] src/components/cdp-ai/TemplateLibrary/TemplateLibrary.test.tsx`

Behavior: receives `actions` prop (a flat array of `ConsoleActionView`), groups by domain, sidebar with All/Favorites/Recents/domain filters, search field at top, each card shows label + action id chip + slot count + mutating warning. Multi-slot click opens `SlotFillForm`; single-slot or no-slot click drops the prompt into `cdpAiStore.draft` and triggers send.

Test asserts: renders cards, filter narrows, search narrows, clicking single-slot template populates draft, clicking multi-slot template renders the slot form.

Commit: `feat(035): add TemplateLibrary modal`.

### Task 67: Add a registry endpoint to expose actions to the frontend

**Files:**
- Modify: `[apis] src/modules/console-ai/console-ai.controller.ts` (add `GET /console-ai/actions`)
- Create: `[console] src/services/console-ai-actions.service.ts` (fetcher + react-query hook)

Endpoint returns `ConsoleActionView[]` filtered by user permissions and optional `pageContext`. Client caches via TanStack React Query with `staleTime: 5min` (since registry is static-per-deploy, cache aggressively).

Commit: `feat(035): expose action catalog to frontend`.

### Task 68: Add Cmd+K global keyboard handler that opens TemplateLibrary

**Files:**
- Create: `[console] src/components/cdp-ai/CommandPaletteShortcut.tsx`
- Modify: `[console] src/App.tsx` (mount the shortcut globally)

Component is empty UI, attaches a window keydown listener for `Cmd/Ctrl + K`, sets a MobX flag `cdpAiStore.isLibraryOpen = true`. Modal reads that flag.

Commit: `feat(035): add Cmd+K shortcut for TemplateLibrary`.

### Task 69: Add `InlineActionButton` component

**Files:**
- Create: `[console] src/components/cdp-ai/InlineActionButton/index.tsx`

Receives `pageContext`, fetches actions filtered by `pageContextHooks` matching the current route, renders as a button or dropdown menu. Single-action → button; multi-action → DropdownMenu with one item per action. Click drops the action's first curated prompt into `cdpAiStore.draft` (or, if no slots, sends directly).

Commit: `feat(035): add InlineActionButton component`.

### Task 70: Surface InlineActionButton on `/cdp/segments`

**Files:**
- Modify: `[console] src/pages/cdp/segments/index.tsx`

Add `<InlineActionButton pageContext="/cdp/segments" />` to the toolbar next to existing buttons. Manual smoke verifies:
- Clicking it opens AI options for segment-context actions (suggest/explain/clone).

Commit: `feat(035): surface InlineActionButton on segments page`.

### Task 71: Surface InlineActionButton on `/cdp/profile/:id`

Same as Task 70 but for the profile detail page. Permission: `cdp.profiles.read` etc.

### Task 72: Surface InlineActionButton on Events / Labels / Lists pages

Three small modifications. Each adds the button to the toolbar of its respective listing page, using the right `pageContext`.

Commit: `feat(035): surface InlineActionButton on events, labels, lists pages`.

---

## Phase 12 — Chatbot tool-engine migration

### Task 73: Refactor `cdp-tool.service.ts` to read from registry

**Files:**
- Modify: `[apis] src/modules/ai-chatbot/tool-engine/tools/cdp-tool.service.ts`
- Modify: `[apis] src/modules/ai-chatbot/ai-chatbot.module.ts`

- [ ] **Step 1: Read existing service** to capture current behavior — keep as reference.
- [ ] **Step 2: Refactor `CDPToolService.execute`** to:
  1. Look up the action via `registry.get(operation)` where `operation` is the action id.
  2. If not found, fall back to `OLD_KEY_TO_ACTION_ID[operation]` from `chatbot-tool.adapter.ts` and route to the first id (with documented fallback for `list_manage` → `add_members` based on `data.action`).
  3. Verify chatbot toggle: `toolConfig.tools.cdp.subTools[oldKey]` (preserves backwards compat).
  4. Call `action.execute(data, ctx)` — context built via `ActionCtxBuilderService` (inject it).

Keep the existing public input shape (`{ operation, data }`) for chatbot configurations in production.

- [ ] **Step 3: Update existing `cdp-tool.service.spec.ts`**

The existing test asserts the 4 hardcoded ops behave correctly. Re-point to the new service: replace internal mocks with mocks over `ProfilesService`/`SegmentsService`/`EventsService`/`ListsService` (the same services the registry actions call). All existing assertions must still pass.

- [ ] **Step 4: Run** `yarn test src/modules/ai-chatbot/tool-engine` — expect PASS.

- [ ] **Step 5: Commit**: `refactor(035): chatbot CdpToolService now reads from cdp-action-registry`.

### Task 74: Validate backward compat for production chatbot configs

**Files:**
- Create: `[apis] test/console-ai/chatbot-backcompat.e2e-spec.ts`

Test that a fixture chatbot with `toolConfig.tools.cdp.subTools.profile_lookup = true, segment_check = true` can still invoke those operations with the original input shape (`{ operation: 'profile_lookup', data: { email: 'x@y.z' } }`) and get the same results as before.

Commit: `test(035): backward-compat for existing chatbot CDP configs`.

### Task 75: Verify all 5 chatbot-eligible registry actions have correct `subToolToggleKey`

Audit task: grep `subToolToggleKey` across all catalog files; ensure the keys align with the documented backward-compat table (Task 6). Adjust if anything drifted. Commit any fixes.

### Task 76: Document the migration in chatbot's existing docs

**Files:**
- Modify: `[apis] src/modules/ai-chatbot/docs/<existing-tools-doc.md>` (find via `grep -l "CDPToolService" src/modules/ai-chatbot/docs`)

Add a section noting that the 4-op `CDPToolService` is now backed by the shared registry; add the old-to-new mapping table; note new actions (24 more) are now invokable when their `subToolToggleKey` is enabled in `toolConfig`.

Commit: `docs(035): document chatbot CDP tool migration`.

---

## Phase 13 — LLM golden contract tests

### Task 77: Set up the golden test runner

**Files:**
- Create: `[apis] test/llm-contracts/runner.ts`
- Create: `[apis] test/llm-contracts/console-ai/console-ai.golden.spec.ts`

Runner reads each `*.golden.jsonl` file, builds an OrchestratorService against a real (not mocked) `AITextService`, sends each input as a message, asserts the parsed action id matches `expectedActionId`, and asserts each `expectedParams` field's wildcard or exact match.

Wrap in an `LLM_CONTRACT=1`-gated `describe.skip` block — only runs when the env var is set.

Commit: `test(035): scaffold LLM golden contract runner`.

### Task 78–84: Author the 10 golden files

One task per file (`segments.create`, `profiles.search`, `profiles.merge`, `segments.preview`, `segments.recalculate`, `events.summarize`, `labels.bulk_assign`, `lists.add_members`, `ambiguous`, `refusal`). Each line: `{ "input": "...", "expectedActionId": "...", "expectedParams": {...} }`. Half EN, half AR per file. Counts per design's table (15, 12, 8, 10, 6, 8, 6, 6, 10, 6).

Commit: one per file (`test(035): add golden contract — segments.create`, etc.).

### Task 85: Add a CI workflow that runs LLM contracts nightly

**Files:**
- Create: `[apis] .github/workflows/llm-contracts.yml`

Schedule: cron `0 4 * * *` (04:00 UTC). Job runs `LLM_CONTRACT=1 yarn test:e2e --testPathPattern=llm-contracts` against the real Gemini provider. Posts a summary comment on a tracking issue if pass-rate < 90% per file.

Commit: `ci(035): add nightly LLM contract workflow`.

### Task 86: Verify pass rate locally

Run: `cd botbat-apis && LLM_CONTRACT=1 yarn test:e2e --testPathPattern=llm-contracts`. Expected: ≥90% pass per file. If below threshold for any file, refine the action's `systemPromptFragment` and/or `fewShotExamples` and re-run. Commit prompt refinements as `fix(035): tighten <action> system prompt for golden contract pass rate`.

---

## Phase 14 — Playwright E2E + frontend test framework gap-fill

### Task 87: Install Playwright in botbat-console

**Files:**
- Modify: `[console] package.json`
- Create: `[console] playwright.config.ts`
- Create: `[console] tests/e2e/.gitkeep`

```bash
cd botbat-console && yarn add -D @playwright/test@^1.48.0 && npx playwright install chromium
```

`playwright.config.ts`:
```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: 1,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'yarn dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
  },
});
```

Add scripts:
```json
"test:e2e": "playwright test",
"test:e2e:ui": "playwright test --ui"
```

Commit: `chore(035): add Playwright for E2E`.

### Task 88: E2E flow #1 — segments.create on `/cdp/segments`

**Files:**
- Create: `[console] tests/e2e/cdp-ai-segments-create.spec.ts`

Steps: log in (use existing test-user fixtures or env-based login if one exists; otherwise add a small login helper), navigate to `/cdp/segments`, type "create a segment of cart abandoners last 7 days" into the Copilot panel, click Confirm on the preview card, assert success message in chat panel and the new segment appears in the list.

> Note: assumes a test user with `cdp.segments.create` permission and a backing test environment with profile data. Document required env vars (e.g., `E2E_USER_EMAIL`, `E2E_USER_PASSWORD`, `E2E_TEST_ORG_ID`).

Commit: `test(035): E2E segments.create flow`.

### Task 89: E2E flow #2 — Cmd+K → multi-slot template → confirm merge

Open Cmd+K, search "merge", click the multi-slot merge template, fill slots, send, confirm. Assert merge succeeded.

Commit: `test(035): E2E Cmd+K multi-slot template flow`.

### Task 90: E2E flow #3 — Arabic input + RTL layout

Switch the user's language to Arabic via the existing language switcher. Repeat Flow #1 with Arabic input "أنشئ شريحة من تاركي عربات التسوق خلال آخر 7 أيام". Assert RTL direction on the panel (`dir=rtl` on outer wrapper), Arabic preview text, Arabic success message.

Commit: `test(035): E2E Arabic + RTL flow`.

### Task 91: Add Playwright run to PR CI

**Files:**
- Modify: `[console] .github/workflows/<existing-CI-yaml>`

Add a `playwright-tests` job: cache deps, run `yarn test:e2e`, upload trace artifact on failure.

Commit: `ci(035): run Playwright E2E on PRs`.

### Task 92: Verify component tests + RTL snapshots all green

Run: `cd botbat-console && yarn test`
Expected: all green.

If any RTL snapshot fails after upstream component changes, update via `yarn test -u` (only when intentional) and inspect the diff.

Commit any fixes: `fix(035): adjust RTL snapshots after component refinements`.

---

## Phase 15 — OTel dashboard + acceptance verification

### Task 93: Add the "CDP Copilot — usage & accuracy" dashboard panel

**Files:**
- Modify: existing observability dashboard config (locate via `grep -rn "console_ai\|grafana\|dashboard" -l` in observability dir)

Panels:
- Counter: `console_ai.action_executed{ok=true}` over time, by `actionId`
- Histogram: `console_ai.action_matched.latencyMs`, p50/p95
- Stacked bar: `console_ai.action_match_failed` by reason
- Token usage: `console_ai.token_usage` sum by day

Commit: `feat(035): add CDP Copilot OTel dashboard panel`.

### Task 94: Verify telemetry is reaching the dashboard

Run a manual flow (Task 36 again or any happy path), then check that the new metrics appear in the OTel back-end (Grafana / whatever is configured). Capture screenshots for the PR.

No code commit — manual verification.

### Task 95: Final acceptance against design §9.8

Walk through each acceptance bullet and tick off:

- [ ] All 29 actions have unit + integration tests
- [ ] LLM contract tests ≥90% pass on full golden set in EN + AR (Task 86)
- [ ] 3 Playwright E2E flows green (Tasks 88, 89, 90)
- [ ] Existing chatbot 4-op tests still pass after migration (Tasks 73, 74)
- [ ] RTL snapshot tests green (Task 35, 92)
- [ ] Telemetry events visible in OTel dashboard (Task 94)
- [ ] Manual: marketer can do all 29 actions via the UI in both EN and AR

If any acceptance fails, file a follow-up issue or fix before merging.

Final commit: `feat(035): CDP AI Copilot — implementation complete`. Open PR.

---

## Self-review notes

**Spec coverage (each requirement maps to a task):**

| Design section | Requirement | Task(s) |
|---|---|---|
| §3 Architecture | `cdp-action-registry` module | 2, 5, 6, 15 |
| §3 Architecture | `console-ai` module | 17–28 |
| §3 Architecture | Chatbot tool-engine extension | 73–76 |
| §3 Architecture | Frontend cdp-ai/ components | 32–34, 66–72 |
| §3 Architecture | New Prisma tables | 7, 65 |
| §4 Action shape | TypeScript interfaces | 3 |
| §4 Action shape | Adapters | 6 |
| §4 Action shape | Concrete example (segments.create) | 12 |
| §5 v1 catalog (29 actions) | Profiles 8 | 43–50 |
| §5 v1 catalog | Segments 7 | 12, 37–42 |
| §5 v1 catalog | Events 4 | 51–54 |
| §5 v1 catalog | Labels 5 | 55–59 |
| §5 v1 catalog | Lists 5 | 60–64 |
| §5.1 Migration | Old chatbot ops mapping | 6 (`OLD_KEY_TO_ACTION_ID`), 73, 74 |
| §6.1 UI components | CopilotPanel | 33 |
| §6.1 UI components | InlineActionButton | 69, 70, 71, 72 |
| §6.1 UI components | ActionPreviewCard | 32 |
| §6.1 UI components | TemplateLibrary | 66 |
| §6.1 UI components | cdpAiStore | 31 |
| §6.2 Cmd+K | Global shortcut | 68 |
| §6.3 i18n + RTL | Locale namespace | 14 |
| §6.3 i18n + RTL | Logical Tailwind props | 33 (CopilotPanel uses `border-s`, etc.); ongoing |
| §6.3 i18n + RTL | RTL snapshot tests | 35, 92 |
| §6.3 i18n + RTL | Locale linter extension | (assumed existing; verify in implementation) |
| §6.4 LLM language | "respond in same language" instruction | 20 (PromptAssemblerService) |
| §7.1 Mutation flow | All 16 steps | 21 (orchestrator), 23 (controller), 26 (SSE) |
| §7.2 Variants — read-only | Path collapses preview | 21 (orchestrator handles via mutating flag) |
| §7.2 Variants — ambiguous | Single round-trip | 21 (single retry; else falls to text) |
| §7.2 Variants — validation failure | 1 retry then surface | 21 |
| §7.2 Variants — permission denied | DENY audit | 21 |
| §7.2 Variants — long-running | jobId returned | 40 (segments.recalculate) |
| §7.2 Variants — destructive | typed name HMAC | 19 (PreviewTokenService), 32 (ActionPreviewCard) |
| §7.2 Variants — concurrent edits | updatedAt snapshot | 27 |
| §7.3 Latency | Targets noted | (observed via Task 94) |
| §8.1 Failure modes | Each handled | 21, 27 |
| §8.2 Telemetry | OTel events | 25, 93 |
| §8.3 Audit & persistence | 3 Prisma models | 7 |
| §8.4 PII / GDPR | Redaction + erasure | 8, 11 |
| §8.5 Out of scope | No rate limiting | (no task — explicitly skipped per memory) |
| §9.1 Unit tests | Per-component coverage | Throughout each task |
| §9.2 Integration | Round-trip per domain | 28; per-domain follow-ups in 37–64 use the same pattern |
| §9.3 LLM contract tests | Golden set + runner | 77–86 |
| §9.4 Frontend tests | Vitest + RTL | 29, 30, 31, 32, 33, 35, 92 |
| §9.5 E2E (Playwright) | 3 flows | 87–91 |
| §9.6 Migration safety | Existing tests re-pointed | 73, 74 |
| §9.7 i18n linter | Extension | (assumed existing — verify) |
| §9.8 Acceptance | Final checklist | 95 |
| §10 Decomposition stubs | Spec 036/037/038 | (out of plan scope; followed up after this) |
| §12 Implementation overview | Sequence | reflected in phase ordering |

**Placeholder scan:** none of "TBD", "TODO", "fill in", "implement later" appear in the plan text. Some tasks intentionally say "verify the existing service exposes ..." — that's verification, not a placeholder; the engineer's action is concrete (a `grep`, then either continue or extend the service with a documented method).

**Type consistency spot-check:**
- `CdpAction`, `CdpActionCore`, `CdpActionConsoleHints`, `CdpActionChatbotHints` defined in Task 3, used consistently in Tasks 5, 6, 12, 21, 27, 73.
- `ActionCtx` defined in Task 3, built in Task 15, consumed by every action's `execute`/`preview`.
- `PlanOutput` defined in Task 21, consumed by Task 30 (frontend client), Task 31 (store), Task 33 (UI).
- `previewToken`/`PreviewTokenPayload` defined in Task 19, extended in Task 27 with `concurrencySnapshot`.
- `ConsoleActionView` defined in Task 6 (console-ai adapter), consumed in Task 67 (registry endpoint) and Task 66 (TemplateLibrary).

No naming drift detected.

**Scope check:** ~95 tasks for foundation + 29 actions + UI + tests + chatbot migration + LLM contracts + dashboard. Borderline-large but cohesive. Each phase is a checkpointable unit. The plan can be paused at any phase boundary and re-resumed, especially after Phase 5 (working slice with `segments.create` end-to-end) or Phase 10 (all 29 actions wired but no template library yet).

---

## Plan complete

Plan saved to `specs/035-cdp-ai-copilot/plan.md`. Two execution options:

**1. Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration.

**2. Inline Execution** — Execute tasks in this session using `executing-plans`, batch execution with checkpoints.

Which approach?


