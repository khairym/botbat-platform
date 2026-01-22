# Enterprise Upgrade Request Feature - Implementation Guide

## Overview
This feature allows organizations to request an upgrade to the Enterprise plan through a form. Each organization can have only one active upgrade request.

## Backend Implementation ✅ COMPLETED

### 1. Database Schema (`prisma/schema.prisma`)
Added `EnterpriseUpgradeRequest` model with the following fields:
- `organizationId` (unique) - Only one request per organization
- User information: `requestedBy`, `reviewedBy`
- Request details: `useCases`, `estimatedAgents`, `estimatedChannels`, `estimatedMsgVolume`
- Optional fields: `companySize`, `industry`, `additionalNotes`
- Status tracking: `status` (PENDING, UNDER_REVIEW, APPROVED, REJECTED, COMPLETED, CANCELLED)
- Review information: `reviewedAt`, `reviewNotes`

Migration created: `20260110191059_add_enterprise_upgrade_request`

### 2. Backend Services & Controllers
**Files Created:**
- `src/modules/billing/dto/enterprise-upgrade.dto.ts` - DTOs with validation
- `src/modules/billing/services/enterprise-upgrade.service.ts` - Business logic
- `src/modules/billing/controllers/enterprise-upgrade.controller.ts` - API endpoints

**API Endpoints:**
- `POST /api/v1/billing/enterprise-upgrade/request` - Submit upgrade request
- `GET /api/v1/billing/enterprise-upgrade/request` - Get organization's request
- `GET /api/v1/billing/enterprise-upgrade/requests` - List all requests (Admin only)
- `PUT /api/v1/billing/enterprise-upgrade/requests/:id/status` - Update status (Admin only)
- `DELETE /api/v1/billing/enterprise-upgrade/request/cancel` - Cancel request
- `DELETE /api/v1/billing/enterprise-upgrade/requests/:id` - Delete request (Admin only)

**Features:**
- ✅ Only one request per organization
- ✅ Status transition validation
- ✅ Admin-only endpoints protected with `@Roles({ roles: ['admin'] })`
- ✅ Automatic replacement of completed/rejected requests

### 3. Frontend Service (`botbat-console/src/services/billing.service.ts`)
Added TypeScript interfaces and API functions:
```typescript
- EnterpriseUpgradeRequest interface
- CreateEnterpriseUpgradeRequestDto interface
- createEnterpriseUpgradeRequest()
- getEnterpriseUpgradeRequest()
- cancelEnterpriseUpgradeRequest()
```

## Frontend Components - TO BE IMPLEMENTED

### Components to Create

#### 1. Enterprise Upgrade Request Form
**Location:** `botbat-console/src/components/billing/EnterpriseUpgradeRequestForm.tsx`

**Purpose:** Form for submitting enterprise upgrade requests

**Props:**
```typescript
interface EnterpriseUpgradeRequestFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}
```

**Fields:**
1. **Use Cases** (required)
   - Type: Textarea
   - Min length: 50 characters
   - Max length: 2000 characters
   - Placeholder: "Describe your business use cases and why you need enterprise features..."

2. **Estimated Number of Agents** (required)
   - Type: Number input
   - Min: 1
   - Label: "How many agents will use the platform?"

3. **Estimated Number of Channels** (required)
   - Type: Number input
   - Min: 1
   - Label: "How many communication channels do you need?"

4. **Estimated Monthly Message Volume** (required)
   - Type: Number input
   - Min: 1
   - Label: "Expected monthly message volume"

5. **Company Size** (optional)
   - Type: Select dropdown
   - Options: "1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"

6. **Industry** (optional)
   - Type: Text input
   - Placeholder: "e.g., E-commerce, Healthcare, Finance..."

7. **Additional Notes** (optional)
   - Type: Textarea
   - Max length: 1000 characters
   - Placeholder: "Any specific requirements or questions..."

**Validation:**
- Client-side validation matching backend constraints
- Show error messages for invalid inputs
- Disable submit button while submitting

**Submission Flow:**
1. Validate all fields
2. Call `createEnterpriseUpgradeRequest(formData)`
3. On success:
   - Show success toast: "Enterprise upgrade request submitted successfully!"
   - Call `onSuccess()` callback
4. On error:
   - If 409 Conflict: Show "You already have an active enterprise upgrade request"
   - Other errors: Show generic error message

#### 2. Enterprise Upgrade Request Status Card
**Location:** `botbat-console/src/components/billing/EnterpriseUpgradeRequestStatus.tsx`

**Purpose:** Display current request status and details

**Props:**
```typescript
interface EnterpriseUpgradeRequestStatusProps {
  request: EnterpriseUpgradeRequest;
  onCancel?: () => void;
}
```

