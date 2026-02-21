# Quickstart: Console v2 Business Logic Migration

**Date**: 2026-01-31  
**Branch**: `002-console-v2-business-logic-migration`

## Prerequisites

- Node.js 20+ installed
- pnpm package manager
- Access to botbat-console source code (for reference)
- Running backend API (or mock server)

## Project Setup

```bash
# Navigate to console-v2
cd /home/turbo/Documents/botbat/platform/console-v2

# Install dependencies (already installed)
pnpm install

# Copy environment template
cp .env.example .env.local
```

### Required Environment Variables

```env
# API Configuration
VITE_API_BASE_URL=http://localhost:3001/api/v1
VITE_API_TIMEOUT=10000

# Keycloak Authentication
VITE_API_AUTH_BASE_URL=http://localhost:8080
VITE_API_AUTH_REALM=botbat
VITE_API_AUTH_CLIENT_ID=botbat-console

# Stripe (for billing)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
```

## Directory Structure After Migration

```
console-v2/src/
├── lib/
│   ├── api/
│   │   ├── client.ts           # Axios instance with interceptors
│   │   ├── error-handler.ts    # Centralized error handling
│   │   └── query-client.ts     # TanStack Query configuration
│   ├── auth/
│   │   ├── keycloak.ts         # Keycloak instance configuration
│   │   └── permissions.ts      # CASL ability definitions
│   └── utils/
│       ├── cache.ts            # Cache utilities
│       ├── debounce.ts         # Debounce utility
│       └── storage.ts          # localStorage helpers
│
├── services/
│   ├── account.service.ts
│   ├── workflows.service.ts
│   ├── campaigns.service.ts
│   ├── channels.service.ts
│   ├── conversations.service.ts
│   ├── cdp.service.ts
│   ├── billing.service.ts
│   ├── analytics.service.ts
│   ├── templates.service.ts
│   └── index.ts
│
├── stores/
│   ├── slices/
│   │   ├── auth.slice.ts
│   │   ├── permissions.slice.ts
│   │   ├── workflows.slice.ts
│   │   ├── campaigns.slice.ts
│   │   ├── conversations.slice.ts
│   │   ├── channels.slice.ts
│   │   ├── global.slice.ts
│   │   └── index.ts
│   └── index.ts                # Combined store
│
├── hooks/
│   ├── use-permission.ts
│   ├── use-sse.ts
│   ├── use-file-upload.ts
│   ├── use-segment-builder.ts
│   ├── use-quota-status.ts
│   └── index.ts
│
├── types/
│   ├── dto/
│   │   └── *.dto.ts
│   ├── domain/
│   │   └── *.ts
│   └── index.ts
│
└── constants/
    ├── capability-roles.ts
    ├── profile-properties.ts
    └── api-endpoints.ts
```

## Implementation Order

### Phase 1: Foundation (Start Here)

1. **API Client Setup**
   ```typescript
   // src/lib/api/client.ts
   import axios from 'axios';
   
   export const apiClient = axios.create({
     baseURL: import.meta.env.VITE_API_BASE_URL,
     timeout: 10000,
   });
   ```

2. **Keycloak Integration**
   ```typescript
   // src/lib/auth/keycloak.ts
   import Keycloak from 'keycloak-js';
   
   const keycloak = new Keycloak({
     url: import.meta.env.VITE_API_AUTH_BASE_URL,
     realm: import.meta.env.VITE_API_AUTH_REALM,
     clientId: import.meta.env.VITE_API_AUTH_CLIENT_ID,
   });
   
   export default keycloak;
   ```

3. **Query Client Configuration**
   ```typescript
   // src/lib/api/query-client.ts
   const queryClient = new QueryClient({
     defaultOptions: {
       queries: { staleTime: 10000 },
     },
   });
   ```

### Phase 2: State Management

1. **Create Zustand Store**
   ```typescript
   // src/stores/index.ts
   import { create } from 'zustand';
   import { createAuthSlice } from './slices/auth.slice';
   import { createPermissionsSlice } from './slices/permissions.slice';
   // ...
   
   export const useStore = create()(
     devtools((...a) => ({
       ...createAuthSlice(...a),
       ...createPermissionsSlice(...a),
       // ...
     }))
   );
   ```

