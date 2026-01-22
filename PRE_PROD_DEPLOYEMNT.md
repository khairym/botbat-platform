Pre-Production Checklist

1. Stripe Customer Portal Configuration (CRITICAL)
   Before deploying, you MUST configure the Stripe Customer Portal in your Stripe Dashboard:
   Go to Stripe Dashboard → Settings → Billing → Customer portal
   Configure the following settings:
   Enable the Customer Portal
   Payment methods: Allow customers to update payment methods
   Invoices: Enable viewing/downloading invoices (if desired)
   Subscriptions: Configure whether customers can:
   Cancel subscriptions
   Switch plans
   Update quantities
   Branding: Add your logo and brand colors
   Return URL: The portal uses returnUrl passed from the API, but set a default fallback
   Test in Stripe Test Mode first before enabling in Live mode
2. Environment Variables
   Ensure FRONTEND_URL is set correctly in production:

# botbat-apis .envFRONTEND_URL=https://console.botbat.com # or your production URL

3. Stripe Plans Sync
   Verify your Stripe products/prices are properly configured:
   [ ] All plan tiers (FREE, BASIC, GROWTH, PROFESSIONAL, ENTERPRISE) exist in Stripe
   [ ] Price IDs match between your database and Stripe
   [ ] Overage products are created for metered billing (WhatsApp, SMS, Email)
   [ ] Test that fetchCurrentSubscription() returns valid stripeCustomerId
4. Testing Checklist
   Before production:
   [ ] Test PlanOverageBadge displays correctly with/without overage
   [ ] Test clicking PlanOverageBadge navigates to billing page
   [ ] Test "Manage Payment Methods" button redirects to Stripe portal
   [ ] Test Stripe portal return URL brings user back to billing page
   [ ] Test for users without subscriptions (handle gracefully)
   [ ] Test for admin/owner role visibility restrictions
5. Translation Keys
   Add any missing translation keys:
   view-billing-details
   pending-overage
   failed-to-open-payment-portal
6. Rollback Plan
   If issues arise:
   The old QuotaHeaderWidget and OverageConsumptionWidget components still exist
   PaymentMethodsManager component is still in the codebase
   Quick revert is possible by reverting the navbar and billing page commits
   Recommended Deployment Order
   Deploy botbat-apis first - The customer portal endpoint needs to be available
   Configure Stripe Customer Portal in Stripe Dashboard
   Deploy botbat-console - Frontend changes depend on the API

Recommended Deployment Order
Deploy botbat-apis first - The customer portal endpoint needs to be available
Configure Stripe Customer Portal in Stripe Dashboard
Deploy botbat-console - Frontend changes depend on the API