**Display Elements:**
1. **Status Badge**
   - PENDING: Yellow/Orange badge "Pending Review"
   - UNDER_REVIEW: Blue badge "Under Review"
   - APPROVED: Green badge "Approved"
   - REJECTED: Red badge "Rejected"
   - COMPLETED: Green badge with checkmark "Completed"
   - CANCELLED: Gray badge "Cancelled"

2. **Request Details:**
   - Submitted date
   - Estimated agents
   - Estimated channels
   - Estimated message volume
   - Use cases (collapsible/expandable)
   - Company size (if provided)
   - Industry (if provided)

3. **Actions:**
   - **Cancel Button** (only if status is PENDING or UNDER_REVIEW)
     - Confirm dialog before canceling
     - Call `cancelEnterpriseUpgradeRequest()`

4. **Admin Review Section** (if reviewed):
   - Reviewed by
   - Reviewed date
   - Review notes

#### 3. Update PlanSelector Component
**Location:** `botbat-console/src/components/shared/PlanSelector.tsx`

**Changes Needed:**

**In the Enterprise Plan Card:**
Replace the current CTA button logic with:

```typescript
// Inside the Enterprise plan card rendering
const renderEnterpriseAction = () => {
  // Fetch request status on component mount
  const [upgradeRequest, setUpgradeRequest] = useState<EnterpriseUpgradeRequest | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    getEnterpriseUpgradeRequest().then(setUpgradeRequest);
  }, []);

  if (upgradeRequest) {
    // Show status instead of button
    return <EnterpriseUpgradeRequestStatus request={upgradeRequest} />;
  }

  if (showForm) {
    return (
      <EnterpriseUpgradeRequestForm
        onSuccess={() => {
          setShowForm(false);
          // Refresh request status
          getEnterpriseUpgradeRequest().then(setUpgradeRequest);
        }}
        onCancel={() => setShowForm(false)}
      />
    );
  }

  return (
    <Button onClick={() => setShowForm(true)}>
      Request Enterprise Upgrade
    </Button>
  );
};
```

**Current code location to modify:**
- Find where Enterprise plan renders the "Contact Us" or similar button
- Replace with the new logic above

#### 4. Add to Billing Page
**Location:** `botbat-console/src/pages/account/billing.tsx`

**Changes:**

Add a new section in the "Plans" tab to show enterprise upgrade request status:

```typescript
// In the Plans tab section, before the PlanSelector
const EnterpriseRequestSection = () => {
  const [request, setRequest] = useState<EnterpriseUpgradeRequest | null>(null);

  useEffect(() => {
    getEnterpriseUpgradeRequest().then(setRequest);
  }, []);

  if (!request) return null;

  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold mb-4">Enterprise Upgrade Request</h3>
      <EnterpriseUpgradeRequestStatus
        request={request}
        onCancel={() => {
          // Refresh after cancel
          getEnterpriseUpgradeRequest().then(setRequest);
        }}
      />
    </div>
  );
};

// Then in the Plans tab JSX:
<TabPanel value="plans">
  <EnterpriseRequestSection />
  <PlanSelector mode="billing" ... />
</TabPanel>
```

## Implementation Steps

### Step 1: Create the Enterprise Upgrade Request Form Component
1. Create file: `botbat-console/src/components/billing/EnterpriseUpgradeRequestForm.tsx`
2. Import necessary dependencies (React, form library, API service)
3. Implement form with all required and optional fields
4. Add client-side validation
5. Handle form submission and error states

### Step 2: Create the Status Card Component
1. Create file: `botbat-console/src/components/billing/EnterpriseUpgradeRequestStatus.tsx`
2. Implement status badge with color coding
3. Display request details
4. Add cancel functionality with confirmation dialog
5. Style the component to match existing billing UI

### Step 3: Update PlanSelector
1. Open `botbat-console/src/components/shared/PlanSelector.tsx`
2. Find the Enterprise plan card rendering logic
3. Add state for tracking upgrade request
4. Add state for showing/hiding form
5. Replace "Contact Us" button with conditional rendering:
   - Show status card if request exists
   - Show form if user clicks "Request Upgrade"
   - Show "Request Enterprise Upgrade" button by default

### Step 4: Update Billing Page
1. Open `botbat-console/src/pages/account/billing.tsx`
2. Add EnterpriseRequestSection component before PlanSelector in Plans tab
3. Ensure proper refresh after actions

### Step 5: Testing
1. **Test Form Submission:**
   - Fill out form with valid data → Should succeed
   - Try to submit with missing required fields → Should show validation errors
   - Try to submit twice → Should show "already exists" error

