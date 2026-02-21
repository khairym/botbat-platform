# Research: Console v2 Business Logic Migration

**Date**: 2026-01-31  
**Branch**: `002-console-v2-business-logic-migration`

## Summary

This document captures research findings for migrating business logic from botbat-console (MobX + Keycloak) to console-v2 (Zustand + Keycloak + TanStack Query). All major technology adaptations have been researched with concrete code patterns.

---

## 1. Keycloak Authentication Integration (Direct Migration)

### Decision
Migrate the existing Keycloak integration directly from botbat-console to console-v2, preserving the same authentication patterns and token management logic.

### Rationale
- Keycloak is already the identity provider for the backend API
- Existing patterns in botbat-console are well-tested and production-ready
- No need to adapt backend for a different auth provider
- Maintains consistency between old and new console applications

### Alternatives Considered
| Alternative | Reason Rejected |
|-------------|-----------------|
| Clerk | Would require backend changes, different auth flow |
| Auth0 | Additional cost, requires backend adaptation |
| Custom JWT | More work, less secure than established IdP |

### Implementation Pattern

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

```typescript
// src/context/auth-context.tsx
import { ReactKeycloakProvider } from '@react-keycloak/web';
import keycloak from '@/lib/auth/keycloak';

export function AuthProvider({ children }) {
  return (
    <ReactKeycloakProvider
      authClient={keycloak}
      initOptions={{
        onLoad: 'login-required',
        checkLoginIframe: false,
      }}
      onTokens={({ token }) => {
        // Token available for API calls
      }}
    >
      {children}
    </ReactKeycloakProvider>
  );
}
```

### Token Management Pattern
```typescript
// Auto-refresh token 60 seconds before expiry
useEffect(() => {
  const interval = setInterval(() => {
    if (keycloak.tokenParsed?.exp) {
      const expiresIn = keycloak.tokenParsed.exp - Math.floor(Date.now() / 1000);
      if (expiresIn < 60) {
        keycloak.updateToken(60).catch(() => {
          keycloak.logout();
        });
      }
    }
  }, 10000);
  return () => clearInterval(interval);
}, []);
```

### Key Features Preserved
| Feature | Implementation |
|---------|---------------|
| Token refresh | Manual refresh 60s before expiry via `updateToken()` |
| Session management | Server-side via Keycloak realm |
| Organization support | Custom via bootstrap API + localStorage |
| Token expiry | Configurable in Keycloak realm settings |
| Cross-tab sync | localStorage events for org switching |

---

## 2. MobX to Zustand Migration

### Decision
Convert MobX observable classes to Zustand slices using the slice composition pattern. Use selectors for computed values.

### Rationale
- Zustand is already in console-v2 (v5.0.9)
- Significantly smaller bundle size (~2.2KB vs ~16KB)
- No observer HOC wrapper needed
- Better TypeScript support
- Native React hooks integration

### Alternatives Considered
| Alternative | Reason Rejected |
|-------------|-----------------|
| Keep MobX | Would require adding MobX dependency, increases bundle size |
| Redux Toolkit | More boilerplate, Zustand already integrated |
| Jotai/Recoil | Different paradigm (atomic), harder migration path |

### Migration Pattern: MobX → Zustand

**Before (MobX):**
```typescript
class WorkflowStore {
  data: Workflow[] = [];
  isLoading = true;
  
  constructor() {
    makeAutoObservable(this);
  }
  
  fetchData = async () => {
    runInAction(() => { this.isLoading = true; });
    const { data } = await fetchWorkflows();
    runInAction(() => {
      this.data = data.workflows;
      this.isLoading = false;
    });
  };
  
  get filteredWorkflows() {
    return this.data.filter(w => w.status === 'active');
  }
}
```

**After (Zustand):**
```typescript
interface WorkflowSlice {
  data: Workflow[];
  isLoading: boolean;
  fetchData: () => Promise<void>;
}

export const createWorkflowSlice: StateCreator<RootStore> = (set, get) => ({
  data: [],
  isLoading: true,
  
  fetchData: async () => {
    set({ isLoading: true });
    const { data } = await fetchWorkflows();
    set({ data: data.workflows, isLoading: false });
  },
});

// Computed values become selectors
export const useFilteredWorkflows = () => 
  useStore((state) => state.data.filter(w => w.status === 'active'));
```

### Store Migration Mapping

| MobX Store | Zustand Slice | Notes |
|------------|---------------|-------|
| WorkflowStore | workflowSlice | Complex with pagination, versioning |
| ConversationsStore | conversationsSlice | SSE subscriptions need special handling |
| CaslStore | permissionsSlice | CASL ability definitions preserved |
| GlobalStore | globalSlice | UI state (sidebar, language) |
| AccountStore | accountSlice | User profile, org context |
| CampaignsStore | campaignsSlice | File uploads, progress |
| ChannelsStore | channelsSlice | Channel metadata |
| FilesStore | filesSlice | File management |
| WhatsAppTemplatesStore | templatesSlice | Template management |

---

## 3. TanStack Query Caching Strategy

### Decision
Use TanStack Query for server state management with different staleTime configurations per data type. Custom caching logic only for static data that doesn't change.

### Rationale
- TanStack Query already in console-v2 (v5.90.12)
- Built-in request deduplication (no custom Map tracking needed)
- Native stale-while-revalidate support
- Automatic garbage collection
- DevTools for debugging

### Alternatives Considered
| Alternative | Reason Rejected |
|-------------|-----------------|
| Keep custom Axios cache | More code to maintain, lacks deduplication |
| SWR | Less features than TanStack Query |
| Apollo Client | Overkill for REST API, GraphQL-focused |

