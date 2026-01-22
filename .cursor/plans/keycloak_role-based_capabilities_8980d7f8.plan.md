---
name: Keycloak Role-Based Capabilities
overview: Refactor authorization to use Keycloak's default RoleGuard with capability roles instead of membership_role checks. Each membership_role maps to a set of system capability roles (e.g., workflow-view, workflow-create) that are assigned via Keycloak groups for organization scoping.
todos:
  - id: "1"
    content: Create KeycloakCapabilityRolesService to generate and initialize all capability roles from ROLE_PERMISSIONS mapping
    status: completed
  - id: "2"
    content: Create KeycloakCompositeRolesService to manage composite roles per organization group
    status: completed
    dependencies:
      - "1"
  - id: "3"
    content: Update OrganizationMembershipService to assign capability roles via composite roles in groups
    status: completed
    dependencies:
      - "1"
      - "2"
  - id: "4"
    content: Update KeycloakRoleService to map membership roles to capability roles instead of organization roles
    status: completed
    dependencies:
      - "1"
  - id: "5"
    content: Update all controllers to use @Roles() decorator with capability roles instead of @OrgRole()
    status: completed
    dependencies:
      - "1"
  - id: "6"
    content: Remove custom KeycloakRBACGuard and update code to rely on Keycloak default RoleGuard
    status: completed
    dependencies:
      - "5"
  - id: "7"
    content: Update AccountOnboardingService to use group-based composite role assignment
    status: completed
    dependencies:
      - "2"
      - "3"
  - id: "8"
    content: Create migration script to initialize capability roles and migrate existing organizations
    status: completed
    dependencies:
      - "1"
      - "2"
  - id: "9"
    content: Update documentation to reflect capability role system
    status: completed
---

# Keycloak Role-Based Capability System

## Overview

Replace membership_role-based authorization with Keycloak capability roles. Each membership_role (owner, admin, etc.) maps to a set of system capability roles (workflow-view, workflow-create, campaign-manage, etc.) that are assigned to users through Keycloak groups for organization scoping.

## Architecture Flow

```mermaid
graph TD
    A[User Assigned Membership Role] --> B[Map to Capability Roles]
    B --> C[Get Organization Keycloak Group]
    C --> D[Check/Create Composite Role for Group]
    D --> E[Assign Composite Role to Group]
    E --> F[Add User to Group]
    F --> G[User Inherits Capability Roles]
    G --> H[Token Contains Roles]
    H --> I[RoleGuard Checks @Roles Decorator]
    I --> J{Access Granted?}
    J -->|Yes| K[Allow Request]
    J -->|No| L[Deny Request]
```



## Implementation Steps

### 1. Create Capability Role Service

**File**: `botbat-apis/src/shared/auth/services/keycloak-capability-roles.service.ts`

- Generate capability roles from `ROLE_PERMISSIONS` mapping
- Format: `{resource}-{action}` (e.g., `workflow-view`, `workflow-create`, `campaign-manage`)
- Create all capability roles as realm-level roles in Keycloak
- Method: `initializeCapabilityRoles()` - creates all roles once
- Method: `getCapabilityRolesForMembership(membershipRole: string): string[]` - returns capability roles for a membership role

### 2. Create Composite Role Mapping

**File**: `botbat-apis/src/shared/auth/services/keycloak-composite-roles.service.ts`

- Create composite roles per organization group for each membership_role
- Format: `org-{groupId}-{membershipRole}-capabilities`
- Each composite role includes all capability roles for that membership_role
- Method: `ensureCompositeRoleForGroup(groupId: string, membershipRole: string): Promise<string>`
- Method: `assignCompositeRoleToGroup(groupId: string, compositeRoleName: string)`

### 3. Update OrganizationMembershipService

**File**: `botbat-apis/src/shared/auth/services/organization-membership.service.ts`

- When adding membership:

1. Get organization's Keycloak group
2. Ensure composite role exists for the membership_role in that group
3. Assign composite role to the group if not already assigned
4. Add user to group (user inherits composite role → capability roles)

- When updating membership:

1. Remove old composite role from user (via group removal/reassignment)
2. Add new composite role (via new group membership)

- When removing membership:

1. Remove user from group (removes all inherited roles for that org)

### 4. Update Role Mapping

**File**: `botbat-apis/src/shared/auth/services/keycloak-role.service.ts`

