---
name: Enterprise Plan Processing & User Pay-as-You-Go
overview: Implement Enterprise plan handling with custom pricing workflow, add user pay-as-you-go pricing, and create processing page for Enterprise requests.
todos: []
---

#Enterprise Plan Processing & User Pay-as-You-Go Implementation

## Overview

Implement Enterprise plan handling where subscriptions are created without payment, show a processing page instead of payment flow, and add user/agent pay-as-you-go pricing to all plans.

## Database Changes

### 1. Add PENDING_APPROVAL Subscription Status

- **File**: `botbat-apis/prisma/schema.prisma`
- Add `PENDING_APPROVAL` to `SubscriptionStatus` enum
- **File**: Create migration `botbat-apis/prisma/migrations/XXXXXX_add_pending_approval_status/migration.sql`
- Add enum value: `ALTER TYPE "SubscriptionStatus" ADD VALUE 'PENDING_APPROVAL';`

### 1b. Add Subscription Type for Add-ons

- **File**: `botbat-apis/prisma/schema.prisma`
- Add `SubscriptionType` enum:
  ```prisma
      enum SubscriptionType {
        MAIN_PLAN      // Primary plan subscription
        USER_LICENSE   // Add-on subscription for additional users
      }
  ```




- Add `type` field to `Subscription` model:
  ```prisma
      type            SubscriptionType @default(MAIN_PLAN)
      quantity        Int?              // For user licenses: number of users
  ```




- **File**: Create migration for subscription type
- This allows organizations to have multiple subscriptions: one main plan + multiple user license add-ons

## Backend Changes

### 2. Update Subscription Service for Enterprise Plans

- **File**: `botbat-apis/src/modules/billing/services/subscription.service.ts`
- In `createSubscription()` method:
- Check if plan type is `ENTERPRISE`
- If Enterprise: Skip Stripe subscription creation, create database-only subscription with `PENDING_APPROVAL` status
- Set appropriate period dates (e.g., 90 days for approval window)

### 3. Update Account Onboarding Service

- **File**: `botbat-apis/src/modules/organization/services/account-onboarding.service.ts`
- In `onboardOrganization()` method around line 577:
- Check if `selectedPlan.type === 'ENTERPRISE'`
- If Enterprise: Skip checkout session creation, create subscription directly with `PENDING_APPROVAL` status
- Return response without `checkoutUrl` but with `isEnterprise: true` flag

### 4. Update Plan Seed Script

- **File**: `botbat-apis/scripts/seed-plans.ts`
- Update all non-Enterprise plans to set `additionalUserPrice: 25` (or keep existing if already set)
- Add `user` to `overagePricing` object for all plans:
  ```typescript
        overagePricing: {
          whatsapp: 0.014,
          sms: 0.012,
          email: 0.0020,
          user: 25 // $25 per additional user per month
        }
  ```




- Update Enterprise plan description to clarify custom pricing negotiation

### 5. Update Plan Service

- **File**: `botbat-apis/src/modules/billing/services/plan.service.ts`
- Ensure `normalizePlanFeatures()` includes user pricing in overage pricing structure

### 5b. Create User License Subscription Service

- **File**: `botbat-apis/src/modules/billing/services/user-license.service.ts` (new)
- Create service to manage user license subscriptions:
- `createUserLicenseSubscription(organizationId, quantity, currency)` - Create add-on subscription for users
- `updateUserLicenseQuantity(subscriptionId, newQuantity)` - Update number of user licenses
- `cancelUserLicenseSubscription(subscriptionId)` - Cancel user license subscription
- `getUserLicenseSubscriptions(organizationId)` - Get all user license subscriptions for org
- `calculateUserLicenseCost(quantity, pricePerUser)` - Calculate total cost
- Integrate with Stripe to create recurring subscription items for user licenses
- Handle proration when quantity changes mid-cycle

### 5c. Create User License Controller

- **File**: `botbat-apis/src/modules/billing/controllers/user-license.controller.ts` (new)
- Endpoints:
- `POST /billing/user-licenses` - Create user license subscription
- `GET /billing/user-licenses` - Get all user license subscriptions
- `PATCH /billing/user-licenses/:id` - Update quantity
- `DELETE /billing/user-licenses/:id` - Cancel subscription
- `POST /billing/user-licenses/:id/checkout` - Get checkout URL for payment

### 5d. Update User Service to Check Limits

