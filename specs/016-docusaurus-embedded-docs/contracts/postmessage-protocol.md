# PostMessage Protocol: Docs ↔ Console Communication

**Feature Branch**: `016-docusaurus-embedded-docs`  
**Date**: 2026-02-11

## Overview

This contract defines the `window.postMessage` protocol between the BotBat docs site (running inside an iframe) and the BotBat console (the parent window). All messages are validated by origin before processing.

## Origins

| Party | Origin |
| ----- | ------ |
| Docs (iframe) | `https://docs.botbat.io` |
| Console (parent) | `https://console.botbat.io` |
| Console Staging | `https://console.staging.botbat.io` |

## Message Format

All messages follow a common envelope:

```typescript
interface Message {
  source: string;     // Identifies the sender ('botbat-docs' or 'botbat-console')
  type: string;       // Message type
  payload: object;    // Type-specific payload
}
```

## Docs → Console Messages

### `docs-ready`

Sent when the docs site has loaded and is ready for interaction.

```typescript
{
  source: 'botbat-docs',
  type: 'docs-ready',
  payload: {
    path: string      // Current page path (e.g., '/inbox/overview')
  }
}
```

**When sent**: Once, after initial page load and hydration.

### `route-change`

Sent when the user navigates to a different page within the docs.

```typescript
{
  source: 'botbat-docs',
  type: 'route-change',
  payload: {
    path: string,     // New page path
    title: string     // New page title
  }
}
```

**When sent**: On every client-side navigation (SPA route change).

### `not-found`

Sent when the user navigates to a page that doesn't exist.

```typescript
{
  source: 'botbat-docs',
  type: 'not-found',
  payload: {
    path: string      // Requested path that was not found
  }
}
```

**When sent**: When the 404 page is rendered.

## Console → Docs Messages

### `navigate`

Instructs the docs iframe to navigate to a specific page.

```typescript
{
  source: 'botbat-console',
  type: 'navigate',
  payload: {
    path: string      // Path to navigate to (e.g., '/campaigns/create')
  }
}
```

**Expected behavior**: The docs iframe navigates to the specified path using client-side routing.

### `get-current-path`

Requests the docs iframe to report its current path.

```typescript
{
  source: 'botbat-console',
  type: 'get-current-path',
  payload: {}
}
```

**Expected response**: The docs iframe sends a `route-change` message with the current path and title.

## Security Rules

1. **Origin validation is mandatory**: Both sides MUST verify `event.origin` before processing any message.
2. **Source field validation**: Both sides MUST verify the `source` field matches the expected sender.
3. **Unknown types are ignored**: Messages with unrecognized `type` values are silently discarded.
4. **No sensitive data**: Messages MUST NOT contain authentication tokens, user data, or session information.

## Error Handling

- If the docs iframe fails to load, the console should show a fallback help message.
- If `navigate` targets a non-existent path, the docs iframe will send a `not-found` message.
- If `postMessage` fails (e.g., iframe not loaded yet), errors should be silently caught.

## Versioning

This protocol does not have explicit versioning. New message types can be added without breaking existing implementations (unknown types are ignored). Existing message types and their payloads should not have fields removed or renamed.