- Replace `mapMembershipRoleToKeycloakRole` with capability role mapping
- Add method: `getCapabilityRolesForMembershipRole(membershipRole: string): string[]`
- Remove organization role constants (org-owner, org-admin, etc.)
- Use capability roles instead

### 5. Update Controllers to Use @Roles Decorator

**Files**: All controller files using `@OrgRole` decorator

- Replace `@OrgRole('owner', 'admin')` with `@Roles('workflow-view', 'workflow-create')`
- Use specific capability roles needed for each endpoint
- Keep `@UseGuards(AuthGuard)` - Keycloak's RoleGuard is already global
- Examples:
- Workflow view: `@Roles('workflow-view')`
- Workflow create: `@Roles('workflow-create')`
- Workflow manage: `@Roles('workflow-manage', 'workflow-update', 'workflow-delete')`

### 6. Remove Custom Guards

**Files**:

- `botbat-apis/src/shared/guards/keycloak-rbac.guard.ts` - DELETE
- `botbat-apis/src/shared/guards/roles.guard.ts` - DELETE (or keep for legacy if needed)
- Remove `@OrgRole` decorator usage
- Remove `RolesGuard` from any `@UseGuards`

### 7. Update Account Onboarding Service

**File**: `botbat-apis/src/modules/organization/services/account-onboarding.service.ts`

- When creating organization:

1. Create Keycloak group
2. Ensure composite role for 'owner' exists
3. Assign composite role to group
4. Add owner user to group

- When adding members:

1. Ensure composite role for their membership_role exists
2. Add user to group

### 8. Update Invitation Service

**File**: `botbat-apis/src/modules/user-management/services/invitation.service.ts`

- Use `OrganizationMembershipService.addMembership()` which handles capability role assignment
- Remove any direct role assignment logic

### 9. Create Migration Script

**File**: `botbat-apis/scripts/migrate-to-capability-roles.ts`

- Initialize all capability roles in Keycloak
- For each existing organization:
- Create composite roles for each membership_role type
- Assign composite roles to organization's Keycloak group
- Re-add existing members to groups to inherit roles

### 10. Update Documentation

**Files**:

- Update `KEYCLOAK_ORGANIZATION_INTEGRATION.md`
- Create `CAPABILITY_ROLES_GUIDE.md` explaining the new system
- Update API documentation with required capability roles per endpoint

## Key Files to Modify

1. **New Services**:

- `keycloak-capability-roles.service.ts` - Manages capability role creation
- `keycloak-composite-roles.service.ts` - Manages composite roles per group

2. **Modified Services**:

- `organization-membership.service.ts` - Assigns via groups
- `keycloak-role.service.ts` - Capability role mapping
- `account-onboarding.service.ts` - Group-based role assignment

3. **Controllers**: Update all to use `@Roles()` with capability roles
4. **Remove**: Custom RBAC guards

## Example: Workflow Endpoint Protection

```typescript
// Before
@UseGuards(AuthGuard, RolesGuard)
@OrgRole('owner', 'admin')
@Get('/workflows')
async getWorkflows() { }

// After
@UseGuards(AuthGuard) // RoleGuard is global
@Roles('workflow-view')
@Get('/workflows')
async getWorkflows() { }

@Roles('workflow-create')
@Post('/workflows')
async createWorkflow() { }
```



## Role Assignment Flow

```mermaid
sequenceDiagram
    participant API
    participant MembershipService
    participant CapabilityService
    participant CompositeService
    participant Keycloak
    participant User

    API->>MembershipService: addMembership(userId, orgId, 'admin')
    MembershipService->>CapabilityService: getCapabilityRoles('admin')
    CapabilityService-->>MembershipService: ['workflow-view', 'workflow-create', ...]
    MembershipService->>CompositeService: ensureCompositeRole(groupId, 'admin')
    CompositeService->>Keycloak: Create composite role with capabilities
    Keycloak-->>CompositeService: Role created
    CompositeService->>Keycloak: Assign to group
    MembershipService->>Keycloak: Add user to group
    Keycloak->>User: User inherits composite role → capability roles
    User->>API: Request with token containing roles
    API->>RoleGuard: Check @Roles('workflow-view')
    RoleGuard->>Keycloak: Validate role in token
    Keycloak-->>RoleGuard: Role present
    RoleGuard-->>API: Allow access
```



## Testing Checklist

- [ ] All capability roles created in Keycloak
- [ ] Composite roles created per organization group
- [ ] Users inherit correct roles when added to groups
- [ ] Roles appear in JWT tokens
- [ ] RoleGuard correctly validates capability roles