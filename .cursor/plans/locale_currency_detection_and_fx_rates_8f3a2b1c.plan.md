# Locale and Currency Detection with FX Rate Support

## Overview

Implement locale and currency detection from browser, cache preferences (defaulting to USD), backend FX rate calculation service, and proper Stripe price display with currency conversion.

## Requirements

1. **Browser Detection**: Detect locale and country from browser (navigator.language, timezone, IP geolocation)
2. **Caching**: Cache detected currency and locale in localStorage (default to USD)
3. **Backend FX Service**: Create FX rate calculation service with caching
4. **Plan Pricing**: Convert plan prices using FX rates before displaying
5. **Stripe Integration**: Ensure Stripe Checkout shows prices in correct currency

## Implementation

### Phase 1: Frontend - Locale and Currency Detection

#### 1.1 Create Currency/Locale Context

**File**: `botbat-console/src/contexts/CurrencyContext.tsx`

- Create context for currency and locale management
- Detect from browser:
- `navigator.language` for locale
- `Intl.DateTimeFormat().resolvedOptions().timeZone` for timezone
- Country detection from locale or geolocation API
- Cache in localStorage:
- `userCurrency` (default: 'USD')
- `userLocale` (default: 'en')
- `userCountry` (default: 'US')
- Provide hooks: `useCurrency()`, `useLocale()`

#### 1.2 Create Currency Detection Utility

**File**: `botbat-console/src/utils/currency-detection.ts`

- `detectCurrencyFromLocale(locale: string): string` - Map locale to currency
- `detectCountryFromLocale(locale: string): string` - Extract country code
- `getCachedCurrency(): string` - Get cached currency or default to USD
- `setCachedCurrency(currency: string): void` - Cache currency
- `getCachedLocale(): string` - Get cached locale
- `setCachedLocale(locale: string): void` - Cache locale

#### 1.3 Update App Initialization

**File**: `botbat-console/src/App.tsx` or main entry point

- Initialize CurrencyContext provider
- Detect currency/locale on app load
- Pass detected values to i18n configuration
- Store in context and localStorage

### Phase 2: Backend - FX Rate Service

#### 2.1 Create FX Rate Service

**File**: `botbat-apis/src/modules/billing/services/fx-rate.service.ts`

- Service to fetch and cache FX rates
- Use external API (e.g., exchangerate-api.com, fixer.io, or openexchangerates.org)
- Cache rates in Redis with TTL (e.g., 1 hour)
- Methods:
- `getExchangeRate(fromCurrency: string, toCurrency: string): Promise<number>`
- `convertAmount(amount: number, fromCurrency: string, toCurrency: string): Promise<number>`
- `getSupportedCurrencies(): string[]`
- `refreshRates(): Promise<void>` - Manual refresh

#### 2.2 Create FX Rate Controller

**File**: `botbat-apis/src/modules/billing/controllers/fx-rate.controller.ts`

- Endpoints:
- `GET /billing/fx-rates/:from/:to` - Get exchange rate
- `GET /billing/fx-rates/convert` - Convert amount (query: amount, from, to)
- `GET /billing/fx-rates/supported` - Get supported currencies
- `POST /billing/fx-rates/refresh` - Refresh rates (admin only)

#### 2.3 Add FX Rate Module

**File**: `botbat-apis/src/modules/billing/billing.module.ts`

- Import FXRateService
- Export for use in other modules

### Phase 3: Backend - Plan Pricing with FX

#### 3.1 Update Plan Service

**File**: `botbat-apis/src/modules/billing/services/plan.service.ts`

- Add method: `getPlansWithCurrency(currency: string, locale?: string)`
- Convert plan prices using FX rates
- Return plans with converted prices and original USD prices
- Include exchange rate in response

#### 3.2 Update Plan Controller

**File**: `botbat-apis/src/modules/billing/controllers/billing.controller.ts`

- Update `GET /billing/plans` endpoint:
- Accept optional query params: `currency`, `locale`
- If currency provided, convert prices using FX service
- Return plans with converted prices
- Include metadata: `baseCurrency`, `displayCurrency`, `exchangeRate`

#### 3.3 Update Plan DTO

**File**: `botbat-apis/src/modules/billing/dto/plan.dto.ts`

- Add optional fields to PlanResponseDto:
- `convertedPrice?: number` - Price in requested currency
- `basePrice?: number` - Original USD price
- `currency?: string` - Display currency
- `exchangeRate?: number` - Rate used for conversion

### Phase 4: Frontend - Plan Display with FX

#### 4.1 Update Plan Service

**File**: `botbat-console/src/services/billing.service.ts`

- Update `fetchPlans()` to accept optional `currency` parameter
- Pass currency to API: `GET /billing/plans?currency=${currency}`
- Handle converted prices in response

#### 4.2 Update PlanSelector Component

**File**: `botbat-console/src/components/shared/PlanSelector.tsx`

- Use CurrencyContext to get current currency
- Fetch plans with currency parameter
- Display converted prices
- Show original USD price as tooltip or small text
- Format prices using detected locale

#### 4.3 Update Onboarding Flow

**File**: `botbat-console/src/pages/onboarding/index.tsx`

