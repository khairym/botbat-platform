---
name: Stripe Checkout Session Onboarding Flow
overview: Refactor onboarding to use Stripe Checkout Sessions with subscription mode, multi-currency support based on country selection, and currency storage in organization records. Organizations are created with ACTIVE status but subscriptions are created with INCOMPLETE status. Users are redirected to Stripe for payment in their local currency. If users try to access the console without completing payment, they are automatically redirected to the payment page. Subscriptions are activated via webhook confirmation.
todos:
  - id: "1"
    content: Update account-onboarding.service.ts to create organization with ACTIVE status, subscription with INCOMPLETE status, determine currency from country, and generate Checkout Session with subscription mode
    status: completed
  - id: "2"
    content: Add currency mapping utility and getOrCreatePriceForCurrency method to StripeService
    status: completed
  - id: "3"
    content: Add createCheckoutSessionForOnboarding method to StripeService with subscription mode and currency support
    status: completed
    dependencies:
      - "2"
  - id: "4"
    content: Add checkout.session.completed webhook handler to WebhookHandlerService to update subscription from INCOMPLETE to ACTIVE
    status: completed
    dependencies:
      - "1"
  - id: "12"
    content: Create PaymentCompletionGuard to check subscription status and redirect to payment if incomplete
    status: completed
    dependencies:
      - "1"
  - id: "13"
    content: Add getCheckoutUrl endpoint to organization controller for regenerating checkout sessions
    status: completed
    dependencies:
      - "1"
  - id: "14"
    content: Add PaymentCompletionGuard React component and axios interceptor for frontend payment redirects
    status: completed
    dependencies:
      - "12"
  - id: "5"
    content: Add currency field to Organization model in Prisma schema and create migration
    status: completed
  - id: "6"
    content: Update Organization DTO to remove paymentMethodId and ensure country is used for currency
    status: completed
  - id: "7"
    content: Simplify BillingInfoStep to collect billing details only (remove Stripe card element)
    status: completed
  - id: "8"
    content: Update onboarding index.tsx to handle checkout URL redirect with currency info
    status: completed
    dependencies:
      - "1"
  - id: "9"
    content: Create payment-status.tsx page for handling Stripe return
    status: completed
    dependencies:
      - "8"
  - id: "10"
    content: Add payment status check endpoint to organization controller
    status: completed
    dependencies:
      - "1"
  - id: "11"
    content: Update PlanSelectionStep to display prices in selected currency
    status: completed
    dependencies:
      - "2"
---

# Stripe Checkout Session Onboarding Flow with Multi-Currency Support

## Overview

Refactor the onboarding flow to offload payment handling to Stripe Checkout Sessions with subscription mode. Organizations are created immediately with PENDING status, currency is determined from country selection, users are redirected to Stripe for payment in their local currency, and organizations are activated via webhook confirmation.

## Architecture Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant Stripe
    participant Webhook

    User->>Frontend: Select Plan & Country
    Frontend->>API: POST /organizations (with plan, country)
    API->>API: Map country to currency
    API->>API: Get/Create Stripe price for plan+currency
    API->>API: Create Organization (ACTIVE status, currency)
    API->>API: Create Stripe Customer (orgId in metadata)
    API->>API: Create Subscription (INCOMPLETE status)
    API->>Stripe: Create Checkout Session (subscription mode, currency price)
    Stripe-->>API: Checkout Session URL
    API-->>Frontend: Return checkoutUrl, currency, subscriptionId
    Frontend->>Stripe: Redirect to checkoutUrl
    User->>Stripe: Complete Payment (in selected currency)
    Stripe->>Webhook: checkout.session.completed
    Webhook->>API: Update Subscription (INCOMPLETE -> ACTIVE, set stripeSubId)
    Webhook->>API: Save currency in organization
    Stripe-->>User: Redirect to success URL
    User->>Frontend: Return to app
    Frontend->>API: Check subscription status
    API-->>Frontend: Subscription ACTIVE
    Frontend->>Frontend: Allow access to console
