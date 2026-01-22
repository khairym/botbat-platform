---
name: Console Capability Roles Authorization
overview: Update the console frontend to properly extract and use capability roles from Keycloak tokens, map them directly to CASL permissions, and handle all edge cases including organization switching, token refresh, and fallback scenarios.
todos:
  - id: console-1
    content: Update getRolesFromToken to extract capability roles from realm_access.roles with proper filtering
    status: completed
  - id: console-2
    content: Rewrite casl.store.ts defineAbilitiesFor to map capability roles directly to CASL permissions
    status: completed
  - id: console-3
    content: Create capability-roles.ts constant file with membership role to capability role mapping for API fallback
    status: completed
  - id: console-4
    content: Update updateCASLPermissionsFromOrganization to use capability roles and handle API fallback mapping
    status: completed
    dependencies:
      - console-1
      - console-3
  - id: console-5
    content: Add token refresh listener to update permissions when token refreshes
    status: completed
    dependencies:
      - console-1
      - console-2
  - id: console-6
    content: Update organization switching logic to refresh permissions without requiring token refresh
    status: completed
    dependencies:
      - console-4
  - id: console-7
    content: Add comprehensive error handling and logging for all edge cases
    status: completed
    dependencies:
      - console-1
      - console-2
      - console-4
  - id: console-8
    content: Update account-switcher to properly trigger permission updates
    status: completed
    dependencies:
      - console-6
  - id: console-9
    content: Verify all permission checks in components work with new capability-based system
    status: completed
    dependencies:
      - console-2
  - id: console-10
    content: Add debugging utilities and ensure proper logging throughout authorization flow
    status: completed
    dependencies:
      - console-7
---

# Console Capability Roles Authorization Implementation

## Overview

Update the console to extract capability roles (workflow-view, campaign-create, etc.) from Keycloak tokens and map them directly to CASL permissions, replacing the membership role-based system.

## Architecture Flow

```mermaid
graph TD
    A[User Logs In] --> B[Keycloak Token Issued]
    B --> C[Token Contains Capability Roles in realm_access.roles]
    C --> D[Extract Capability Roles from Token]
    D --> E[Map Capability Roles to CASL Permissions]
    E --> F[Update CASL Store]
    F --> G[UI Components Use CASL]
    
    H[Organization Switch] --> I[Re-fetch Token/Roles]
    I --> D
    
    J[Token Refresh] --> K[Extract New Roles]
    K --> E
    
    L[Token Missing Roles] --> M[Fallback to API]
    M --> N[Map Membership Role to Capabilities]
    N --> E
```



## Implementation Steps

### 1. Update `getRolesFromToken` to Extract Capability Roles

**File**: `botbat-console/src/contexts/AuthContext.tsx`

- Extract capability roles from `realm_access.roles`
- Capability roles format: `{resource}-{action}` (e.g., `workflow-view`, `campaign-create`)
- Filter out system roles: `offline_access`, `uma_authorization`, `default-roles-*`
- Filter out composite roles: roles ending with `-capabilities`
- Also check `resource_access[clientId].roles` as fallback
- Return array of capability role strings

**Corner Cases**:

- Token not yet parsed → return empty array
- No realm_access → check resource_access
- Token contains both capability and composite roles → filter composites
- Token has no roles → return empty array (triggers API fallback)

### 2. Update CASL Store to Map Capability Roles Directly

**File**: `botbat-console/src/stores/casl.store.ts`

- Replace `defineAbilitiesFor` to parse capability roles
- Parse format: `{resource}-{action}` (e.g., `workflow-view` → can('read', 'workflow'))
- Remove membership role mapping logic
- Map resources: workflow, campaign, channel, cdp, organization, conversation, integration, user, role, billing, apiKey, webhook
- Map actions: view/read → 'read', create → 'create', update → 'update', delete → 'delete', manage → 'manage', execute → 'execute', publish → 'publish', configure → 'configure', import → 'import', export → 'export'

**Special Handling**:

- `organization-manage` without `organization-delete` → cannot delete organization
- Any view capability → can read analytics
- Handle multi-part actions (e.g., `channel-configure`)

**Corner Cases**:

- Invalid capability role format → log warning, skip
- Unknown resource → skip with warning
- Unknown action → skip with warning
- Empty roles array → no permissions (read-only access)

### 3. Update API Fallback to Map Membership Roles

**File**: `botbat-console/src/contexts/AuthContext.tsx`

- When token doesn't have capability roles, fetch membership role from API
- Map membership role to capability roles using mapping:
- Use `ROLE_PERMISSIONS` mapping from backend (import or recreate)
- Convert to capability role format: `{resource}-{action}`
- Pass mapped capability roles to CASL store

**Corner Cases**:

- API returns unknown membership role → default to reporter capabilities
- API fails → keep current permissions or set empty
- Membership role changes → refresh and re-map

### 4. Handle Organization Switching

**File**: `botbat-console/src/contexts/AuthContext.tsx`

- When organization changes (localStorage `currentOrganization` updates):
- Token should already have roles for all orgs (inherited from groups)
- Extract roles from token again (roles are org-scoped via groups)
- Update CASL permissions immediately
- No need to re-fetch token (roles are in current token)

**Corner Cases**:

- Organization ID invalid → clear permissions
- User not member of new org → show error, revert switch
- Token doesn't have roles for new org → fetch from API

### 5. Handle Token Refresh