- Initialize currency from context on mount
- Pass currency to PlanSelector
- Store currency in formData for backend submission

### Phase 5: Stripe Integration with Currency

#### 5.1 Update Stripe Service

**File**: `botbat-apis/src/modules/billing/services/stripe.service.ts`

- Ensure `createCheckoutSessionForOnboarding` uses correct currency
- Verify Stripe price is created for the correct currency
- Add currency validation before creating checkout session

#### 5.2 Update Onboarding Service

**File**: `botbat-apis/src/modules/organization/services/account-onboarding.service.ts`

- Use currency from request (from frontend detection)
- Convert plan price using FX service if currency != USD
- Create Stripe price in correct currency
- Store currency in organization record

### Phase 6: Website to Console Redirect

#### 6.1 Create Redirect Handler (if website exists)

**File**: `botbat-console/src/utils/redirect-handler.ts` or similar

- Parse URL query parameters: `?locale=ar&currency=AED&country=AE`
- Detect from browser if not in URL
- Store in localStorage
- Initialize currency/locale context with these values

#### 6.2 Update Router

**File**: `botbat-console/src/router/routes.ts` or main router

- Check for locale/currency in URL params on initial load
- Initialize context before rendering
- Redirect to clean URL after storing preferences

## Technical Details

### Currency Detection Logic

1. **Priority Order**:

- URL query parameters (`?currency=AED&locale=ar`)
- localStorage cached values
- Browser locale detection
- Default: USD, en

2. **Browser Detection**:
   ```typescript
               const locale = navigator.language || navigator.languages[0] || 'en';
               const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
               // Map timezone to country (e.g., Asia/Dubai -> AE)
               const country = detectCountryFromTimezone(timezone);
               const currency = getCurrencyForCountry(country);
   ```




3. **Caching Strategy**:

- Store in localStorage with keys: `userCurrency`, `userLocale`, `userCountry`
- TTL: No expiration (user preference)
- Update on user selection or URL params

### FX Rate Service Implementation

1. **External API Options**:

- exchangerate-api.com (free tier: 1500 requests/month)
- fixer.io (paid, more reliable)
- openexchangerates.org (free tier available)
- Use environment variable for API key

2. **Caching Strategy**:

- Redis cache with 1-hour TTL
- Key format: `fx_rate:${fromCurrency}:${toCurrency}`
- Fallback to last known rate if API fails
- Background job to refresh rates periodically

3. **Rate Calculation**:
   ```typescript
               // If USD -> AED: rate = 3.67
               // Convert: amountAED = amountUSD * rate
               // If AED -> USD: rate = 1/3.67 = 0.272
               // Convert: amountUSD = amountAED * (1/rate)
   ```




### Stripe Currency Handling

1. **Price Creation**:

- Create Stripe Price with correct currency code
- Store price ID in `Plan.stripePriceIds` JSON field
- Use lowercase currency codes (Stripe requirement)

2. **Checkout Session**:

- Ensure `currency` parameter matches Stripe price currency
- Stripe will display prices in the currency of the price object

3. **Validation**:

- Verify currency is supported by Stripe
- Check if price exists for currency before creating checkout

## Files to Create/Modify

### Frontend (botbat-console)

1. `src/contexts/CurrencyContext.tsx` - NEW
2. `src/utils/currency-detection.ts` - NEW
3. `src/services/billing.service.ts` - MODIFY (add currency param)
4. `src/components/shared/PlanSelector.tsx` - MODIFY (use currency context)
5. `src/pages/onboarding/index.tsx` - MODIFY (initialize currency)
6. `src/pages/onboarding/steps/PlanSelectionStep.tsx` - MODIFY (pass currency)
7. `src/App.tsx` or main entry - MODIFY (add CurrencyProvider)

### Backend (botbat-apis)

1. `src/modules/billing/services/fx-rate.service.ts` - NEW
2. `src/modules/billing/controllers/fx-rate.controller.ts` - NEW
3. `src/modules/billing/services/plan.service.ts` - MODIFY (add FX conversion)
4. `src/modules/billing/controllers/billing.controller.ts` - MODIFY (accept currency param)
5. `src/modules/billing/dto/plan.dto.ts` - MODIFY (add converted price fields)
6. `src/modules/billing/services/stripe.service.ts` - VERIFY (currency handling)
7. `src/modules/organization/services/account-onboarding.service.ts` - VERIFY (currency usage)
8. `src/modules/billing/billing.module.ts` - MODIFY (add FXRateService)

## Environment Variables

### Backend

- `FX_RATE_API_KEY` - API key for FX rate service
- `FX_RATE_API_URL` - Base URL for FX rate API (optional, use default)
- `FX_RATE_CACHE_TTL` - Cache TTL in seconds (default: 3600)

### Frontend

- No new env vars needed (uses browser APIs)

## Testing

1. Test currency detection from browser locale
2. Test caching and retrieval from localStorage
3. Test FX rate fetching and conversion
4. Test plan prices with different currencies
5. Test Stripe Checkout with different currencies
6. Test URL parameter parsing for redirects

## Success Criteria

- Currency and locale detected from browser on first visit
- Preferences cached and persist across sessions