- **File**: `botbat-apis/src/modules/organization/services/user.service.ts`
- In `addUsersToOrganization()` method:
- Check current user count vs plan limit + active user license subscriptions
- If adding users would exceed limit, return error with:
    - Current count
    - Limit
    - Required additional licenses
    - Cost estimate
    - Flag: `requiresLicensePurchase: true`

### 5e. Create User License Plan/Product in Stripe

- **File**: `botbat-apis/src/modules/billing/services/stripe.service.ts`
- Add method `getOrCreateUserLicenseProduct()`:
- Create Stripe product for "Additional User License"
- Create Stripe price per user per month (configurable, default $25)
- Support multiple currencies
- Return price ID for use in subscriptions

### 5f. Create Stripe Products for Overage Types

- **File**: `botbat-apis/src/modules/billing/services/stripe.service.ts`
- Add methods to create/get Stripe products and prices for each overage type:
- `getOrCreateWhatsAppOverageProduct(planId, currency)`: Create product "WhatsApp Message Overage - {PlanName}"
- `getOrCreateSMSOverageProduct(planId, currency)`: Create product "SMS Message Overage - {PlanName}"
- `getOrCreateEmailOverageProduct(planId, currency)`: Create product "Email Message Overage - {PlanName}"
- Each method:
- Creates Stripe product if doesn't exist (one per plan per currency)
- Creates Stripe price with unit amount based on plan's overage pricing
- Stores product/price IDs in database (new table or plan metadata)
- Returns price ID for billing
- Pricing per plan:
- WhatsApp: $0.0090/message (or from plan.overagePricing.whatsapp)
- SMS: $0.0080/message (or from plan.overagePricing.sms)
- Email: $0.0013/message (or from plan.overagePricing.email)

### 5g. Create Overage Billing Service

- **File**: `botbat-apis/src/modules/billing/services/overage-billing.service.ts` (new)
- Service to handle pay-as-you-go overage billing:
- `recordOverageUsage(organizationId, type, quantity)`: Record overage usage (WhatsApp/SMS/Email)
- `calculateOverageCost(organizationId, periodStart, periodEnd)`: Calculate total overage cost for period
- `createOverageInvoice(organizationId, periodStart, periodEnd)`: Create Stripe invoice for overages
- `processOveragePayment(organizationId, invoiceId)`: Process payment for overage invoice
- `getOverageUsage(organizationId, periodStart, periodEnd)`: Get overage usage breakdown
- `getPendingOverageAmount(organizationId)`: Get current period's pending overage amount
- Integration with UsageRecord model to track overage usage with `isOverage: true`

### 5h. Create Overage Billing Controller

- **File**: `botbat-apis/src/modules/billing/controllers/overage-billing.controller.ts` (new)
- Endpoints:
- `GET /billing/overage/usage`: Get current period overage usage
- `GET /billing/overage/pending`: Get pending overage amount
- `POST /billing/overage/pay`: Create and pay invoice for pending overages
- `GET /billing/overage/history`: Get overage billing history
- `GET /billing/overage/breakdown`: Get detailed breakdown by type (WhatsApp/SMS/Email)

### 5i. Update Usage Recording to Track Overage Types

- **File**: `botbat-apis/src/modules/billing/services/quota.service.ts`
- Enhance `recordUsage()` method:
- Add `channelType` parameter (whatsapp, sms, email, etc.)
- Store channel type in UsageRecord metadata or description
- Separate tracking for each message type when recording overage
- **File**: `botbat-apis/prisma/schema.prisma`
- Update `UsageRecord` model to include:
  ```prisma
      channelType    String?  // 'whatsapp', 'sms', 'email', etc.
      metadata       Json?    // Additional metadata (message type, etc.)
  ```




### 5j. Create Overage Invoice Generation

- **File**: `botbat-apis/src/modules/billing/services/overage-billing.service.ts`
- Method `generateOverageInvoice()`:
- Query UsageRecord for current billing period with `isOverage: true`
- Group by channelType (whatsapp, sms, email)
- Calculate cost per type (quantity × unit price)
- Create Stripe invoice with line items for each type
- Attach to organization's Stripe customer
- Store invoice reference in database
- Support automatic billing (monthly) or on-demand payment

### 5k. Update Subscription Webhook Handler

- **File**: `botbat-apis/src/modules/billing/services/webhook-handler.service.ts`
- Handle overage invoice events:
- `invoice.payment_succeeded`: Mark overage invoice as paid
- `invoice.payment_failed`: Handle failed overage payment
- `invoice.created`: Track overage invoice creation

