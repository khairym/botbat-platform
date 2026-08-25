# Feature 035 — CDP AI Copilot (Design)

**Status:** Design / brainstorm output — pending plan
**Created:** 2026-05-08
**Scope:** First of four specs. Covers the AI orchestration foundation plus 5 core CDP submodules (Profiles, Segments, Events, Labels, Lists). Three follow-up specs (036–038) reuse this foundation for the remaining 12 CDP submodules.

---

## 1. Goal

Give marketers in `botbat-console` an AI-driven way to interact with their customer data: a Copilot panel and inline AI affordances that let them describe intents in natural language ("create a segment of VIPs in EU inactive 30 days") and execute them against the existing CDP backend with structured preview-and-confirm safety.

The core deliverable is a **shared CDP action registry** — a single, typed catalog of every CDP capability with structured definitions and curated prompt templates, consumed by both the new console-side Copilot and the existing chatbot agent loop.

## 2. Non-goals

- Replacing existing CDP UI builders. The Copilot is additive; SegmentBuilder, ProfileImport, RuleEditor etc. continue to work directly.
- Covering all 17 CDP submodules in this spec. Out-of-scope submodules (Rules, Goals, Personas, Scoring, Consent, Identity, Scopes, Definitions, Profile-Properties, Profile-Session, Campaigns) ship in Specs 1–4.
- Console-v2 surface. CDP UI is fully built in `botbat-console` (React 18.2); console-v2 only has stubs. We design and ship in `botbat-console`.
- Per-feature AI rate-limiting or token cost caps. Platform-wide AI throttling is a separate initiative; this feature only emits telemetry that platform-level enforcement can later consume.
- Admin-editable prompt templates in v1. All curated prompts are authored in code. A future spec can add admin override.

## 3. Architecture

### 3.1 Module layout (Approach C — Shared Registry)

```
botbat-apis/
  src/modules/
    cdp-action-registry/        ← NEW (shared, single source of truth)
      action-registry.module.ts
      action-registry.service.ts
      types.ts
      catalog/
        profiles/*.action.ts    (8)
        segments/*.action.ts    (7)
        events/*.action.ts      (4)
        labels/*.action.ts      (5)
        lists/*.action.ts       (5)
      adapters/
        console-ai.adapter.ts   ← exposes paramsHints, curatedPrompts, preview
        chatbot-tool.adapter.ts ← exposes JSON Schema + sub-tool toggle keys

    console-ai/                 ← NEW (this spec's marketer-facing orchestrator)
      console-ai.module.ts
      console-ai.controller.ts
      orchestrator.service.ts
      prompt-assembler.service.ts
      preview-renderer.service.ts
      audit.service.ts
      session.service.ts

    ai-chatbot/tool-engine/     ← EXTENDED
      tools/cdp-tool.service.ts ← becomes a thin adapter over the registry

    ai-integration/             ← REUSED, no changes
      services/{ai-provider,ai-text}.service.ts

    cdp/*                       ← REUSED, no changes
      cdp-profiles, cdp-segments, cdp-events, cdp-labels, cdp-lists, ...

botbat-console/
  src/components/cdp-ai/        ← NEW
    CopilotPanel/
    InlineActionButton/
    ActionPreviewCard/
    TemplateLibrary/
  src/stores/
    cdpAiStore.ts               ← NEW (MobX)
  src/locales/
    en.json, ar.json            ← extended with console-ai.* namespace
```

### 3.2 Boundary discipline

- `cdp-action-registry` owns no CDP business logic. Every action's `execute()` and `preview()` delegates to existing `cdp/*` services.
- `console-ai` is an orchestration + persistence layer. It does not know how to query Unomi or write profiles directly.
- Action definitions split into a consumer-agnostic core (everyone reads) and per-consumer hints (`console`, `chatbot`) that adapters read selectively.

### 3.3 Why Approach C

Two consumers need this catalog:
1. The new `console-ai` orchestrator (marketer flow).
2. The existing `ai-chatbot/tool-engine/cdp-tool.service.ts` (end-customer chatbot — currently 4 hard-coded ops).

