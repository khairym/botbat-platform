# platform Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-01-31

## Active Technologies
- TypeScript 5.3.3 with React 18.2.0 (001-module-spec-shadcn-migration)
- N/A (API-driven, no local storage changes) (001-module-spec-shadcn-migration)
- TypeScript 5.9.3 (strict mode) + React 19.2, Zustand 5.0, TanStack Query 5.90, TanStack Router 1.141, Axios 1.13, Clerk 5.58, Zod 4.2 (002-console-v2-business-logic-migration)
- N/A (API-driven, localStorage for cache/preferences) (002-console-v2-business-logic-migration)
- TypeScript 5.3.3 (strict mode) with React 18.2.0 (004-table-filter-pagination)
- TypeScript 5.3.3 (strict mode) across all projects (005-support-center)
- PostgreSQL via Prisma ORM (botbat-apis) (005-support-center)
- TypeScript 5.3.3 (strict mode) with Next.js 14.2.0 and React 18.2.0 + Next.js 14, React 18, TanStack React Query 5.28, TanStack React Table 8.15, Axios 1.6, React Hook Form 7.51, Keycloak.js 24, Zod 3.22, date-fns 3.6, Lucide React icons (006-ops-control-panel)
- PostgreSQL (via pg 8.17.1 connection pool) - shared database with botbat-apis (006-ops-control-panel)
- TypeScript 5.3.3 (strict mode) + Next.js 14.2.0 (App Router), React 18.2.0, TanStack Query 5.28, TanStack Table 8.15, Axios 1.6, React Hook Form 7.51, Zod 3.22, pg 8.17.1 (007-ops-billing-subscriptions)
- PostgreSQL (shared database with botbat-apis via pg connection pool) (007-ops-billing-subscriptions)
- TypeScript 5.3.3 (strict mode) — botbat-console, botbat-apis; TypeScript 5.9.3 (strict mode) — console-v2 + NestJS 10.3, Prisma 5.22.0, BullMQ 5.63, React 18.2 (botbat-console), React 19.2 (console-v2), TanStack Query 5.90, TanStack Table 8.21, Zustand 5.0, Axios 1.13, Zod (3.22/4.2) (008-campaign-stability-hardening)
- PostgreSQL via Prisma ORM (botbat-apis) and pg 8.12 (direct pool) (008-campaign-stability-hardening)
- TypeScript 5.3.3 (strict mode) with React 18.2.0 + react-apexcharts ^1.4.0, @radix-ui/react-tabs ^1.1.13, lucide-react ^0.446.0, i18next ^23.12.3 (009-enterprise-campaign-ux)
- TypeScript 5.3.3 (strict mode) with React 18.2.0 + Radix UI (Select, Dialog, Dropdown Menu, Tooltip), Tailwind CSS 3.4.13, CVA (class-variance-authority), MobX 6.x, lucide-react, react-icons, react-i18next (010-select2-wizard-refactor)
- N/A (API-driven, MobX stores for client state) (010-select2-wizard-refactor)
- TypeScript 5.3.3 (strict mode) with React 18.2.0 + React Router v6, react-i18next, Axios (via apiClient), lucide-react, existing UI components (ConfirmationModal, Dropdown, DropdownMenu, Button) (011-campaign-cloning)
- TypeScript 5.3.3 (strict mode) with React 18.2.0 + react-apexcharts ^1.4.0 (apexcharts ^3.36.3), react-i18next, Axios (via apiClient), Lucide React icons (012-campaign-analytics-charts)
- N/A (API-driven, reads from existing campaign stats endpoints) (012-campaign-analytics-charts)
- TypeScript 5.3.3 (strict mode) for botbat-console + botbat-apis; TypeScript 5.9.3 (strict mode) for console-v2 + React 18.2.0 (botbat-console), React 19.2 (console-v2), Axios, TanStack Query 5.90, react-querybuilder, react-i18next, NestJS 10.3 (013-cdp-module-alignment)
- N/A (API-driven; backend uses PostgreSQL via Prisma + Apache Unomi) (013-cdp-module-alignment)
- TypeScript 5.9.3 (strict mode) with React 19.2 + TanStack Router 1.141, TanStack Query 5.90, TanStack Table 8.21, Zustand 5.0, Axios 1.13, Zod 4.2, React Hook Form, shadcn/ui (Radix UI + Tailwind CSS 3.x), Lucide React icons, react-querybuilder (014-cdp-suite-ui)
- TypeScript 5.3.3 (strict mode) with React 18.2.0 + React Router v6, MobX 6.x, Axios 1.6 (via `core/axios.ts`), react-i18next, Lucide React icons, react-querybuilder, Tailwind CSS 3.4, Keycloak.js 24, CASL (permissions) (014-cdp-suite-ui)
- TypeScript 5.3.3 (strict mode) with React 18.2.0 (frontend), NestJS 10.3 (backend) (014-cdp-suite-ui)
- Apache Unomi (CDP data engine via REST API) + PostgreSQL via Prisma (botbat-apis) (014-cdp-suite-ui)
- TypeScript 5.3.3 (strict, botbat-apis + botbat-console), TypeScript 5.9.3 (strict, console-v2), Kotlin 1.9.22 (botbat-camel) + NestJS 10.3, Prisma 5.22, BullMQ, RabbitMQ (botbat-apis); Quarkus 3.7.2, Apache Camel 3.8.0 (botbat-camel); React 18.2, MobX 6.x, react-querybuilder (botbat-console); React 19.2, TanStack Query 5.90, TanStack Table 8.21, Zustand 5.0, shadcn/ui (console-v2) (015-unomi-cpaas-integration)
- PostgreSQL via Prisma (botbat-apis), Apache Unomi 2.x via REST API (CDP data), Redis (identity resolution cache + BullMQ) (015-unomi-cpaas-integration)
- TypeScript 5.3+ (strict mode) for configuration, scripts, and theme components; MDX for content + Docusaurus v3+ (`@docusaurus/preset-classic`), React 18+, `@easyops-cn/docusaurus-search-local` (Lunr.js), `gray-matter` + `fast-glob` (manifest generation) (016-docusaurus-embedded-docs)
- N/A — static site, no database. Generated `docs-manifest.json` serves as the data contract. (016-docusaurus-embedded-docs)
- TypeScript 5.3.3 (strict mode) + React 18.2.0, React Router v6, MobX 6.x, Lucide React, Radix UI, react-i18next, Framer Motion (017-console-docs-help-links)
- N/A (configuration-driven; docs manifest loaded at runtime from botbat-docs static build) (017-console-docs-help-links)