**File**: `botbat-console/src/contexts/AuthContext.tsx`

- Listen for Keycloak token refresh events
- On token refresh:
- Re-parse token
- Extract capability roles from new token
- Update CASL permissions
- Log role changes for debugging

**Corner Cases**:

- Token refresh fails → keep current permissions
- New token missing roles → fallback to API
- Roles changed in Keycloak → automatically reflect on refresh

### 6. Update Account Switcher

**File**: `botbat-console/src/components/account-switcher.tsx`

- When switching organizations:
- Set new organization in localStorage
- Trigger permission update via AuthContext
- Optionally: refresh token to ensure latest roles

**Corner Cases**:

- Switch fails → revert to previous org
- No permission to access new org → show error

### 7. Add Capability Role Mapping Constant

**File**: `botbat-console/src/constants/capability-roles.ts` (new file)

- Define mapping from membership roles to capability roles
- Should match backend `ROLE_PERMISSIONS` structure
- Used for API fallback scenario
- Format: `{ membershipRole: ['resource-action', ...] }`

### 8. Update Permission Checks Throughout App

**Files**: All components using `usePermission` or `Can` component

- Verify permission checks use correct action/subject pairs
- Update any hardcoded role checks to use capability checks
- Examples:
- Workflow list: `can('read', 'workflow')` → requires `workflow-view`
- Campaign create: `can('create', 'campaign')` → requires `campaign-create`
- Organization settings: `can('manage', 'organization')` → requires `organization-manage`

### 9. Add Debugging and Logging

**Files**: `botbat-console/src/contexts/AuthContext.tsx`, `botbat-console/src/stores/casl.store.ts`

- Log extracted capability roles
- Log CASL permission mapping
- Log organization switches
- Log token refresh events
- Add debug mode toggle (dev only)

**Corner Cases to Log**:

- Token missing roles
- API fallback triggered
- Invalid capability role format
- Organization switch failures

### 10. Handle Multi-Organization Scenarios

**File**: `botbat-console/src/contexts/AuthContext.tsx`

- User may belong to multiple organizations
- Token contains roles from all organizations (via groups)
- Capability roles are organization-scoped through group inheritance
- Active organization determines which capabilities are relevant
- When switching orgs, roles should already be in token (from group membership)

**Corner Cases**:

- User has different roles in different orgs → token has all roles, org switch changes active set
- User removed from org → roles still in token until refresh → need to validate org membership
- User added to new org → roles in token on next refresh

### 11. Token Validation and Error Handling

**File**: `botbat-console/src/contexts/AuthContext.tsx`

- Validate token has required claims
- Handle expired tokens gracefully
- Handle missing realm_access gracefully
- Provide user-friendly error messages

**Corner Cases**:

- Token expired → redirect to login
- Token invalid → clear auth state
- Missing roles → show "insufficient permissions" message

### 12. Testing Checklist

- [ ] Capability roles extracted from token correctly
- [ ] CASL permissions mapped correctly from capability roles
- [ ] Organization switching updates permissions
- [ ] Token refresh updates permissions
- [ ] API fallback works when token missing roles
- [ ] Invalid capability roles handled gracefully
- [ ] Multi-organization scenarios work
- [ ] Permission checks work in UI components
- [ ] Error states handled properly
- [ ] Logging provides useful debugging info

## Key Files to Modify

1. **`botbat-console/src/contexts/AuthContext.tsx`**

- Update `getRolesFromToken` to extract capability roles
- Update `updateCASLPermissionsFromOrganization` to use capability roles
- Add token refresh listener
- Add organization switch handler

2. **`botbat-console/src/stores/casl.store.ts`**

- Rewrite `defineAbilitiesFor` to map capability roles directly
- Remove membership role mapping
- Handle capability role parsing

3. **`botbat-console/src/constants/capability-roles.ts`** (new)

- Define membership role to capability role mapping
- Used for API fallback

4. **`botbat-console/src/components/account-switcher.tsx`**

- Ensure organization switch triggers permission update

## Edge Cases to Handle

1. **Token State**

- Token not yet loaded → Wait for token before checking roles
- Token expired → Trigger refresh or redirect to login
- Token missing `realm_access` → Check `resource_access`, then API fallback

2. **Role Extraction**

- Token has no roles → API fallback
- Token has composite roles only → Filter them out, use capability roles
- Token has invalid role format → Log warning, skip invalid roles
- Token has roles from multiple orgs → All roles present, org switch doesn't need token refresh

3. **Organization Switching**

- Switch to org user isn't member of → Validate membership before switch
- Switch fails → Revert to previous org
- No org selected → Default to first org, show warning

4. **Permission Mapping**

- Unknown capability role → Log warning, skip
- Partial capability set → User has limited permissions
- All capabilities → Full access (owner)

5. **Token Refresh**

- Refresh fails → Keep current permissions
- Refresh changes roles → Update permissions automatically
- Refresh removes roles → Fallback to API

6. **API Fallback**

- API returns membership role → Map to capability roles
- API fails → Keep current permissions or show error
- API returns unknown role → Default to minimal permissions

## Example: Capability Role to CASL Mapping

```typescript
// Token contains: ['workflow-view', 'workflow-create', 'campaign-view']
// Maps to CASL:
can('read', 'workflow')    // from workflow-view
can('create', 'workflow')  // from workflow-create
can('read', 'campaign')    // from campaign-view



```