## Frontend Changes

### 6. Create Enterprise Processing Page

- **File**: `botbat-console/src/pages/onboarding/enterprise-processing.tsx` (new)
- Create new page component showing:
- Success message: "Your request is under processing"
- Message: "We will contact you soon to discuss your Enterprise plan pricing"
- Organization details
- Button to go to dashboard (if organization is accessible)
- Professional styling matching onboarding flow

### 7. Update Onboarding Flow

- **File**: `botbat-console/src/pages/onboarding/index.tsx`
- In `handleSubmit()` around line 240:
- Check if plan is Enterprise (check `selectedPlan?.type === 'ENTERPRISE'`)
- If Enterprise: Navigate to `/onboarding/enterprise-processing?organization_id=${orgId}` instead of checkout
- Skip checkout URL logic for Enterprise plans

### 8. Update Plan Selector Component

- **File**: `botbat-console/src/components/shared/PlanSelector.tsx`
- In pay-as-you-go section (around line 400):
- Add user pricing display: `plan.overagePricing?.user` or `plan.features.additionalUserPrice`
- Show: "Additional users: $25/user/month" (or plan-specific price)
- Format with proper currency localization

### 9. Update Confirmation Step

- **File**: `botbat-console/src/pages/onboarding/steps/ConfirmationStep.tsx`
- Add user pricing to overage pricing display section
- Show different message for Enterprise plans: "Custom pricing - we'll contact you"

### 10. Add Translations

- **File**: `botbat-console/public/locales/en/translation.json`
- Add keys:
- `"enterprise-processing-title": "Request Under Processing"`
- `"enterprise-processing-message": "We will contact you soon to discuss your Enterprise plan pricing and customize your subscription."`
- `"additional-users": "Additional Users"`
- `"per-user-per-month": "per user/month"`
- `"custom-pricing": "Custom Pricing"`
- `"user-license-subscription": "User License Subscription"`
- `"user-licenses": "User Licenses"`
- `"purchase-user-licenses": "Purchase User Licenses"`
- `"manage-user-licenses": "Manage User Licenses"`
- `"current-users": "Current Users"`
- `"plan-limit": "Plan Limit"`
- `"additional-licenses-needed": "Additional Licenses Needed"`
- `"user-license-cost": "User License Cost"`
- `"total-cost": "Total Cost"`
- `"exceeds-plan-limit": "Adding these users will exceed your plan limit"`
- `"purchase-licenses-and-add": "Purchase Licenses & Add Users"`
- `"add-more-licenses": "Add More Licenses"`
- `"reduce-licenses": "Reduce Licenses"`
- `"cancel-license-subscription": "Cancel License Subscription"`
- `"user-license-quantity": "User License Quantity"`
- `"active-user-licenses": "Active User Licenses"`
- `"overage-consumption": "Overage Consumption"`
- `"pending-overage": "Pending Overage"`
- `"pay-overage": "Pay Overage"`
- `"overage-usage": "Overage Usage"`
- `"whatsapp-messages": "WhatsApp Messages"`
- `"sms-messages": "SMS Messages"`
- `"email-messages": "Email Messages"`
- `"overage-cost": "Overage Cost"`
- `"current-period": "Current Period"`
- `"overage-breakdown": "Overage Breakdown"`
- `"overage-history": "Overage History"`
- `"pay-now": "Pay Now"`
- `"view-details": "View Details"`
- **File**: `botbat-console/public/locales/ar/translation.json`
- Add Arabic translations for above keys

### 11. Update Plan Interface

- **File**: `botbat-console/src/services/billing.service.ts`
- Update `Plan` interface `overagePricing` to include:
  ```typescript
        overagePricing?: {
          whatsapp?: number;
          sms?: number;
          email?: number;
          user?: number; // Add this
          [key: string]: number | undefined;
        };
  ```




- Add `UserLicenseSubscription` interface:
  ```typescript
      interface UserLicenseSubscription {
        id: string;
        organizationId: string;
        quantity: number;
        status: SubscriptionStatus;
        pricePerUser: number;
        totalAmount: number;
        currentPeriodStart: string;
        currentPeriodEnd: string;
        stripeSubId?: string;
        createdAt: string;
        updatedAt: string;
      }
  ```