### Cache Configuration

```typescript
// src/lib/query-client.ts
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 1000, // 10s default
      gcTime: 5 * 60 * 1000, // 5 minutes
      retry: 3,
    },
  },
});

// Static data: 30 minutes (like current TTL)
queryClient.setQueryDefaults(
  { queryKey: ['static'] },
  { staleTime: 30 * 60 * 1000 }
);

// Analytics data: 4 minutes (like current TTL)
queryClient.setQueryDefaults(
  { queryKey: ['analytics'] },
  { staleTime: 4 * 60 * 1000 }
);
```

### Feature Comparison

| Feature | Custom Axios | TanStack Query |
|---------|-------------|----------------|
| Request deduplication | Manual Map tracking | Automatic ✓ |
| TTL-based cache | Manual implementation | `staleTime` ✓ |
| Stale-while-revalidate | Custom logic | Built-in ✓ |
| Cache persistence | Manual localStorage | Plugin available ✓ |
| DevTools | None | React Query DevTools ✓ |

---

## 4. SSE Real-Time Updates Pattern

### Decision
Create a custom `useSSE` hook that integrates with Zustand for state updates and implements exponential backoff for reconnection.

### Rationale
- Need to maintain SSE for real-time conversation updates
- Zustand provides efficient state updates without re-render overhead
- Exponential backoff prevents server overload during outages

### Implementation Pattern

```typescript
// src/hooks/use-sse.ts
export function useSSE({ conversationId, enabled = true }) {
  const eventSourceRef = useRef<EventSource | null>(null);
  const { addMessage, setConnected } = useConversationStore();
  const { backoff, reset } = useExponentialBackoff();
  
  const connect = useCallback(() => {
    const es = new EventSource(`/api/conversations/${conversationId}/stream`);
    
    es.onopen = () => {
      setConnected(true);
      reset();
    };
    
    es.onmessage = (event) => {
      const data = JSON.parse(event.data);
      addMessage(conversationId, data);
    };
    
    es.onerror = () => {
      setConnected(false);
      backoff(() => connect());
    };
    
    eventSourceRef.current = es;
  }, [conversationId]);
  
  useEffect(() => {
    if (enabled) connect();
    return () => eventSourceRef.current?.close();
  }, [enabled, connect]);
}
```

### Reconnection Strategy
- Initial delay: 1 second
- Multiplier: 2x
- Max delay: 30 seconds
- Max attempts: 5

---

## 5. Permission System (CASL)

### Decision
Preserve the existing CASL permission system with 7 roles and 80+ capabilities. Store abilities in Zustand instead of MobX.

### Rationale
- CASL library is framework-agnostic
- Role/capability mappings are well-defined
- No changes needed to permission logic

### Implementation Pattern

```typescript
// src/stores/permissions.slice.ts
interface PermissionsSlice {
  ability: AppAbility;
  setRoles: (roles: string[]) => void;
  can: (action: string, subject: string) => boolean;
}

export const createPermissionsSlice: StateCreator<RootStore> = (set, get) => ({
  ability: createMongoAbility([]),
  
  setRoles: (roles) => {
    const { can, cannot, build } = new AbilityBuilder(createMongoAbility);
    // Same capability logic as current CaslStore
    const ability = build();
    set({ ability });
  },
  
  can: (action, subject) => get().ability.can(action, subject),
});
```

### Permission Hook

```typescript
// src/hooks/use-permission.ts
export const usePermission = (action: string, subject: string) => {
  const can = useStore((state) => state.ability.can(action, subject));
  return can;
};
```

---

## 6. API Client Architecture

### Decision
Create an Axios instance with interceptors for auth headers and error handling. Use TanStack Query for data fetching with the Axios instance as the fetch mechanism.

### Rationale
- Centralized error handling (401, 402, 403, 5xx)
- Consistent auth header injection
- Organization context header on all requests

### Implementation Pattern

```typescript
// src/lib/api/client.ts
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

apiClient.interceptors.request.use(async (config) => {
  const { getToken } = useAuth();
  const token = await getToken();
  config.headers.Authorization = `Bearer ${token}`;
  config.headers['X-Organization-Id'] = getCurrentOrgId();
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login
    } else if (error.response?.status === 402) {
      // Redirect to billing
    } else if (error.response?.status === 403) {
      // Show upgrade prompt
    }
    return Promise.reject(error);
  }
);
```

---

## 7. Type Definition Strategy

### Decision
Create a centralized `/types` directory with DTOs (API types) and domain models separated.

### Rationale
- Clear separation between API contracts and internal models
- Easier to maintain when API changes
- Strict TypeScript compilation requires complete types

### Directory Structure

```
src/types/
├── dto/                # API request/response types
│   ├── account.dto.ts
│   ├── workflow.dto.ts
│   └── ...
├── domain/             # Internal domain models
│   ├── organization.ts
│   ├── workflow.ts
│   └── ...
└── index.ts            # Public exports
```

---

## Conclusion

All major technology adaptations have been researched with concrete implementation patterns:

1. **Clerk** replaces Keycloak with automatic token refresh
2. **Zustand slices** replace MobX stores with selector pattern for computed values
3. **TanStack Query** handles server state with built-in deduplication and caching
4. **Custom SSE hook** integrates with Zustand for real-time updates
5. **CASL permissions** preserved with Zustand storage
6. **Axios + TanStack Query** for API layer

No unresolved clarifications remain. Ready for Phase 1: Design & Contracts.
