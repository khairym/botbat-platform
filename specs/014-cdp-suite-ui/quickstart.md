# Quickstart: CDP Suite UI

**Feature**: 014-cdp-suite-ui
**Date**: 2026-02-08

## Prerequisites

1. **botbat-console running locally**:
   ```bash
   cd botbat-console
   npm install
   npm run dev
   ```

2. **botbat-apis running** (provides the CDP backend):
   ```bash
   cd botbat-apis
   npm run start:dev
   ```

3. **Apache Unomi running** (the CDP data engine):
   - Default URL: `http://localhost:8181/cxs/`
   - Default credentials: `karaf` / `karaf`
   - Ensure Unomi is accessible from botbat-apis

4. **Environment variables** (botbat-console `.env`):
   ```
   VITE_API_BASE_URL=http://localhost:3000
   ```

5. **Environment variables** (botbat-apis `.env`):
   ```
   CDP_BASE_URL=http://localhost:8181/cxs/
   ```

## Key Files to Modify

### Routes (`router/routes.ts`)

Add new routes to the `privateRoutes` array following the existing pattern:

```typescript
// Existing pattern:
{
  path: "/customers/people",
  component: React.lazy(() => import("../pages/customers/people")),
  permission: { action: "read", subject: "cdp" },
},

// Add new routes:
{
  path: "/customers/dashboard",
  component: React.lazy(() => import("../pages/customers/dashboard")),
  permission: { action: "read", subject: "cdp" },
},
{
  path: "/customers/rules",
  component: React.lazy(() => import("../pages/customers/rules")),
  permission: { action: "read", subject: "cdp" },
},
// ... etc for each new entity
```

### Wrapper Pages (`pages/customers/`)

Each new entity gets a thin wrapper page:

| File | Purpose |
|------|---------|
| `pages/customers/dashboard/index.tsx` | CDP Dashboard wrapper |
| `pages/customers/rules/index.tsx` | Rules list wrapper |
| `pages/customers/definitions/index.tsx` | Definitions manager wrapper |
| `pages/customers/goals/index.tsx` | Goals list wrapper |
| `pages/customers/properties/index.tsx` | Properties manager wrapper |
| `pages/customers/personas/index.tsx` | Personas list wrapper |
| `pages/customers/lists/index.tsx` | Lists management wrapper |

### Implementation Pages (`pages/cdp/`)

Each new entity gets an implementation component:

| File | Purpose |
|------|---------|
| `pages/cdp/dashboard/index.tsx` | CDPDashboard component |
| `pages/cdp/events/index.tsx` | EventExplorer (replace stub) |
| `pages/cdp/rules/index.tsx` | RulesManagement component |
| `pages/cdp/rules/[id].tsx` | RuleEditor (create/edit) |
| `pages/cdp/definitions/index.tsx` | DefinitionsManager (actions/conditions tabs) |
| `pages/cdp/goals/index.tsx` | GoalsManagement component |
| `pages/cdp/goals/[id].tsx` | GoalDetail with report |
| `pages/cdp/properties/index.tsx` | PropertiesManager component |
| `pages/cdp/personas/index.tsx` | PersonasManagement component |
| `pages/cdp/lists/index.tsx` | ListsManagement component |

### Backend — New Modules (`botbat-apis/src/modules/cdp/`)

| Directory | Purpose |
|-----------|---------|
| `cdp-labels/labels.controller.ts` | Label CRUD endpoints (7 routes) |
| `cdp-labels/labels.service.ts` | Hybrid PostgreSQL (metadata) + Unomi (profile tags) |
| `cdp-labels/labels.dto.ts` | CreateLabelDto, UpdateLabelDto, ApplyLabelDto |
| `cdp-consent/consent.controller.ts` | Consent CRUD + stats + audit (5 routes) |
| `cdp-consent/consent.service.ts` | Hybrid Unomi (current state) + PostgreSQL (audit log) |
| `cdp-consent/consent.dto.ts` | UpdateConsentDto, ConsentExportDto |

Also requires Prisma schema additions for `Label` and `ConsentAuditEntry` models.

### Frontend — Extend Existing Files

| File | Changes |
|------|---------|
| `services/cdp.service.ts` | Add methods for labels, consent, rules, goals, definitions, sessions, personas, lists |
| `components/layout/sidebar` | Add new nav items under Customers section |
| `public/locales/en/customers.json` | Add translation keys for all new pages |
| `public/locales/ar/customers.json` | Add Arabic translations |

### Frontend — New/Missing shadcn Components (`components/ui/`)