- Add service methods:
- `createUserLicenseSubscription(quantity: number): Promise<UserLicenseSubscription>`
- `getUserLicenseSubscriptions(): Promise<UserLicenseSubscription[]>`
- `updateUserLicenseQuantity(subscriptionId: string, quantity: number): Promise<UserLicenseSubscription>`
- `cancelUserLicenseSubscription(subscriptionId: string): Promise<void>`
- `getUserLicenseCheckoutUrl(quantity: number): Promise<string>`

### 11b. Create User Addition Confirmation Dialog

- **File**: `botbat-console/src/components/shared/UserLicenseConfirmationDialog.tsx` (new)
- Component props:
- `open: boolean`
- `onClose: () => void`
- `onConfirm: () => void`
- `currentUserCount: number`
- `planLimit: number`
- `additionalUsers: number`
- `pricePerUser: number`
- `totalCost: number`
- `currency: string`
- Display:
- Warning message about exceeding plan limit
- Current usage vs limit
- Number of additional users needed
- Cost breakdown (per user + total)
- Confirmation buttons: "Cancel", "Purchase Licenses & Add Users"
- Link to billing page for later purchase

### 11c. Update User Addition Flow

- **File**: `botbat-console/src/pages/users/create/add-user.tsx` or user list component
- Before calling `addUsersToOrganization()`:
- Check if adding users would exceed plan limit
- If yes: Show `UserLicenseConfirmationDialog`
- On confirm: 
    - Call API to get checkout URL for user licenses
    - Redirect to Stripe Checkout
    - After payment success, add users
- Handle error response with `requiresLicensePurchase: true` flag

### 11d. Create User License Management UI

- **File**: `botbat-console/src/components/billing/UserLicenseManager.tsx` (new)
- Component to display and manage user license subscriptions:
- List active user license subscriptions
- Show quantity, cost, billing period
- "Add More Licenses" button
- "Reduce Licenses" button (with confirmation)
- "Cancel Subscription" button
- Usage indicator (current users vs included + licensed)

### 11e. Add User License Tab to Billing Page

- **File**: `botbat-console/src/pages/account/billing.tsx`
- Add new tab: `'user-licenses'` to `activeTab` state
- Add tab button in overview section
- In user-licenses tab:
- Show `UserLicenseManager` component
- Display current user count vs limits
- Show active user license subscriptions
- "Purchase Additional Licenses" button
- Integration with checkout flow

### 11f. Create User License Checkout Flow

- **File**: `botbat-console/src/pages/billing/user-license-checkout.tsx` (new)
- Page for purchasing user licenses:
- Quantity selector (1-100 users)
- Price calculator (quantity × price per user)
- Currency display
- Payment method selection
- "Purchase" button → redirect to Stripe Checkout
- Success/error handling
- Redirect back to billing page after success

### 11g. Update User List/Management Pages

- **File**: `botbat-console/src/pages/users/list/list.tsx`
- When "Add User" button clicked:
- Check current user count
- If at/over limit: Show confirmation dialog
- Integrate with user license purchase flow
- Display user license status:
- Show included users vs total users
- Show active user license subscriptions count
- Link to billing page for license management

### 11h. Create Overage Consumption Widget for Navbar

- **File**: `botbat-console/src/components/quota/OverageConsumptionWidget.tsx` (new)
- Component to display overall consumption in navbar:
- Show current period overage usage by type (WhatsApp, SMS, Email)
- Display pending overage cost
- Show usage counts and costs
- "Pay Now" button if pending amount > 0
- Link to detailed consumption page
- Compact view for navbar (expandable on click)
- Permission-based: Only show for admin/owner roles
- Props:
- `compact: boolean` - Compact navbar view vs expanded view
- `organizationId: string`
- `userRole: string` - Check permissions

### 11i. Update Navbar to Show Overage Consumption

- **File**: `botbat-console/src/components/navbar.tsx`
- Add `OverageConsumptionWidget` component next to `QuotaHeaderWidget`
- Show only for users with billing permissions (admin/owner)
- Position: Between AccountSwitcher and user menu
- Responsive: Hide on mobile, show on desktop

### 11j. Create Overage Consumption Service

