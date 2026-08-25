# Embed Mode Contract

**Feature Branch**: `016-docusaurus-embedded-docs`  
**Date**: 2026-02-11

## Overview

This contract defines how the BotBat console activates and interacts with the docs site's embed mode.

## Activation

### Query Parameter (Primary)

```
https://docs.botbat.io/{slug}?embed=1
```

- The `embed=1` query parameter activates embed mode on any doc page.
- The parameter is preserved across all internal navigation.
- Removing the parameter (or setting `embed=0`) returns to standalone mode.

### URL Examples

| Mode | URL |
| ---- | --- |
| Standalone | `https://docs.botbat.io/inbox/overview` |
| Embedded | `https://docs.botbat.io/inbox/overview?embed=1` |
| Embedded with anchor | `https://docs.botbat.io/inbox/overview?embed=1#steps` |
| Embedded with sidebar hidden | `https://docs.botbat.io/inbox/overview?embed=1&sidebar=0` |

## Embed Mode Behavior

### Hidden Elements

| Element | CSS Selector | Hidden in Embed |
| ------- | ------------ | --------------- |
| Top navbar | `.navbar` | Yes |
| Footer | `footer.footer` | Yes |
| Breadcrumbs | `.theme-doc-breadcrumbs` | Yes |
| TOC sidebar | `.theme-doc-toc-desktop`, `.theme-doc-toc-mobile` | Optional (`sidebar=0`) |
| Left sidebar | `.theme-doc-sidebar-container` | Optional (`sidebar=0`) |

### Visible Elements

| Element | Behavior |
| ------- | -------- |
| Doc content | Full content with reduced padding |
| Heading anchors | Functional, linkable |
| Code blocks | Full syntax highlighting |
| Images | Responsive (`max-width: 100%`) |
| Tables | Horizontally scrollable if overflow |
| In-app help hooks section | Visible with subtle styling |

### Link Behavior

| Link Type | Behavior in Embed Mode |
| --------- | --------------------- |
| Internal doc link | Navigates within iframe, preserves `embed=1` |
| External link | Opens in new tab (`target="_blank"`) |
| Anchor link (same page) | Scrolls to anchor, preserves `embed=1` |

## Console Integration

### iframe Element

```html
<iframe
  src="https://docs.botbat.io/{slug}?embed=1"
  title="Documentation"
  style="border: none; width: 100%; height: 100%;"
  allow="clipboard-write"
  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
/>
```

### Sandbox Permissions

| Permission | Purpose |
| ---------- | ------- |
| `allow-scripts` | Required for Docusaurus to function |
| `allow-same-origin` | Required for service worker and localStorage |
| `allow-popups` | Allows external links to open in new tabs |
| `allow-forms` | Allows search form submission |

**Intentionally omitted**: `allow-top-navigation` — prevents the docs iframe from redirecting the parent window.

### HTTP Headers Required

The docs site deployment MUST include:

```
Content-Security-Policy: frame-ancestors 'self' https://console.botbat.io https://console.staging.botbat.io
X-Frame-Options: SAMEORIGIN
```

## Responsive Behavior

- Minimum supported embed width: **320px**
- Images scale to container width
- Tables scroll horizontally if wider than container
- Code blocks scroll horizontally if wider than container
- Content padding is reduced from standalone mode