```



## Implementation Plan

### 1. Backend Changes

#### 1.0 Add Currency Mapping and Price Management

**File**: `botbat-apis/src/modules/billing/services/stripe.service.ts`Add currency mapping utility:

```typescript
getCurrencyForCountry(countryCode: string): string
// Maps: AE -> AED, SA -> SAR, US -> USD, GB -> GBP, etc.
```

Add method to get or create Stripe price for plan in currency:

```typescript
async getOrCreatePriceForCurrency(
  planId: string,
  currency: string,
  amount: number,
  billingCycle: string
): Promise<string> // Returns Stripe price ID
```

**Implementation**:

- Check if price exists for plan + currency combination
- If not, create new Stripe price with correct currency
- Store price ID mapping (in plan metadata or separate table)
- Support currency conversion if needed (or use fixed prices per currency)

#### 1.1 Update Organization Creation Flow

**File**: `botbat-apis/src/modules/organization/services/account-onboarding.service.ts`

- Remove payment method attachment logic (lines 168-290)
- Remove subscription creation in transaction (lines 518-600)
- Create organization with `ACTIVE` status (organization is created, but subscription is pending)
- Create Stripe customer with `organizationId` in metadata (not as customer ID)
- Determine currency from country selection
- Get or create Stripe price for the plan in the selected currency
- Create Checkout Session with subscription mode and correct currency
- Store currency in organization record
- Create subscription record with `PENDING` or `INCOMPLETE` status (not ACTIVE)
- Store `checkoutSessionId` in subscription or organization metadata
- Return checkout URL to frontend

**Key Changes**:

- Organization status remains `ACTIVE` (user can access console)
- Create subscription with `status: SubscriptionStatus.INCOMPLETE` or `PENDING` for paid plans
- Store `currency` field in organization (from country mapping)
- Store `checkoutSessionId` in subscription metadata or organization table
- Map country code to currency (e.g., AE -> AED, SA -> SAR, US -> USD)
- Get Stripe price ID for plan in the selected currency (create if doesn't exist)
- Return `{ organizationId, checkoutUrl, status: 'PENDING', currency, subscriptionId }` from onboarding

#### 1.2 Add Checkout Session Creation

**File**: `botbat-apis/src/modules/billing/services/stripe.service.ts`Add method to create Checkout Session for onboarding with subscription mode:

```typescript
async createCheckoutSessionForOnboarding(
  customerId: string,
  priceId: string,
  organizationId: string,
  currency: string,
  successUrl: string,
  cancelUrl: string,
  metadata?: Record<string, string>
): Promise<{ url: string; sessionId: string }>
```

**Implementation**:

- Use `stripe.checkout.sessions.create()` with `mode: 'subscription'`
- Set `line_items` with the price ID (subscription-based)
- Include `organizationId`, `currency`, and plan info in metadata
- Set success/cancel URLs with organization ID in query params
- Return session URL and ID

**Key Points**:

- Checkout Session is for subscriptions (recurring billing)
- Price ID must be a subscription price (not one-time)
- Currency is determined from country selection

#### 1.3 Update Webhook Handler

**File**: `botbat-apis/src/modules/billing/services/webhook-handler.service.ts`Add handler for `checkout.session.completed`:

- Extract `organizationId` and `currency` from session metadata
- Retrieve checkout session to get subscription details
- Find existing subscription record with `INCOMPLETE` or `PENDING` status
- Update subscription status from `INCOMPLETE`/`PENDING` to `ACTIVE`
- Update subscription with Stripe subscription ID (`stripeSubId`)
- Update subscription period dates from Stripe subscription
- Ensure currency is saved in organization record
- Handle any post-activation setup

**Key Changes**:

- Add case for `checkout.session.completed` in `handleWebhook()`
- Create `handleCheckoutSessionCompleted()` method
- Extract subscription ID from checkout session (`session.subscription`)
- Update existing subscription record (don't create new one)
- Update subscription status to `ACTIVE`
- Store Stripe subscription ID in `stripeSubId` field
- Store currency in subscription metadata for consistency

#### 1.4 Update Organization DTO

**File**: `botbat-apis/src/modules/organization/dtos/organization.dto.ts`

- Remove `paymentMethodId` field (no longer needed)
- Keep `billingDetails` for customer information
- Keep `country` field (required for currency determination)
- Add optional `checkoutSessionId` for tracking
- Currency will be determined from country and stored automatically

### 2. Frontend Changes

#### 2.1 Simplify Billing Info Step

**File**: `botbat-console/src/pages/onboarding/steps/BillingInfoStep.tsx`

- Remove Stripe card element (no longer needed)
- Remove Setup Intent creation (handled by Stripe Checkout)
- Simplify to collect billing details only:
- Cardholder name (for Stripe customer)
- Billing address (optional, but recommended)
- Country is already collected in CompanyInfoStep
- Remove payment method validation
- Show plan price in selected currency (if available)

#### 2.2 Update Onboarding Flow

**File**: `botbat-console/src/pages/onboarding/index.tsx`

- Remove `paymentMethodId` from form data
- After organization creation, check for `checkoutUrl`
- Redirect user to Stripe Checkout URL
- Handle return from Stripe (success/cancel)

**Key Changes**:

- Update `handleSubmit()` to handle checkout URL response
- Add redirect logic: `window.location.href = checkoutUrl`
- Update success/cancel URL handling

#### 2.3 Add Payment Status Page

**File**: `botbat-console/src/pages/onboarding/payment-status.tsx` (new)Create page to handle return from Stripe:

- Check payment status via API
- Show success/error messages
- Redirect to dashboard if payment successful
- Allow retry if payment failed

#### 2.4 Add Payment Completion Route Guard

**File**: `botbat-console/src/router/guards/PaymentCompletionGuard.tsx` (new)Create React component guard that checks subscription status:

```typescript
export const PaymentCompletionGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Check subscription status via API
  // If status is INCOMPLETE or PENDING, redirect to payment page
  // Otherwise, render children
}
```

**Implementation**:

- Use `useEffect` to check subscription status on mount
- If subscription is `INCOMPLETE` or `PENDING`, fetch checkout URL
- Redirect to Stripe checkout or show payment completion page
- Allow access if subscription is `ACTIVE`

#### 2.5 Add Axios Interceptor for Payment Required

**File**: `botbat-console/src/core/axios.ts`Add response interceptor to handle `PAYMENT_REQUIRED` errors:

- Intercept 402 (Payment Required) responses
- Extract `checkoutUrl` from error response
- Redirect user to checkout URL
- Show loading state during redirect

#### 2.6 Update Private Route to Include Payment Guard

**File**: `botbat-console/src/router/private.route.tsx`

- Wrap protected routes with `PaymentCompletionGuard`
- Allow access to payment status and onboarding pages without guard
- Redirect to payment if subscription is incomplete

### 3. Database Schema Updates

#### 3.1 Organization Table

- Ensure `status` field supports `PENDING` status
- Add `currency` field (String, e.g., 'USD', 'AED', 'SAR') - required for paid plans
- Add `checkoutSessionId` field (optional, for tracking)
- Keep `stripeCustomerId` field
- Keep `country` and `countryCode` fields (used for currency mapping)

#### 3.2 Plan Table

- Support multiple Stripe prices per plan (one per currency)
- Store price mappings: `stripePriceIds` (JSON object: `{ "USD": "price_xxx", "AED": "price_yyy" }`)
- Or create separate price records per currency and link them

#### 3.3 Subscription Table

- Subscription will be created during onboarding with `INCOMPLETE` or `PENDING` status
- After webhook confirmation, status will be updated to `ACTIVE`
- Add `checkoutSessionId` field (optional, for tracking and regeneration)
- Link to organization via `organizationId`
- Currency will be inherited from organization
- `stripeSubId` will be null initially, set after payment completion

### 4. API Endpoints

#### 4.1 Update Organization Creation Endpoint

**File**: `botbat-apis/src/modules/organization/controllers/organization.controller.ts`

- Return `checkoutUrl` in response for paid plans
- Return `organizationId`, `status: 'PENDING'`, and `currency`

#### 4.2 Add Payment Status Check Endpoint

**File**: `botbat-apis/src/modules/organization/controllers/organization.controller.ts`Add endpoint to check payment status:

```typescript
@Get(':id/payment-status')
async getPaymentStatus(@Param('id') id: string)
```

Returns organization status, subscription status, and payment information.

#### 4.3 Add Get/Regenerate Checkout URL Endpoint

**File**: `botbat-apis/src/modules/organization/controllers/organization.controller.ts`Add endpoint to get or regenerate checkout URL for pending subscriptions:

```typescript
@Get(':id/checkout-url')
async getCheckoutUrl(@Param('id') id: string)
```



- Check if organization has pending/incomplete subscription
- If checkout session exists and is still valid, return existing URL
- If session expired or doesn't exist, create new checkout session
- Return checkout URL for redirect

#### 4.4 Add Payment Completion Guard

**File**: `botbat-apis/src/modules/billing/guards/payment-completion.guard.ts` (new)Create guard that checks if subscription is pending and redirects to payment:

```typescript
@Injectable()
export class PaymentCompletionGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Get organization and subscription
    // If subscription status is INCOMPLETE or PENDING (for paid plans)
    // Throw HttpException with PAYMENT_REQUIRED status and checkoutUrl
    // Frontend will catch this and redirect
  }
}
```

**Implementation**:

- Check subscription status for the organization
- If status is `INCOMPLETE`, `PENDING`, or `INCOMPLETE_EXPIRED` (for paid plans)
- Get or generate checkout URL
- Throw `HttpException` with status `PAYMENT_REQUIRED` and include `checkoutUrl` in response
- Frontend interceptor will catch this and redirect user

### 5. Error Handling

- Handle cases where user cancels checkout (subscription remains INCOMPLETE)
- Handle webhook delivery failures (add retry mechanism)
- Store checkout session state for recovery
- Handle expired checkout sessions (regenerate on access attempt)
- Gracefully handle users accessing console with incomplete subscriptions (redirect to payment)

### 6. Payment Completion Flow

#### 6.1 User Access Attempt with Incomplete Subscription

When user tries to access console:

1. Frontend `PaymentCompletionGuard` checks subscription status
2. If `INCOMPLETE` or `PENDING`, fetch checkout URL from API
3. Redirect user to Stripe checkout
4. After payment, webhook updates subscription to `ACTIVE`
5. User returns to console and can access normally

#### 6.2 Backend Guard Protection

Backend `PaymentCompletionGuard`:

- Applied to protected routes (optional, for API-level protection)
- Checks subscription status before allowing access
- Returns `402 Payment Required` with `checkoutUrl` if incomplete
- Frontend interceptor catches this and redirects

#### 6.3 Checkout URL Regeneration

- If checkout session expired, regenerate new session
- Store new `checkoutSessionId` in subscription record
- Return new checkout URL to user

### 7. Testing Considerations

- Test checkout session creation
- Test webhook handling for `checkout.session.completed`
- Test organization activation flow
- Test cancel/error scenarios
- Test webhook retry logic
- Test currency mapping for different countries
- Test price creation for multiple currencies
- Test payment completion guard redirects
- Test checkout URL regeneration
- Test webhook handling for subscription activation
- Test user access attempts with incomplete subscriptions
- Test frontend payment guard component

## Files to Modify

### Backend

1. `botbat-apis/src/modules/organization/services/account-onboarding.service.ts` - Main onboarding logic with currency support, create INCOMPLETE subscription
2. `botbat-apis/src/modules/billing/services/stripe.service.ts` - Add checkout session creation, currency mapping, price management
3. `botbat-apis/src/modules/billing/services/webhook-handler.service.ts` - Add checkout webhook handler to update subscription status
4. `botbat-apis/src/modules/billing/services/plan.service.ts` - Add multi-currency price support
5. `botbat-apis/src/modules/billing/guards/payment-completion.guard.ts` - New guard to check subscription status
6. `botbat-apis/src/modules/organization/dtos/organization.dto.ts` - Update DTO
7. `botbat-apis/src/modules/organization/controllers/organization.controller.ts` - Update response format, add getCheckoutUrl endpoint
8. `botbat-apis/prisma/schema.prisma` - Add currency field to Organization model, add checkoutSessionId to Subscription
9. Create migration to add currency field to Organization table and checkoutSessionId to Subscription table

### Frontend

1. `botbat-console/src/pages/onboarding/steps/BillingInfoStep.tsx` - Simplify to billing info only
2. `botbat-console/src/pages/onboarding/index.tsx` - Handle checkout URL redirect
3. `botbat-console/src/types/OrganizationDTO.ts` - Update types
4. `botbat-console/src/pages/onboarding/payment-status.tsx` - New payment status page
5. `botbat-console/src/pages/onboarding/steps/PlanSelectionStep.tsx` - Display prices in selected currency
6. `botbat-console/src/router/guards/PaymentCompletionGuard.tsx` - New guard component to check subscription status
7. `botbat-console/src/core/axios.ts` - Add interceptor for PAYMENT_REQUIRED responses
8. `botbat-console/src/router/private.route.tsx` - Integrate PaymentCompletionGuard

## Migration Notes

- Existing organizations with active subscriptions remain unchanged
- New onboarding flow only applies to new organizations
- Consider cleanup of old payment method handling code after migration
- Existing organizations without currency will default to 'USD' (can be updated later)
- Currency mapping should support at least: USD, AED, SAR, QAR, KWD, BHD, OMR, EGP, GBP, EUR

## Currency Support Details

### Country to Currency Mapping

Create a utility function to map country codes to currencies:

- AE (UAE) -> AED
- SA (Saudi Arabia) -> SAR
- QA (Qatar) -> QAR
- KW (Kuwait) -> KWD
- BH (Bahrain) -> BHD
- OM (Oman) -> OMR
- EG (Egypt) -> EGP
- US (United States) -> USD
- GB (United Kingdom) -> GBP
- Default -> USD

### Price Management

- Each plan needs Stripe prices for each supported currency
- Prices can be stored in plan metadata as JSON: `{ "USD": "price_xxx", "AED": "price_yyy" }`
- Or create a separate Price table linking plans to currencies
- When creating Checkout Session, use the price ID for the selected currency
- Or create a separate Price table linking plans to currencies