| Component | Purpose |
|-----------|---------|
| `tabs.tsx` | Radix Tabs for Definitions page, Profile detail tabs (if not already present) |
| `switch.tsx` | Radix Switch for enable/disable toggles on rules, segments |
| `dialog.tsx` | Radix Dialog for confirmations (if Modal.tsx doesn't cover all cases) |
| `color-picker.tsx` | Simple color picker for label colors |

### Frontend — New Shared CDP Components (`components/cdp/`)

| Component | Purpose |
|-----------|---------|
| `ConditionBuilder/` | Extracted from SegmentBuilder, reused by rules & goals |
| `RuleEditor/` | Rule condition + action editor UI |
| `EventTimeline/` | Reusable event timeline (used in profile detail & event explorer) |
| `MetadataDisplay/` | Shared Unomi metadata viewer (tags, system tags, enabled state) |
| `EntityDependencyWarning/` | "Used by X rules/segments" warning before delete |
| `ProfileImport/` | CSV import wizard with progress |
| `ConsentManager/` | Per-profile consent management (used in profile detail + consent page) |

## Development Workflow

### 1. Extend the service layer first

Add new methods to `CDPService` in `services/cdp.service.ts`:

```typescript
// Follow the existing pattern:
async getRules(): Promise<Rule[]> {
  const response = await api.get('/rules');
  return response.data;
}

async createRule(data: CreateRulePayload): Promise<Rule> {
  const response = await api.post('/rules', data);
  return response.data;
}

async deleteRule(id: string): Promise<void> {
  await api.delete(`/rules/${id}`);
}
```

### 2. Build the page component

Follow the existing PeopleManagement pattern:

```typescript
// pages/cdp/rules/index.tsx
const RulesManagement: React.FC = () => {
  const { t } = useTranslation('customers');
  const [rules, setRules] = useState<Rule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchRules = async () => {
      try {
        setIsLoading(true);
        const data = await cdpService.getRules();
        setRules(data);
      } catch (err) {
        setError(t('customers.rules.error.load', 'Failed to load rules'));
      } finally {
        setIsLoading(false);
      }
    };
    fetchRules();
  }, []);

  // Table, modals, actions...
};
```

### 3. Create the wrapper page

```typescript
// pages/customers/rules/index.tsx
const RulesPage: React.FC = () => {
  const { t } = useTranslation('customers');
  return (
    <ProtectedRoute action="read" subject="cdp">
      <div className="space-y-6">
        <PageHeader
          title={t('customers.rules.title', 'Rules')}
          description={t('customers.rules.description', 'Manage automation rules')}
          icon={Zap}
          iconBgColor="from-amber-500 to-amber-600"
        />
        <RulesManagement />
      </div>
    </ProtectedRoute>
  );
};
export default RulesPage;
```

### 4. Add the route

```typescript
// router/routes.ts - add to privateRoutes array
{
  path: "/customers/rules",
  component: React.lazy(() => import("../pages/customers/rules")),
  permission: { action: "read", subject: "cdp" },
},
```

### 5. Add sidebar navigation

Update the sidebar to include the new page link under the Customers section.

### 6. Add translations

```json
// public/locales/en/customers.json
{
  "customers.rules.title": "Rules",
  "customers.rules.description": "Manage automation rules that trigger actions based on events and conditions",
  "customers.rules.create": "Create Rule",
  "customers.rules.delete.confirm": "Are you sure you want to delete this rule?",
  "customers.rules.error.load": "Failed to load rules"
}
```

## Patterns to Follow

### Table Pattern (from PeopleManagement)
```html
<table className="min-w-full divide-y divide-gray-200">
  <thead className="bg-gray-50">
    <tr>
      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
        {t('customers.rules.table.name', 'Name')}
      </th>
    </tr>
  </thead>
  <tbody className="bg-white divide-y divide-gray-200">
    {rules.map(rule => (
      <tr key={rule.itemId} className="hover:bg-gray-50 transition-colors">
        <td className="px-6 py-4 whitespace-nowrap">{rule.metadata.name}</td>
      </tr>
    ))}
  </tbody>
</table>
```

### Modal/Form Pattern (from PeopleManagement)
```typescript
{showCreateModal && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
    <Card className="w-full max-w-md p-6 bg-white">
      <h2 className="text-lg font-semibold mb-4">{t('customers.rules.create')}</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
          <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
        </div>
      </div>
      <div className="flex justify-end gap-3 mt-6">
        <Button variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
        <Button onClick={handleCreate} disabled={isCreating}>
          {isCreating ? 'Creating...' : 'Create Rule'}
        </Button>
      </div>
    </Card>
  </div>
)}
```

### Service Call Pattern
```typescript
import cdpService from '@/services/cdp.service';

useEffect(() => {
  const fetch = async () => {
    try {
      setIsLoading(true);
      const data = await cdpService.getRules();
      setRules(data);
    } catch (err) {
      setError('Failed to load');
      message.error('Failed to load rules');
    } finally {
      setIsLoading(false);
    }
  };
  fetch();
}, [dependency]);
```

## Verification

After implementation, verify:

**Backend (labels + consent)**:
1. **Labels API** → `POST /api/v1/labels` creates a label in PostgreSQL; `POST /api/v1/labels/:id/profiles` adds tag to Unomi profile
2. **Consent API** → `PUT /api/v1/consent/profiles/:id` updates Unomi consent + creates PostgreSQL audit entry
3. **Consent stats** → `GET /api/v1/consent/stats` returns aggregate opt-in rates per channel

**Frontend (all pages)**:
4. **Navigate** to `/customers/dashboard` → dashboard loads with real metrics from Unomi
5. **Search** profiles at `/customers/people` → existing functionality works, uses shadcn Table
6. **View** events at `/customers/events` → existing real event data still works
7. **Create** a label at `/customers/labels` → label created, can be applied to profiles
8. **Manage** consent at `/customers/consent` → stats display, per-profile consent update works
9. **Wire** attributes at `/customers/properties` → mock data replaced with real API data
10. **Create** a rule at `/customers/rules` → condition + action save to Unomi
11. **Browse** definitions at `/customers/definitions` → actions and conditions tabs populated
12. **Create** a goal at `/customers/goals` → entry/target conditions save correctly
13. **Create** a persona at `/customers/personas` → persona saved and visible
14. **Create** a list at `/customers/lists` → list with associated profiles saved
15. **Switch organizations** → verify all CDP data changes to the new org's scope
16. **Permission check** → non-CDP users cannot access `/customers/*` routes
17. **shadcn consistency** → all tables use `Table`/`TableRow`/`TableCell`, all forms use `Input`/`Button`/`Card`