- TypeScript 5.3.3 (strict mode) (001-module-spec-shadcn-migration)

## Project Structure

```text
src/
tests/
```

## Commands

npm test && npm run lint

## Code Style

TypeScript 5.3.3 (strict mode): Follow standard conventions

## Recent Changes
- 017-console-docs-help-links: Added TypeScript 5.3.3 (strict mode) + React 18.2.0, React Router v6, MobX 6.x, Lucide React, Radix UI, react-i18next, Framer Motion
- 016-docusaurus-embedded-docs: Added TypeScript 5.3+ (strict mode) for configuration, scripts, and theme components; MDX for content + Docusaurus v3+ (`@docusaurus/preset-classic`), React 18+, `@easyops-cn/docusaurus-search-local` (Lunr.js), `gray-matter` + `fast-glob` (manifest generation)
- 015-unomi-cpaas-integration: Added TypeScript 5.3.3 (strict, botbat-apis + botbat-console), TypeScript 5.9.3 (strict, console-v2), Kotlin 1.9.22 (botbat-camel) + NestJS 10.3, Prisma 5.22, BullMQ, RabbitMQ (botbat-apis); Quarkus 3.7.2, Apache Camel 3.8.0 (botbat-camel); React 18.2, MobX 6.x, react-querybuilder (botbat-console); React 19.2, TanStack Query 5.90, TanStack Table 8.21, Zustand 5.0, shadcn/ui (console-v2)


<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