2. **Test Status Display:**
   - Submit request → Should show PENDING status
   - Check status badge colors for different states
   - Test cancel functionality

3. **Test Plan Selector Integration:**
   - Visit plan selector
   - Enterprise plan should show "Request Upgrade" button
   - After submitting, should show status card
   - After canceling, should show button again

## UI/UX Considerations

### Form Design
- Use a card/modal layout
- Group related fields together
- Show character counts for text areas
- Provide helpful placeholder text and labels
- Use progressive disclosure for optional fields

### Status Display
- Use clear, user-friendly status labels
- Provide context: "What happens next?" section
- Show estimated response time
- Include contact information for questions

### Messaging
- **PENDING**: "Your request has been submitted. Our team will review it within 1-2 business days."
- **UNDER_REVIEW**: "Our team is reviewing your enterprise upgrade request. We'll contact you soon."
- **APPROVED**: "Congratulations! Your enterprise upgrade has been approved. Our team will contact you to complete the setup."
- **REJECTED**: "We're unable to approve your request at this time. [Review notes]. Please contact support for more information."
- **COMPLETED**: "Your organization has been successfully upgraded to Enterprise."
- **CANCELLED**: "Your enterprise upgrade request was cancelled."

## Admin Panel (Future Enhancement)

To manage enterprise upgrade requests, create an admin panel:

**Location:** `botbat-console/src/pages/admin/enterprise-requests.tsx`

**Features:**
- List all requests with filters (status, date)
- View request details
- Update request status
- Add review notes
- Bulk actions

**API Usage:**
```typescript
// Get all requests (admin only)
const requests = await api.get('/billing/enterprise-upgrade/requests?status=PENDING');

// Update status (admin only)
await api.put(`/billing/enterprise-upgrade/requests/${id}/status`, {
  status: 'APPROVED',
  reviewNotes: 'Approved for 50 agents, 20 channels'
});
```

## Error Handling

### Common Errors and Messages:
1. **409 Conflict** - "You already have an active enterprise upgrade request"
2. **403 Forbidden** - "You don't have permission to perform this action"
3. **404 Not Found** - "Enterprise upgrade request not found"
4. **400 Bad Request** - Display validation errors from backend

## Security Notes

- All endpoints require authentication via JWT
- Admin endpoints protected with `@Roles({ roles: ['admin'] })`
- Users can only view/modify their own organization's request
- Admins can view/modify all requests

## Database Cleanup

Old requests (COMPLETED, REJECTED, CANCELLED) can be automatically cleaned up:
- Keep for 90 days after completion/rejection
- Archive instead of delete for audit trail
- Implement as a cron job in `BillingSchedulerService`

## Next Steps After Implementation

1. **Email Notifications:**
   - Send email when request is submitted
   - Send email when status changes
   - Send email to admins for new requests

2. **Slack/Teams Integration:**
   - Notify sales team in Slack when new request arrives
   - Auto-create ticket in CRM

3. **Analytics:**
   - Track conversion rate from request to enterprise
   - Monitor average approval time
   - Identify common use cases

4. **Auto-Approval Logic (Advanced):**
   - For certain criteria, auto-approve requests
   - E.g., existing customers on PROFESSIONAL plan

## Files Modified

### Backend
- ✅ `prisma/schema.prisma` - Added EnterpriseUpgradeRequest model
- ✅ `src/modules/billing/dto/enterprise-upgrade.dto.ts` - Created
- ✅ `src/modules/billing/services/enterprise-upgrade.service.ts` - Created
- ✅ `src/modules/billing/controllers/enterprise-upgrade.controller.ts` - Created
- ✅ `src/modules/billing/billing.module.ts` - Updated to include new service/controller

### Frontend
- ✅ `src/services/billing.service.ts` - Added enterprise request APIs
- ⏳ `src/components/billing/EnterpriseUpgradeRequestForm.tsx` - TO CREATE
- ⏳ `src/components/billing/EnterpriseUpgradeRequestStatus.tsx` - TO CREATE
- ⏳ `src/components/shared/PlanSelector.tsx` - TO UPDATE
- ⏳ `src/pages/account/billing.tsx` - TO UPDATE

## Summary

**Completed:**
✅ Database schema and migration
✅ Backend API endpoints with validation
✅ Frontend service layer
✅ Documentation

**To Do:**
- Create EnterpriseUpgradeRequestForm component
- Create EnterpriseUpgradeRequestStatus component
- Update PlanSelector to integrate the form
- Update billing page to show request status
- Test the complete flow

The backend is fully functional and ready. The frontend components can be implemented following the detailed specifications above.
