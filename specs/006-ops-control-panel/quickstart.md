# Quickstart: Botbat Ops Control Panel

**Feature**: 006-ops-control-panel
**Date**: 2026-02-04

## Prerequisites

- Node.js 18+ installed
- PostgreSQL database running (shared with botbat-apis)
- Keycloak server running with ops admin realm configured
- Environment variables configured

## Environment Setup

Create or verify `.env` file in `botbat-ops/`:

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/botbat

# Keycloak
NEXT_PUBLIC_KEYCLOAK_URL=http://localhost:8080
NEXT_PUBLIC_KEYCLOAK_REALM=botbat
NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=botbat-ops

# API (optional, for external service calls)
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Quick Start

```bash
# Navigate to botbat-ops
cd botbat-ops

# Install dependencies
npm install

# Run development server
npm run dev

# Open browser
open http://localhost:3002
```

## Development Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server on port 3002 |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run type-check` | Run TypeScript type checking |

## Project Structure

```
botbat-ops/src/
├── app/                    # Pages and API routes
│   ├── page.tsx           # Dashboard
│   ├── organizations/     # Organization management
│   ├── subscriptions/     # Subscription management
│   ├── registrations/     # Registration management
│   ├── users/             # User management
│   ├── customer-tickets/  # Support tickets
│   └── api/admin/         # Backend API routes
├── components/
│   ├── ui/                # Reusable UI components
│   └── layout/            # Layout components
├── lib/
│   ├── api.ts             # API client
│   ├── auth.ts            # Keycloak auth
│   ├── db.ts              # Database connection
│   └── utils.ts           # Utilities
└── types/
    └── index.ts           # TypeScript types
```

## Key Files

### Adding a New Page

1. Create page file: `src/app/{section}/page.tsx`
2. Add route to sidebar: `src/components/layout/sidebar.tsx`
3. Add types if needed: `src/types/index.ts`
4. Add API functions: `src/lib/api.ts`

### Adding a New API Route

1. Create route file: `src/app/api/admin/{endpoint}/route.ts`
2. Export handler functions: `GET`, `POST`, `PUT`, `DELETE`
3. Use `connectionPool` from `@/lib/db` for database queries
4. Return `NextResponse.json()` with `APIResponse` format

### Example API Route

```typescript
// src/app/api/admin/example/route.ts
import { NextResponse } from 'next/server';
import { connectionPool } from '@/lib/db';
import { APIResponse } from '@/types';

export async function GET(): Promise<NextResponse<APIResponse<any>>> {
  try {
    const result = await connectionPool.query('SELECT * FROM "Example"');
    return NextResponse.json({
      success: true,
      status: 200,
      message: 'Data retrieved',
      data: result.rows,
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      status: 500,
      message: 'Failed to fetch data',
      data: null,
    }, { status: 500 });
  }
}
```

### Example Page Component

```typescript
// src/app/example/page.tsx
'use client';

import { useQuery } from '@tanstack/react-query';
import { getExample } from '@/lib/api';
import { PageHeader } from '@/components/layout';
import { Table, TableHeader, TableBody, TableRow, TableCell } from '@/components/ui';

export default function ExamplePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['example'],
    queryFn: getExample,
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error loading data</div>;

  return (
    <div className="p-6">
      <PageHeader title="Example" description="Example page" />
      <Table>
        <TableHeader>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Status</TableCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data?.map((item) => (
            <TableRow key={item.id}>
              <TableCell>{item.name}</TableCell>
              <TableCell>{item.status}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
```

## Available UI Components

| Component | Import | Usage |
|-----------|--------|-------|
| Badge | `@/components/ui` | Status indicators |
| Button | `@/components/ui` | Actions |
| Card | `@/components/ui` | Content containers |
| Input | `@/components/ui` | Text input |
| Select | `@/components/ui` | Dropdown selection |
| Modal | `@/components/ui` | Dialog windows |
| Pagination | `@/components/ui` | List navigation |
| Table | `@/components/ui` | Data tables |
| Tabs | `@/components/ui` | Tabbed content |
| StatsCard | `@/components/ui` | Dashboard metrics |

## Testing

```bash
# Type check
npm run type-check

# Lint
npm run lint

# Manual testing
# Open http://localhost:3002 and verify:
# 1. Dashboard loads with stats
# 2. Organizations list with search
# 3. Subscriptions with filters
# 4. Registrations approval workflow
# 5. Users enable/disable
# 6. Support tickets with messages
```

## Common Issues

### Database Connection Failed
- Verify `DATABASE_URL` is correct
- Ensure PostgreSQL is running
- Check network connectivity

### Keycloak Authentication Error
- Verify Keycloak server is running
- Check realm and client configuration
- Ensure redirect URIs are configured

### TypeScript Errors
- Run `npm run type-check` to see all errors
- Check imports match exported names
- Verify API response types match

## Links

- [Spec](./spec.md) - Feature specification
- [Research](./research.md) - Technical research
- [Data Model](./data-model.md) - Entity definitions
- [API Contracts](./contracts/api-contracts.md) - API documentation