A shared registry means new CDP actions added once benefit both surfaces; the chatbot's CDP tool capabilities expand from 4 to ~29 as a side effect of this work; future CDP submodules (Specs 1–4) inherit both surfaces for free.

The cost is a slightly more carefully designed core/adapter split, which is worth it given the consumer count is bounded (we don't expect a third).

## 4. Action definition shape

### 4.1 TypeScript interface

```ts
// modules/cdp-action-registry/types.ts

export interface CdpActionCore<TParams = unknown> {
  id: string;                          // 'segments.create'
  domain: 'profiles' | 'segments' | 'events' | 'labels' | 'lists';
  verb: 'read' | 'create' | 'update' | 'delete' | 'analyze';
  mutating: boolean;
  destructive: boolean;

  i18nKey: string;                     // user-visible label key
  llmDescription: string;              // English; canonical input to LLM

  paramsSchema: ZodSchema<TParams>;
  systemPromptFragment: string;
  fewShotExamples: Array<{
    userInput: string;
    parsedAction: { id: string; params: TParams };
  }>;

  requiredPermission: string;          // CASL permission key

  execute: (params: TParams, ctx: ActionCtx) => Promise<ActionResult>;
}

export interface CdpActionConsoleHints<TParams = unknown> {
  paramsHints: ParamHint[];            // editor type + pii flag per param
  curatedPrompts: Array<{ i18nKey: string; fillableSlots?: string[] }>;
  preview: (params: TParams, ctx: ActionCtx) => Promise<ActionPreview>;
  pageContextHooks?: string[];         // route patterns where InlineActionButton appears
}

export interface CdpActionChatbotHints {
  subToolToggleKey: string;            // matches existing toolConfig.tools.cdp.subTools.*
}

export interface CdpAction<TParams = unknown> extends CdpActionCore<TParams> {
  console?: CdpActionConsoleHints<TParams>;
  chatbot?: CdpActionChatbotHints;
}

export interface ParamHint {
  path: string;
  editor: 'text' | 'number' | 'date' | 'toggle'
        | 'segment-rule-builder' | 'profile-picker' | 'label-picker'
        | 'list-picker' | 'event-type-picker' | 'select';
  pii: 'none' | 'low' | 'high';        // drives audit redaction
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
  jobId?: string;                      // for long-running async actions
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
```

### 4.2 Design decisions

- **`llmDescription` is English-only and lives in code.** The LLM's input language must be canonical; the `i18nKey` resolves to the user-visible label.
- **`paramsSchema` (Zod) is the canonical contract.** The chatbot adapter auto-derives JSON Schema from it (`zod-to-json-schema`); the console adapter feeds it into preview/confirm UI rendering with `paramsHints`.
- **`console?` and `chatbot?` are both optional.** Some actions only make sense for marketers (e.g., `segments.archive`), some for chatbots (e.g., `events.track` from end-customer interaction). The migration of existing chatbot ops marks them with both.
- **Permission gating is defense-in-depth.** Adapters pre-filter the action set per identity (so the LLM never sees actions the user can't run, and forbidden actions don't appear in the UI). The orchestrator re-checks authoritatively at preview AND at execute (steps 7 and 12 in §7.1) — the adapter pre-filter is an optimization, not a security boundary.

### 4.3 Concrete example — `segments.create`

```ts
// modules/cdp-action-registry/catalog/segments/create.action.ts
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
  paramsSchema: z.object({
    name: z.string().min(1).max(120),
    description: z.string().optional(),
    conditions: SegmentConditionTreeSchema,   // shared with existing SegmentBuilder
    activate: z.boolean().default(true),
  }),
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
          conditions: { /* condition tree literal */ },
          activate: true,
        },
      },
    },
    // 2-4 more examples per action
  ],
  requiredPermission: 'cdp.segments.create',
  execute: async (params, ctx) => {
    const seg = await ctx.cdp.segments.create({ ...params, ownerId: ctx.userId });
    return { ok: true, data: seg, auditPayload: { id: seg.id, name: seg.name } };
  },
  console: {
    paramsHints: [
      { path: 'conditions', editor: 'segment-rule-builder', pii: 'low' },
      { path: 'name', editor: 'text', pii: 'none',
        placeholderI18nKey: 'console-ai.hints.segment.name' },
      { path: 'activate', editor: 'toggle', pii: 'none', defaultValue: true },
    ],
    curatedPrompts: [
      { i18nKey: 'console-ai.examples.segments.create.vip-eu' },
      { i18nKey: 'console-ai.examples.segments.create.cart-abandoners' },
      // 5-10 per action
    ],
    preview: async (params, ctx) => {
      const matchCount = await ctx.cdp.segments.previewMatch(params.conditions, ctx.organizationId);
      return {
        summary: `Create segment "${params.name}" matching ${matchCount} profiles`,
        affectedCount: matchCount,
        diff: { name: params.name, conditionCount: countConditions(params.conditions) },
        warnings: matchCount === 0 ? ['No profiles match these conditions'] : undefined,
      };
    },
    pageContextHooks: ['/cdp/segments', '/cdp/segments/new'],
  },
  chatbot: { subToolToggleKey: 'segment_create' },
};
```

## 5. v1 action catalog (29 actions)

| Domain | Action ids |
|---|---|
| **Profiles (8)** | `profiles.search`, `profiles.get`, `profiles.create`, `profiles.update_attributes`, `profiles.assign_label`, `profiles.remove_label`, `profiles.merge`, `profiles.delete` |
| **Segments (7)** | `segments.list`, `segments.create`, `segments.update`, `segments.preview`, `segments.recalculate`, `segments.archive`, `segments.delete` |
| **Events (4)** | `events.list`, `events.summarize`, `events.track`, `events.retention_lookup` |
| **Labels (5)** | `labels.list`, `labels.create`, `labels.update`, `labels.delete`, `labels.bulk_assign` |
| **Lists (5)** | `lists.list`, `lists.create`, `lists.update`, `lists.add_members`, `lists.remove_members` |

### 5.1 Migration of existing chatbot ops

The current `ai-chatbot/tool-engine/tools/cdp-tool.service.ts` exposes 4 hard-coded ops (`profile_lookup`, `event_track`, `segment_check`, `list_manage`). They map to registry actions as follows:

| Old chatbot op | New registry action(s) |
|---|---|
| `profile_lookup` | `profiles.search` + `profiles.get` |
| `event_track` | `events.track` |
| `segment_check` | `segments.preview` |
| `list_manage` | `lists.add_members` + `lists.remove_members` |

Backward compat: existing `toolConfig.tools.cdp.subTools.{profile_lookup,event_tracking,segment_check,list_management}` keys keep working via a lookup table in the chatbot adapter mapping old keys to new action ids. Chatbot configs in production do not need migration.

## 6. UI surface (`botbat-console`)

### 6.1 Components

- **`CopilotPanel`** — right-dock dockable chat panel. Always visible by default on CDP routes; collapsible via a header toggle button. Width ~340px (preliminary; tuned during implementation); reflows main content. Keyboard shortcut for toggle TBD during implementation.
- **`InlineActionButton`** — page-bound trigger rendered in toolbar / row hover menus / empty states. Driven by `pageContextHooks` from each action. Examples on `/cdp/segments`: "✨ Suggest from data" toolbar button; "✨ Explain / Find similar / Clone with tweaks" row hover menu.
- **`ActionPreviewCard`** — rendered inside the chat panel for any mutating action. Shows action id chip, parameter rows formatted via `paramsHints`, affected count, warnings, Cancel/Edit/Confirm. Destructive variant (delete, bulk-remove) requires typed entity name.
- **`TemplateLibrary`** — modal dialog opened via Cmd+K or "Browse templates" button. Sidebar (All / Favorites / Recents / domains); main area shows curated prompts grouped by domain + verb. Multi-slot templates open a slot-fill form; single-slot or zero-slot templates send directly. Page-context-tagged templates only appear when on the relevant route.
- **`cdpAiStore`** (MobX) — session, message history, drafts, recents/favorites cache.

### 6.2 Cmd+K behavior

Globally listens. Opens the TemplateLibrary modal which doubles as a command palette. Search field has focus by default; typing filters templates. ↵ on a zero-slot/single-slot template sends; ↵ on a multi-slot template opens slot form; Esc closes.

### 6.3 i18n + RTL

- All user-visible strings resolved from `i18nKey` via `react-i18next`. New `console-ai.*` namespace in `locales/en.json` and `locales/ar.json`.
- ~29 actions × (label + description + ~7 curated prompts + ~3 hint placeholders) ≈ 350 new keys per language, ≈ 700 strings total. Authored as part of implementation; not machine-translated.
- All new components use Tailwind logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`). RTL snapshot tests gate every component.
- Numbers/dates via `Intl` with user locale.
- Existing locale-key linter (already in repo) extended to require every referenced key in both languages.

### 6.4 LLM language behavior

- Marketer types in any language → orchestrator passes message through unchanged.
- System prompt instructs Gemini: *"Respond in the same language as the user's most recent message."*
- Few-shot examples stay English. Action params extracted from non-English input (e.g., a segment name typed in Arabic) are stored verbatim — that's user content, not metadata.
- AI replies stream in the user's language.

## 7. Data flow

### 7.1 Mutation path (canonical)

```
1.  Marketer sends message → POST /console-ai/messages { text, pageContext, sessionId }
2.  orchestrator → registry.describeForLLM(consumer="console-ai",
                                          scope=user.permissions,
                                          pageContext)
3.  registry → ActionDef[] filtered to allowed + page-relevant
4.  orchestrator → AIProvider.generate({ system, history, tools: [actionDefs] })
5.  AIProvider → { tool_call: { id: "segments.create", params } }
6.  orchestrator → action.paramsSchema.safeParse(params)
                   (fail → 1 retry via AI; 2nd fail → user error)
7.  orchestrator → CASL.check(user, action.requiredPermission)
                   (fail → localized refusal, audit verb=DENY)
8.  orchestrator → action.console.preview(params, ctx)
                   → cdp/segments.previewMatch(...)
9.  → { summary, affectedCount, diff, warnings }
10. orchestrator → SSE: { type: "preview", actionId, params, preview, previewToken }

⏸ user reviews preview card, clicks Confirm

11. CopilotPanel → POST /console-ai/actions/execute { actionId, params, previewToken }
12. orchestrator verifies previewToken HMAC, re-checks permission, checks
    concurrency (updatedAt snapshot vs current)
13. orchestrator → action.execute(params, ctx) → cdp/segments.create(...)
14. → { ok: true, data: segment, auditPayload }
15. audit.record({ user, action, params, result, durationMs })
16. orchestrator → SSE: { type: "result", summary, entityId }
```

### 7.2 Variants

- **Read-only:** steps 8–11 collapse. No preview card. Result streams inline as text. Audit row written with verb=`READ`.
- **Ambiguous input:** step 5 LLM returns a clarification request. Streamed to user as text; user replies; loop resumes. Single ambiguous round trip max — second ambiguity returns "could not understand".
- **Validation failure:** step 6 first failure triggers AI repair attempt; second failure surfaces the offending fields to the user.
- **Permission denied:** step 7 fail → localized refusal. AI never sees that the action existed. Audit row `verb=DENY`.
- **Long-running execute** (e.g., `segments.recalculate` on large segments): step 13 returns `jobId` immediately; SSE streams progress; final result via the same channel.
- **Destructive variant:** preview card requires the marketer to type the target entity's name. The typed name is included in the `previewToken` HMAC payload (alongside session id, action id, canonical params, and expiry timestamp), so a tampered execute request is rejected at step 12.
- **Concurrent edits:** step 12 detects via `updatedAt` snapshot; surfaces "data changed, re-preview".

### 7.3 Latency budget

| Stage | Target |
|---|---|
| Intake + describeForLLM (1–3) | < 50 ms |
| LLM plan (4–5) | ~1.5–3 s, first token streamed for text replies (Gemini Flash) |
| Preview (8–9) | < 500 ms; cached count for repeated previews within 30 s |
| Confirm gate | user-paced; previewToken expires in 5 min |
| Execute + audit (12–16) | most CRUD < 300 ms; recalc/bulk async via job |

## 8. Errors, telemetry, audit

### 8.1 Failure modes

| Failure | Where | User-facing | Logged |
|---|---|---|---|
| LLM returns text only | step 5 | Streamed as regular reply | session message, verb=`text` |
| LLM picks invalid action id | step 5 | "I couldn't match that — try one of: …" | `match_failed` event |
| Zod fail (1st) | step 6 | (silent retry) | `params_repair_attempt` |
| Zod fail (2nd) | step 6 | "I had trouble with `{field}` — could you rephrase?" | `match_failed` |
| Permission denied | step 7 | "You don't have permission to {action}" | audit `verb=DENY` |
| `preview()` throws | step 9 | "Couldn't preview — see error" + retry | `preview_error` |
| `previewToken` expired/tampered | step 12 | "Preview expired — please refresh" | `token_invalid` |
| `execute()` throws | step 14 | "Action failed: {message}" + retry | audit `ok=false` |
| Concurrent edit | step 12 | "Data changed since preview — re-preview?" | `concurrency_conflict` |
| AI provider down | step 4 | "AI service unavailable" | `provider_error` |

### 8.2 Telemetry (OpenTelemetry — existing)

```
console_ai.message_received     { sessionId, lengthChars, hasPageContext }
console_ai.action_matched       { actionId, latencyMs, model, in/out tokens }
console_ai.action_match_failed  { reason }
console_ai.preview_built        { actionId, latencyMs, affectedCount, warningCount }
console_ai.action_confirmed     { actionId, dwellMs }
console_ai.action_cancelled     { actionId, dwellMs }
console_ai.action_executed      { actionId, latencyMs, ok, errorClass? }
console_ai.token_usage          { sessionId, in/out tokens, costUsd }
```

New dashboard panel: "CDP Copilot — usage & accuracy" (matched / cancelled / executed / failed by action id). Re-uses existing OTel infrastructure — no new pipelines.

### 8.3 Audit & persistence

```prisma
model ConsoleAiSession {
  id               String   @id @default(cuid())
  organizationId   String
  userId           String
  startedAt        DateTime @default(now())
  endedAt          DateTime?
  pageContextStart String?
  @@index([userId, startedAt])
  @@index([organizationId, startedAt])
}

model ConsoleAiMessage {
  id               String   @id @default(cuid())
  sessionId        String
  role             MessageRole
  content          String   @db.Text       // ENCRYPTED column (existing pattern)
  toolCallActionId String?
  toolCallParams   Json?                   // ENCRYPTED column; auto-purged after 30 days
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
  actionId         String
  verb             ActionAuditVerb         // PREVIEW | CONFIRM | EXECUTE | DENY | CANCEL | ERROR | READ
  paramsRedacted   Json                    // PII fields redacted via paramsHints[].pii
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

enum MessageRole       { USER ASSISTANT SYSTEM }
enum ActionAuditVerb   { PREVIEW CONFIRM EXECUTE DENY CANCEL ERROR READ }
```

### 8.4 PII / GDPR

- Redactor reads `paramsHints[].pii` per action: `high` → fully masked in `paramsRedacted`; `low` → partial mask (city/country preserved, exact addresses redacted); `none` → preserved.
- Full unredacted params live in `ConsoleAiMessage.toolCallParams` only (encrypted column, 30-day retention).
- `ConsoleAiActionAudit` retained per org policy (default 1 year, no PII).
- Right-to-erasure: when a profile's `cdp.profiles.delete` runs, audit rows referencing `entityType=profile, entityId=...` have `paramsRedacted` cleared and `previewSummary` nulled — action metadata kept for compliance trail.
- All three new tables index on `organizationId`; queries scope through existing `OrganizationGuard`.
- LLM context never includes profile names/emails in `llmDescription` or `fewShotExamples` (synthetic personas only). User-typed PII is sent to Gemini for parsing but only logged in `ConsoleAiMessage` (encrypted, 30d).

### 8.5 Out of scope (per constraint)

This spec does not introduce per-feature AI rate limiting or cost caps. Token usage telemetry is emitted for a future platform-wide enforcement initiative to consume.

## 9. Testing

### 9.1 Unit

| Target | Coverage focus |
|---|---|
| `cdp-action-registry/types.ts` validators | Contract test asserts every action def has required core fields, valid Zod schema, ≥1 few-shot example, declared `requiredPermission` exists in CASL config |
| Each `catalog/*/*.action.ts` | `paramsSchema` accepts known-good and rejects known-bad; `preview()` returns expected shape against fixtures; `execute()` calls the right cdp/* method |
| `action-registry.service.ts` | `describeForLLM` filters per consumer + permissions; deterministic ordering |
| `console-ai/orchestrator.service.ts` | Validation-retry path (1 retry max); permission denial; previewToken HMAC valid/invalid/expired; concurrency conflict |
| Audit redactor | `pii: high` fully masked; `pii: low` partials; full payload preserved in `ConsoleAiMessage` only |

### 9.2 Integration (Testcontainers + real Postgres)

- Preview → confirm → execute round-trip for each domain (profiles, segments, events, labels, lists)
- Permission gating: forged previewToken cannot bypass permission check
- Concurrency conflict via direct mutation between preview and execute
- Long-running execute (`segments.recalculate`) returns `jobId`, progress streams, final result delivered
- Cascade scrub on profile deletion clears references in audit

### 9.3 LLM contract tests (gated by `LLM_CONTRACT=1`)

Golden set under `test/llm-contracts/console-ai/`:

| File | Inputs |
|---|---|
| `profiles.search.golden.jsonl` | 12 |
| `profiles.merge.golden.jsonl` | 8 |
| `segments.create.golden.jsonl` | 15 (most complex) |
| `segments.preview.golden.jsonl` | 10 |
| `segments.recalculate.golden.jsonl` | 6 |
| `events.summarize.golden.jsonl` | 8 |
| `labels.bulk_assign.golden.jsonl` | 6 |
| `lists.add_members.golden.jsonl` | 6 |
| `ambiguous.golden.jsonl` | 10 (should trigger clarification) |
| `refusal.golden.jsonl` | 6 (should refuse — out-of-scope or PII-leaking) |

Each line: `{ "input": "...", "expectedActionId": "...", "expectedParams": { "*": "..." } }`. Wildcards (`"*"`) match anything; specific values must match exactly. Acceptance bar: ≥90% pass per file. Half EN, half AR. Run nightly + manually before PR merge into main.

### 9.4 Frontend

- Component tests (Vitest + RTL): `CopilotPanel`, `ActionPreviewCard` (all editor types + destructive variant), `TemplateLibrary` (filter, page-context, slot-fill), `InlineActionButton` (route + permission gating)
- RTL snapshot test for every new component
- MobX store test: session lifecycle, history, draft persistence, recents/favorites round-trip

### 9.5 E2E (Playwright — existing config)

1. On `/cdp/segments`: type "create segment of cart abandoners last 7 days", confirm preview, segment appears in list
2. Cmd+K → search "merge", click multi-slot template, fill slots, send, confirm, verify merge succeeded
3. Switch UI to Arabic, repeat flow #1 with Arabic input, verify RTL layout, verify Arabic result message

### 9.6 Migration safety

Existing `cdp-tool.service.spec.ts` is kept and re-pointed at the new chatbot adapter. All existing assertions must still pass. `toolConfig.tools.cdp.subTools.{profile_lookup,event_tracking,segment_check,list_management}` keys must keep working via the lookup table in the chatbot adapter.

### 9.7 i18n coverage

Existing locale-key linter extended: every `i18nKey` referenced in registry catalogs must exist in both `en.json` and `ar.json`. PR fails if missing.

### 9.8 Acceptance for "done"

1. All 29 actions have unit + integration tests
2. LLM contract tests ≥90% pass on full golden set in EN + AR
3. 3 Playwright E2E flows green
4. Existing chatbot 4-op tests still pass after migration
5. RTL snapshot tests green
6. Telemetry events visible in OTel dashboard
7. Manual verification: marketer can do all 29 actions via the UI in both EN and AR

## 10. Decomposition (future specs — stubs)

| Spec | Submodules | Notes |
|---|---|---|
| **036** Authoring AI | Rules, Goals, Personas, Scoring | Most complex authoring; reuses `segment-rule-builder` editor type, adds new editors for scoring expressions |
| **037** Governance & data model | Consent, Identity, Scopes, Definitions, Profile-Properties, Profile-Session | Admin/data-engineer audience; preview-and-confirm extended to data-model changes; stricter permission gates |
| **038** Cross-cutting — Campaigns bridge | cdp-campaigns | Bridges to existing campaign module; surfaces "send segment to campaign" action |

Each follow-up adds catalog files only. No changes to `cdp-action-registry` core or `console-ai` orchestrator are expected; if any are needed, they get caught and addressed in that spec's own design phase.

## 11. Open questions / deferred decisions

- **LLM provider abstraction:** uses `AIProviderService` (Gemini today). When the platform adds provider abstraction (per Feature 032 P1 spec 05), this spec inherits it transparently.
- **Tool approval flow** (Feature 018): the existing `ToolApprovalService` lives in chatbot scope. We do NOT reuse it for console-ai mutations — preview-and-confirm is the marketer's gate. If future specs need approval-by-another-user (e.g., destructive ops require teammate sign-off), that becomes its own spec.
- **Template authoring UI:** v1 is code-only. Admin-editable templates need careful design (validation, preview, rollback) and are deferred.
- **Recents/favorites cross-device sync:** Postgres-backed `ConsoleAiUserPreferences` syncs across devices; offline drafts only persist in MobX (lost on reload).
- **Multi-step orchestration:** v1 supports single tool-call per turn. Multi-step (e.g., "find these profiles AND assign label") requires the chatbot's AgentLoopService pattern. Deferred — most marketer intents are single-step in practice.

## 12. Implementation overview (informational — full plan in next phase)

A rough sequence (writing-plans will produce the detailed plan):

1. **Foundation** — `cdp-action-registry` module skeleton, types, two adapter stubs, Prisma migrations for the 3 new tables, audit redactor, prompt assembler.
2. **First action end-to-end** — `segments.create` fully implemented (definition + console adapter + chatbot adapter + tests). Proves the contract.
3. **Console-ai orchestrator + controller** — message endpoint, preview endpoint, execute endpoint, SSE streaming, previewToken HMAC.
4. **Frontend foundation** — `cdpAiStore`, `CopilotPanel`, `ActionPreviewCard`, integration with `segments.create`.
5. **Remaining 28 actions** — paralleled across domains. Each adds a catalog file + unit/integration tests + curated prompts in EN + AR.
6. **TemplateLibrary + InlineActionButton + Cmd+K** — once enough actions exist that the library has volume.
7. **Existing chatbot ops migration** — re-implement the 4 ops as registry actions; re-point existing spec; validate `toolConfig` backwards compat.
8. **LLM golden contract tests + Playwright E2E + RTL snapshots**
9. **OTel dashboard panel** — visible after a few real-world sessions worth of data.

## 13. Glossary

- **Action** — a typed CDP capability defined in the registry, executed by `cdp/*` services.
- **Adapter** — a per-consumer view of the registry that exposes only what that consumer needs.
- **Curated prompt** — a pre-written natural-language example surfaced in the UI as a suggestion chip; resolved via `i18nKey`.
- **paramsHints** — UI rendering metadata per action parameter (editor type + PII flag).
- **previewToken** — HMAC-signed token binding a session, action id, canonical params, and 5-min expiry. Required for execute.
- **Slot** — a fillable placeholder in a curated prompt (e.g., `{audience}`, `{timeframe}`).
- **Page-context hooks** — route patterns where an action's `InlineActionButton` and curated prompts surface.