- **File**: `botbat-console/src/services/overage-billing.service.ts` (new)
- Service methods:
- `getOverageUsage(): Promise<OverageUsage>`
- `getPendingOverageAmount(): Promise<number>`
- `getOverageBreakdown(): Promise<OverageBreakdown[]>`
- `payPendingOverage(): Promise<{checkoutUrl: string}>`
- `getOverageHistory(): Promise<OverageInvoice[]>`
- Types:
  ```typescript
      interface OverageUsage {
        whatsapp: { count: number; cost: number };
        sms: { count: number; cost: number };
        email: { count: number; cost: number };
        total: { count: number; cost: number };
        periodStart: string;
        periodEnd: string;
      }
      
      interface OverageBreakdown {
        type: 'whatsapp' | 'sms' | 'email';
        count: number;
        unitPrice: number;
        totalCost: number;
      }
  ```




### 11k. Create Overage Consumption Page

- **File**: `botbat-console/src/pages/billing/overage-consumption.tsx` (new)
- Full page view of overage consumption:
- Current period usage breakdown
- Charts/graphs for usage trends
- Pending overage amount with payment button
- Historical overage invoices
- Usage by message type (WhatsApp/SMS/Email)
- Export functionality
- Filters by date range

### 11l. Add Overage Tab to Billing Page

- **File**: `botbat-console/src/pages/account/billing.tsx`
- Add new tab: `'overage'` to `activeTab` state
- Add tab button in overview section
- In overage tab:
- Show `OverageConsumptionWidget` (expanded view)
- Display current period usage
- Show pending amount with payment button
- Link to detailed consumption page
- Historical invoices list

## Route Configuration

### 12. Add Enterprise Processing Route

- **File**: Check router configuration (likely `botbat-console/src/App.tsx` or router file)
- Add route: `/onboarding/enterprise-processing` pointing to new component

### 12b. Add User License Routes

- **File**: Router configuration
- Add routes:
- `/billing/user-licenses` - User license management (tab in billing page)
- `/billing/user-licenses/checkout` - User license purchase page
- `/billing/user-licenses/success` - Success page after purchase

### 12c. Add Overage Consumption Routes

- **File**: Router configuration
- Add routes:
- `/billing/overage` - Overage consumption page (tab in billing page)
- `/billing/overage/consumption` - Detailed consumption view
- `/billing/overage/pay` - Overage payment page

## Testing Considerations

- Test Enterprise plan selection in onboarding
- Verify subscription created with PENDING_APPROVAL status
- Verify no checkout redirect for Enterprise
- Verify processing page displays correctly
- Verify user pricing shows in plan cards
- Verify user pricing in overage section
- Test user addition when at plan limit
- Verify confirmation dialog appears
- Test user license subscription creation
- Verify Stripe checkout flow for user licenses
- Test user license quantity updates (proration)
- Test user license cancellation
- Verify user license subscriptions appear in billing page
- Test multiple user license subscriptions per organization
- Verify user count calculations (included + licensed)
- Test Stripe product creation for overage types (WhatsApp, SMS, Email)
- Verify overage usage tracking by message type
- Test overage cost calculation
- Verify overage invoice generation
- Test overage payment flow
- Verify consumption widget in navbar (permissions, display)
- Test overage consumption page
- Verify overage breakdown by type
- Test historical overage data

## Implementation Order

### Phase 1: Enterprise Plan Processing

1. Database migration (add PENDING_APPROVAL status)
2. Backend subscription service updates
3. Backend onboarding service updates
4. Plan seed script updates (user pricing)
5. Frontend Enterprise processing page
6. Frontend onboarding flow updates
7. Frontend plan display updates
8. Translations

### Phase 2: User License Subscriptions

9. Database migration (add SubscriptionType enum and fields)
10. Backend user license service creation
11. Backend user license controller creation
12. Stripe product/price setup for user licenses
13. Update user service to check limits
14. Frontend user license confirmation dialog
15. Frontend user license management component
16. Frontend billing page integration
17. Frontend user addition flow updates
18. Frontend checkout flow for user licenses
19. User license translations
20. Route configuration
21. Route configuration

### Phase 3: Overage Billing & Consumption Display

21. Database migration (add channelType and metadata to UsageRecord)
22. Create Stripe products for overage types (WhatsApp, SMS, Email) per plan
23. Backend overage billing service creation
24. Backend overage billing controller creation
25. Update usage recording to track channel types
26. Overage invoice generation logic
27. Update webhook handler for overage invoices
28. Frontend overage consumption service
29. Frontend overage consumption widget component
30. Update navbar to show consumption widget
31. Frontend overage consumption page
32. Add overage tab to billing page