### Phase 3: Services

1. **Migrate services one at a time**
   ```typescript
   // src/services/workflows.service.ts
   import { apiClient } from '@/lib/api/client';
   
   export const workflowsService = {
     getWorkflows: (params) => 
       apiClient.get('/workflows', { params }),
     // ...
   };
   ```

### Phase 4: Hooks

1. **Create custom hooks**
   ```typescript
   // src/hooks/use-permission.ts
   export const usePermission = (action, subject) => {
     return useStore((state) => 
       state.ability.can(action, subject)
     );
   };
   ```

## Running the Application

```bash
# Development mode
pnpm dev

# Type checking
pnpm typecheck

# Linting
pnpm lint

# Build for production
pnpm build
```

## Testing Strategy

```bash
# Run all tests (once configured)
pnpm test

# Run specific test file
pnpm test src/services/workflows.service.test.ts
```

### Test File Locations

```
src/
├── services/
│   └── __tests__/
│       └── workflows.service.test.ts
├── stores/
│   └── __tests__/
│       └── workflows.slice.test.ts
└── hooks/
    └── __tests__/
        └── use-permission.test.ts
```

## Key Migration Patterns

### MobX → Zustand

**Before (MobX):**
```typescript
import { observer } from 'mobx-react';

const Component = observer(() => {
  const { workflowStore } = useStore();
  return <div>{workflowStore.data.length}</div>;
});
```

**After (Zustand):**
```typescript
const Component = () => {
  const data = useStore((state) => state.workflows);
  return <div>{data.length}</div>;
};
```

### Keycloak (Preserved)

**Pattern (same as botbat-console):**
```typescript
import { useKeycloak } from '@react-keycloak/web';

const { keycloak, initialized } = useKeycloak();

// Get token for API calls
const token = keycloak.token;

// Check authentication status
const isAuthenticated = keycloak.authenticated;

// Token refresh (60s before expiry)
keycloak.updateToken(60).then((refreshed) => {
  if (refreshed) {
    console.log('Token refreshed');
  }
});
```

### Custom Cache → TanStack Query

**Before:**
```typescript
const data = await fetchWithCache('workflows', fetchWorkflows);
```

**After:**
```typescript
const { data } = useQuery({
  queryKey: ['workflows'],
  queryFn: fetchWorkflows,
  staleTime: 30 * 60 * 1000,
});
```

## Common Issues & Solutions

### Issue: Token not available in Axios interceptor

**Solution:** Use Keycloak instance token directly:
```typescript
import keycloak from '@/lib/auth/keycloak';

apiClient.interceptors.request.use(async (config) => {
  // Refresh token if needed (60s before expiry)
  await keycloak.updateToken(60);
  config.headers.Authorization = `Bearer ${keycloak.token}`;
  return config;
});
```

### Issue: State not updating in component

**Solution:** Use selectors to subscribe to specific state:
```typescript
// ❌ Wrong - subscribes to entire state
const state = useStore();

// ✅ Correct - subscribes only to needed data
const workflows = useStore((state) => state.workflows);
```

### Issue: SSE connection not reconnecting

**Solution:** Implement exponential backoff:
```typescript
const reconnect = () => {
  const delay = Math.min(1000 * Math.pow(2, attempts), 30000);
  setTimeout(() => connect(), delay);
};
```

## Next Steps

After completing the quickstart setup:

1. Review `research.md` for detailed implementation patterns
2. Reference `data-model.md` for type definitions
3. Use `contracts/api-services.md` for API specifications
4. Follow the tasks in `tasks.md` (generated by `/speckit.tasks`)

## Resources

- [Keycloak Documentation](https://www.keycloak.org/documentation)
- [@react-keycloak/web](https://github.com/react-keycloak/react-keycloak)
- [Zustand Documentation](https://docs.pmnd.rs/zustand)
- [TanStack Query Documentation](https://tanstack.com/query)
- [CASL Documentation](https://casl.js.org)
