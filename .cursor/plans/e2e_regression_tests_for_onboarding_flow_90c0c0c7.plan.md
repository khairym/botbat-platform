---
name: E2E Regression Tests for Onboarding Flow
overview: Create comprehensive Playwright E2E tests for the complete onboarding and payment flow, covering all corner cases including idempotency, payment scenarios, webhook handling, and edge cases. Includes automated screenshot documentation generation for happy path flows.
todos:
  - id: setup-playwright
    content: Install Playwright and create configuration file with proper settings for E2E tests
    status: pending
  - id: create-helpers
    content: Create test helper utilities (auth, stripe, api, db, test-data)
    status: pending
    dependencies:
      - setup-playwright
  - id: screenshot-helper
    content: Create screenshot documentation helper with naming conventions and markdown generation
    status: pending
    dependencies:
      - setup-playwright
  - id: happy-path-tests
    content: Create happy path tests for free plan and paid plan onboarding flows with screenshots
    status: pending
    dependencies:
      - create-helpers
      - screenshot-helper
  - id: generate-docs
    content: Create documentation generation script to compile screenshots into markdown docs
    status: pending
    dependencies:
      - happy-path-tests
  - id: idempotency-tests
    content: Create tests for duplicate organization handling and retry scenarios
    status: pending
    dependencies:
      - create-helpers
  - id: payment-edge-cases
    content: Create tests for payment cancellation, failure, polling, and missing session ID
    status: pending
    dependencies:
      - create-helpers
  - id: webhook-tests
    content: Create tests for webhook handling (success, delayed, missing metadata, duplicate)
    status: pending
    dependencies:
      - create-helpers
  - id: currency-tests
    content: Create tests for currency mapping and multi-country support
    status: pending
    dependencies:
      - create-helpers
  - id: guard-tests
    content: Create tests for payment completion guard redirects and bypasses
    status: pending
    dependencies:
      - create-helpers
  - id: error-handling-tests
    content: Create tests for network errors, validation, Stripe errors, and concurrent flows
    status: pending
    dependencies:
      - create-helpers
  - id: payment-status-tests
    content: Create tests for payment status page (success, pending, error states)
    status: pending
    dependencies:
      - create-helpers
  - id: test-commands
    content: Add test scripts to package.json and verify all tests run successfully
    status: pending
    dependencies:
      - happy-path-tests
      - idempotency-tests
      - payment-edge-cases
      - webhook-tests
      - currency-tests
      - guard-tests
      - error-handling-tests
      - payment-status-tests
      - generate-docs
---

# E2E Regression Tests for Onboarding Flow

## Overview

Set up Playwright for browser automation and create comprehensive E2E tests covering the complete onboarding and payment flow with all corner cases. **Includes automated screenshot documentation generation** that captures every step of the happy path flows to create visual documentation.---

## Screenshot Documentation Strategy

### Purpose

Generate a complete visual documentation of the onboarding flow by capturing screenshots at every critical step. These screenshots will:

1. Serve as regression baselines for visual testing
2. Create user-facing documentation automatically
3. Document the expected UI state at each step
4. Enable stakeholders to review flows without running the app

### Screenshot Capture Points (Happy Path)

#### Free Plan Onboarding Screenshots

| Step | Screenshot Name | Description ||------|-----------------|-------------|| 1 | `01-login-page.png` | Keycloak login page || 2 | `02-login-filled.png` | Login form with credentials entered || 3 | `03-onboarding-welcome.png` | Initial onboarding welcome screen || 4 | `04-company-info-empty.png` | Company information step - empty form || 5 | `05-company-info-filled.png` | Company information step - form filled || 6 | `06-country-dropdown-open.png` | Country selection dropdown expanded || 7 | `07-country-selected.png` | Country selected (e.g., United States) || 8 | `08-plan-selection.png` | Plan selection step - all plans visible || 9 | `09-free-plan-selected.png` | Free plan highlighted/selected || 10 | `10-confirmation-step.png` | Confirmation step with summary || 11 | `11-confirmation-details.png` | Expanded confirmation details || 12 | `12-processing-state.png` | Processing/loading state after submission || 13 | `13-success-message.png` | Success message displayed || 14 | `14-dashboard-redirect.png` | Dashboard after successful onboarding |

#### Paid Plan Onboarding Screenshots

| Step | Screenshot Name | Description ||------|-----------------|-------------|| 1-7 | (Same as Free Plan) | Login through country selection || 8 | `paid-08-plan-selection.png` | Plan selection with pricing visible || 9 | `paid-09-standard-plan-selected.png` | Standard plan selected with price || 10 | `paid-10-confirmation-with-price.png` | Confirmation showing price & currency || 11 | `paid-11-redirect-to-stripe.png` | Loading state before Stripe redirect || 12 | `paid-12-stripe-checkout-page.png` | Stripe Checkout page (full page) || 13 | `paid-13-stripe-payment-form.png` | Stripe payment form section || 14 | `paid-14-stripe-card-entered.png` | Test card details entered || 15 | `paid-15-stripe-processing.png` | Stripe processing payment || 16 | `paid-16-payment-status-loading.png` | Payment status page - loading || 17 | `paid-17-payment-status-success.png` | Payment status page - success || 18 | `paid-18-dashboard-active.png` | Dashboard with active subscription |

### Screenshot Configuration

```typescript
// playwright.config.ts additions
export default defineConfig({
  // ... existing config
  
  // Screenshot settings for documentation
  use: {
    screenshot: 'only-on-failure', // Default for regular tests
    video: 'retain-on-failure',
  },
  
  // Custom project for documentation screenshots
  projects: [
    {
      name: 'documentation',
      testDir: './tests/documentation',
      use: {
        screenshot: 'on', // Always capture for docs
        video: 'on',
        trace: 'on',
      },
      outputDir: './docs/screenshots',
    },
  ],
});
```

---

## Test Framework Setup

### 1. Install and Configure Playwright

- Add Playwright to `botbat-console/package.json` dependencies
- Create `playwright.config.ts` in `botbat-console/` with:
- Base URL configuration (use `CONSOLE_BASE_URL` env var)
- Test timeout settings (30s default, 60s for payment flows)
- Browser configuration (Chromium, Firefox, WebKit)
- **Screenshot documentation output directory**
- **Full-page screenshot settings**
- Test isolation (separate browser context per test)
- Environment variables for API base URL, Stripe test keys

### 2. Test Utilities and Helpers

Create `botbat-console/tests/helpers/`:

- `auth.helper.ts` - Login/logout helpers, token management
- `stripe.helper.ts` - Stripe test mode helpers, webhook simulation
- `api.helper.ts` - Direct API calls for setup/teardown
- `db.helper.ts` - Database cleanup utilities
- `test-data.helper.ts` - Generate test organizations, users, etc.
- **`screenshot.helper.ts`** - Screenshot documentation utilities

### 3. Screenshot Documentation Helper

**File**: `botbat-console/tests/helpers/screenshot.helper.ts`

```typescript
import { Page, TestInfo } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

interface ScreenshotOptions {
  step: number;
  name: string;
  description: string;
  flow: 'free-plan' | 'paid-plan' | 'payment-cancel' | 'payment-failure';
  fullPage?: boolean;
  element?: string; // CSS selector for element screenshot
  highlight?: string[]; // CSS selectors to highlight before screenshot
  mask?: string[]; // CSS selectors to mask (sensitive data)
  delay?: number; // Wait before screenshot (for animations)
}

interface ScreenshotMetadata {
  flow: string;
  step: number;
  name: string;
  description: string;
  filename: string;
  timestamp: string;
  url: string;
  viewport: { width: number; height: number };
}

export class ScreenshotDocumentation {
  private page: Page;
  private testInfo: TestInfo;
  private outputDir: string;
  private metadata: ScreenshotMetadata[] = [];

  constructor(page: Page, testInfo: TestInfo) {
    this.page = page;
    this.testInfo = testInfo;
    this.outputDir = path.join(process.cwd(), 'docs', 'screenshots');
    this.ensureOutputDir();
  }

  private ensureOutputDir(): void {
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  private formatStepNumber(step: number): string {
    return step.toString().padStart(2, '0');
  }

  async capture(options: ScreenshotOptions): Promise<string> {
    const {
      step,
      name,
      description,
      flow,
      fullPage = true,
      element,
      highlight = [],
      mask = [],
      delay = 500,
    } = options;

    // Wait for any animations to complete
    await this.page.waitForTimeout(delay);

    // Add highlight styles if specified
    if (highlight.length > 0) {
      await this.addHighlights(highlight);
    }

    // Generate filename
    const stepNum = this.formatStepNumber(step);
    const filename = `${flow}-${stepNum}-${name}.png`;
    const filepath = path.join(this.outputDir, flow, filename);

    // Ensure flow directory exists
    const flowDir = path.join(this.outputDir, flow);
    if (!fs.existsSync(flowDir)) {
      fs.mkdirSync(flowDir, { recursive: true });
    }

    // Build mask locators
    const maskLocators = mask.map(selector => this.page.locator(selector));

    // Take screenshot
    if (element) {
      await this.page.locator(element).screenshot({
        path: filepath,
        mask: maskLocators,
      });
    } else {
      await this.page.screenshot({
        path: filepath,
        fullPage,
        mask: maskLocators,
      });
    }

    // Remove highlights after screenshot
    if (highlight.length > 0) {
      await this.removeHighlights();
    }

    // Store metadata
    const viewport = this.page.viewportSize();
    this.metadata.push({
      flow,
      step,
      name,
      description,
      filename,
      timestamp: new Date().toISOString(),
      url: this.page.url(),
      viewport: viewport || { width: 1280, height: 720 },
    });

    // Attach to Playwright report
    await this.testInfo.attach(`${stepNum}-${name}`, {
      path: filepath,
      contentType: 'image/png',
    });

    return filepath;
  }

  private async addHighlights(selectors: string[]): Promise<void> {
    await this.page.evaluate((sels) => {
      sels.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(el => {
          (el as HTMLElement).style.outline = '3px solid #FF6B6B';
          (el as HTMLElement).style.outlineOffset = '2px';
        });
      });
    }, selectors);
  }

  private async removeHighlights(): Promise<void> {
    await this.page.evaluate(() => {
      const highlighted = document.querySelectorAll('[style*="outline"]');
      highlighted.forEach(el => {
        (el as HTMLElement).style.outline = '';
        (el as HTMLElement).style.outlineOffset = '';
      });
    });
  }

  async generateMarkdown(): Promise<string> {
    const flowGroups = this.metadata.reduce((acc, item) => {
      if (!acc[item.flow]) acc[item.flow] = [];
      acc[item.flow].push(item);
      return acc;
    }, {} as Record<string, ScreenshotMetadata[]>);

    let markdown = `# Onboarding Flow Documentation\n\n`;
    markdown += `*Generated on ${new Date().toISOString()}*\n\n`;
    markdown += `---\n\n`;

    for (const [flow, screenshots] of Object.entries(flowGroups)) {
      const flowTitle = flow.split('-').map(w => 
        w.charAt(0).toUpperCase() + w.slice(1)
      ).join(' ');
      
      markdown += `## ${flowTitle} Flow\n\n`;

      for (const shot of screenshots.sort((a, b) => a.step - b.step)) {
        markdown += `### Step ${shot.step}: ${shot.description}\n\n`;
        markdown += `![${shot.description}](./${flow}/${shot.filename})\n\n`;
        markdown += `- **URL**: \`${shot.url}\`\n`;
        markdown += `- **Viewport**: ${shot.viewport.width}x${shot.viewport.height}\n\n`;
      }

      markdown += `---\n\n`;
    }

    // Save markdown file
    const mdPath = path.join(this.outputDir, 'ONBOARDING_FLOW_DOCUMENTATION.md');
    fs.writeFileSync(mdPath, markdown);

    return markdown;
  }

  async captureWithAnnotation(
    options: ScreenshotOptions,
    annotations: Array<{ selector: string; text: string; position?: 'top' | 'bottom' | 'left' | 'right' }>
  ): Promise<string> {
    // Add visual annotations before screenshot
    await this.page.evaluate((annots) => {
      annots.forEach((annot, index) => {
        const element = document.querySelector(annot.selector);
        if (element) {
          const rect = element.getBoundingClientRect();
          const label = document.createElement('div');
          label.id = `playwright-annotation-${index}`;
          label.style.cssText = `
            position: fixed;
            background: #FF6B6B;
            color: white;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: bold;
            z-index: 99999;
            pointer-events: none;
          `;
          label.textContent = annot.text;
          
          const pos = annot.position || 'top';
          switch (pos) {
            case 'top':
              label.style.top = `${rect.top - 30}px`;
              label.style.left = `${rect.left}px`;
              break;
            case 'bottom':
              label.style.top = `${rect.bottom + 5}px`;
              label.style.left = `${rect.left}px`;
              break;
            case 'left':
              label.style.top = `${rect.top}px`;
              label.style.left = `${rect.left - 100}px`;
              break;
            case 'right':
              label.style.top = `${rect.top}px`;
              label.style.left = `${rect.right + 5}px`;
              break;
          }
          
          document.body.appendChild(label);
        }
      });
    }, annotations);

    const result = await this.capture(options);

    // Remove annotations
    await this.page.evaluate(() => {
      document.querySelectorAll('[id^="playwright-annotation-"]').forEach(el => el.remove());
    });

    return result;
  }
}
```

---

## Test Scenarios

### Test Suite 1: Happy Path Flows (with Screenshot Documentation)

#### Test 1.1: Free Plan Onboarding

**File**: `tests/onboarding/free-plan.spec.ts`

```typescript
import { test, expect } from '@playwright/test';
import { ScreenshotDocumentation } from '../helpers/screenshot.helper';
import { AuthHelper } from '../helpers/auth.helper';

test.describe('Free Plan Onboarding Flow', () => {
  let screenshots: ScreenshotDocumentation;

  test('complete free plan onboarding with documentation', async ({ page }, testInfo) => {
    screenshots = new ScreenshotDocumentation(page, testInfo);
    const auth = new AuthHelper(page);

    // Step 1: Navigate to login
    await page.goto('/');
    await screenshots.capture({
      step: 1,
      name: 'login-page',
      description: 'Keycloak Login Page',
      flow: 'free-plan',
    });

    // Step 2: Fill login credentials
    await auth.fillLoginForm('test@example.com', 'password');
    await screenshots.capture({
      step: 2,
      name: 'login-filled',
      description: 'Login Form with Credentials',
      flow: 'free-plan',
      mask: ['input[type="password"]'], // Mask password field
    });

    // Step 3: Submit and reach onboarding
    await auth.submitLogin();
    await page.waitForURL('**/onboarding**');
    await screenshots.capture({
      step: 3,
      name: 'onboarding-welcome',
      description: 'Onboarding Welcome Screen',
      flow: 'free-plan',
    });

    // Step 4: Company info - empty
    await screenshots.capture({
      step: 4,
      name: 'company-info-empty',
      description: 'Company Information Step - Empty Form',
      flow: 'free-plan',
      highlight: ['form'],
    });

    // Step 5: Fill company info
    await page.fill('[data-testid="company-name"]', 'Test Company LLC');
    await page.fill('[data-testid="company-description"]', 'A test company for E2E testing');
    await screenshots.capture({
      step: 5,
      name: 'company-info-filled',
      description: 'Company Information Step - Form Filled',
      flow: 'free-plan',
    });

    // Step 6: Open country dropdown
    await page.click('[data-testid="country-select"]');
    await screenshots.capture({
      step: 6,
      name: 'country-dropdown-open',
      description: 'Country Selection Dropdown Expanded',
      flow: 'free-plan',
    });

    // Step 7: Select country
    await page.click('[data-testid="country-option-US"]');
    await screenshots.capture({
      step: 7,
      name: 'country-selected',
      description: 'Country Selected - United States',
      flow: 'free-plan',
    });

    // Step 8: Navigate to plan selection
    await page.click('[data-testid="next-step"]');
    await screenshots.capture({
      step: 8,
      name: 'plan-selection',
      description: 'Plan Selection Step - All Plans Visible',
      flow: 'free-plan',
    });

    // Step 9: Select free plan
    await page.click('[data-testid="plan-free"]');
    await screenshots.capture({
      step: 9,
      name: 'free-plan-selected',
      description: 'Free Plan Selected',
      flow: 'free-plan',
      highlight: ['[data-testid="plan-free"]'],
    });

    // Step 10: Confirmation step
    await page.click('[data-testid="next-step"]');
    await screenshots.capture({
      step: 10,
      name: 'confirmation-step',
      description: 'Confirmation Step - Review Details',
      flow: 'free-plan',
    });

    // Step 11: Confirm and submit
    await page.click('[data-testid="confirm-button"]');
    await screenshots.capture({
      step: 11,
      name: 'processing-state',
      description: 'Processing Submission',
      flow: 'free-plan',
      delay: 100, // Quick capture during loading
    });

    // Step 12: Success message
    await page.waitForSelector('[data-testid="success-message"]');
    await screenshots.capture({
      step: 12,
      name: 'success-message',
      description: 'Success Message Displayed',
      flow: 'free-plan',
    });

    // Step 13: Dashboard redirect
    await page.waitForURL('**/dashboard**');
    await screenshots.capture({
      step: 13,
      name: 'dashboard-redirect',
      description: 'Dashboard After Successful Onboarding',
      flow: 'free-plan',
    });

    // Generate documentation
    await screenshots.generateMarkdown();

    // Assertions
    expect(page.url()).toContain('/dashboard');
  });
});
```



#### Test 1.2: Paid Plan Onboarding - Successful Payment

**File**: `tests/onboarding/paid-plan-success.spec.ts`

```typescript
import { test, expect } from '@playwright/test';
import { ScreenshotDocumentation } from '../helpers/screenshot.helper';
import { AuthHelper } from '../helpers/auth.helper';
import { StripeHelper } from '../helpers/stripe.helper';

test.describe('Paid Plan Onboarding Flow', () => {
  let screenshots: ScreenshotDocumentation;

  test('complete paid plan onboarding with Stripe payment', async ({ page }, testInfo) => {
    screenshots = new ScreenshotDocumentation(page, testInfo);
    const auth = new AuthHelper(page);
    const stripe = new StripeHelper(page);

    // Steps 1-7: Same as free plan (login through country selection)
    await auth.loginAndNavigateToOnboarding();
    await page.fill('[data-testid="company-name"]', 'Premium Corp Inc');
    await page.fill('[data-testid="company-description"]', 'Testing premium features');
    await page.click('[data-testid="country-select"]');
    await page.click('[data-testid="country-option-AE"]'); // UAE for AED

    await screenshots.capture({
      step: 7,
      name: 'country-uae-selected',
      description: 'Country Selected - United Arab Emirates (AED Currency)',
      flow: 'paid-plan',
    });

    // Step 8: Plan selection with pricing
    await page.click('[data-testid="next-step"]');
    await screenshots.capture({
      step: 8,
      name: 'plan-selection-pricing',
      description: 'Plan Selection with Pricing in AED',
      flow: 'paid-plan',
    });

    // Step 9: Select Standard plan
    await page.click('[data-testid="plan-standard"]');
    await screenshots.captureWithAnnotation(
      {
        step: 9,
        name: 'standard-plan-selected',
        description: 'Standard Plan Selected with Price',
        flow: 'paid-plan',
      },
      [
        { selector: '[data-testid="plan-standard"]', text: 'Selected Plan', position: 'top' },
        { selector: '[data-testid="plan-price"]', text: 'Monthly Price', position: 'right' },
      ]
    );

    // Step 10: Confirmation with price
    await page.click('[data-testid="next-step"]');
    await screenshots.capture({
      step: 10,
      name: 'confirmation-with-price',
      description: 'Confirmation Showing Price and Currency',
      flow: 'paid-plan',
    });

    // Step 11: Redirect to Stripe
    await page.click('[data-testid="proceed-to-payment"]');
    await screenshots.capture({
      step: 11,
      name: 'redirect-to-stripe',
      description: 'Redirecting to Stripe Checkout',
      flow: 'paid-plan',
      delay: 100,
    });

    // Step 12: Stripe Checkout page
    await page.waitForURL('**/checkout.stripe.com/**');
    await page.waitForLoadState('networkidle');
    await screenshots.capture({
      step: 12,
      name: 'stripe-checkout-page',
      description: 'Stripe Checkout Page',
      flow: 'paid-plan',
      fullPage: true,
    });

    // Step 13: Stripe payment form
    await screenshots.capture({
      step: 13,
      name: 'stripe-payment-form',
      description: 'Stripe Payment Form Section',
      flow: 'paid-plan',
      element: '[data-testid="payment-form"]',
    });

    // Step 14: Fill card details
    await stripe.fillTestCard('4242424242424242', '12/30', '123');
    await screenshots.capture({
      step: 14,
      name: 'stripe-card-entered',
      description: 'Test Card Details Entered',
      flow: 'paid-plan',
      mask: ['[data-testid="card-number"]'], // Mask card for docs
    });

    // Step 15: Submit payment
    await stripe.submitPayment();
    await screenshots.capture({
      step: 15,
      name: 'stripe-processing',
      description: 'Stripe Processing Payment',
      flow: 'paid-plan',
      delay: 100,
    });

    // Step 16: Payment status loading
    await page.waitForURL('**/onboarding/payment-status**');
    await screenshots.capture({
      step: 16,
      name: 'payment-status-loading',
      description: 'Payment Status Page - Loading',
      flow: 'paid-plan',
    });

    // Step 17: Payment success
    await page.waitForSelector('[data-testid="payment-success"]', { timeout: 30000 });
    await screenshots.capture({
      step: 17,
      name: 'payment-status-success',
      description: 'Payment Status Page - Success',
      flow: 'paid-plan',
    });

    // Step 18: Dashboard with active subscription
    await page.waitForURL('**/dashboard**');
    await screenshots.capture({
      step: 18,
      name: 'dashboard-active',
      description: 'Dashboard with Active Subscription',
      flow: 'paid-plan',
    });

    // Generate documentation
    await screenshots.generateMarkdown();

    // Assertions
    expect(page.url()).toContain('/dashboard');
  });
});
```



### Test Suite 2: Idempotency and Duplicate Handling

#### Test 2.1: Duplicate Organization Creation (Same User)

**File**: `tests/onboarding/idempotency.spec.ts`

- Create organization with name "TestOrg"
- Attempt to create another organization with same name
- Verify error message about duplicate name
- Verify only one organization exists

#### Test 2.2: Retry Onboarding After Failure

**File**: `tests/onboarding/retry-onboarding.spec.ts`

- Start onboarding, fail at payment step
- Retry with same organization name
- Verify idempotent behavior (reuses existing org or handles gracefully)

### Test Suite 3: Payment Flow Edge Cases

#### Test 3.1: Payment Cancellation

**File**: `tests/onboarding/payment-cancel.spec.ts`

- Start paid plan onboarding
- Reach Stripe Checkout
- Click cancel/back button
- Verify redirect to cancel URL with `canceled=true` param
- Verify subscription status remains INCOMPLETE
- Verify user can retry payment

#### Test 3.2: Payment Failure

**File**: `tests/onboarding/payment-failure.spec.ts`

- Start paid plan onboarding
- Use Stripe test card for declined payment (4000 0000 0000 0002)
- Verify error handling
- Verify subscription status remains INCOMPLETE
- Verify retry payment option available

#### Test 3.3: Payment Status Polling

**File**: `tests/onboarding/payment-polling.spec.ts`

- Complete payment in Stripe
- Verify payment-status page polls every 3 seconds
- Simulate delayed webhook (manually trigger after 5s)
- Verify status updates from INCOMPLETE to ACTIVE
- Verify redirect happens after status change

#### Test 3.4: Missing Checkout Session ID

**File**: `tests/onboarding/missing-session-id.spec.ts`

- Navigate to payment-status without session_id param
- Verify error handling
- Verify user can still check status with organization_id

### Test Suite 4: Webhook Handling

#### Test 4.1: Webhook Success

**File**: `tests/webhooks/checkout-completed.spec.ts`

- Complete Stripe checkout
- Simulate `checkout.session.completed` webhook
- Verify subscription updated to ACTIVE
- Verify currency saved in organization
- Verify notification sent

#### Test 4.2: Delayed Webhook

**File**: `tests/webhooks/delayed-webhook.spec.ts`

- Complete payment
- Wait 10 seconds before webhook arrives
- Verify frontend polling handles delay
- Verify webhook still processes correctly when received

#### Test 4.3: Missing Webhook Metadata

**File**: `tests/webhooks/missing-metadata.spec.ts`

- Simulate webhook without organizationId in metadata
- Verify error handling and logging
- Verify subscription not updated incorrectly

#### Test 4.4: Duplicate Webhook

**File**: `tests/webhooks/duplicate-webhook.spec.ts`

- Send same webhook twice
- Verify idempotent processing
- Verify subscription not updated multiple times

### Test Suite 5: Currency and Multi-Country

#### Test 5.1: Currency Mapping

**File**: `tests/onboarding/currency-mapping.spec.ts`

- Test onboarding with different countries:
- US → USD
- AE → AED
- SA → SAR
- GB → GBP
- Verify correct currency in Stripe Checkout
- Verify currency saved in organization
- Verify price displayed correctly

#### Test 5.2: Unsupported Country

**File**: `tests/onboarding/unsupported-country.spec.ts`

- Select country not in currency map
- Verify defaults to USD
- Verify still works correctly

### Test Suite 6: Payment Completion Guard

#### Test 6.1: Guard Redirects Incomplete Subscription

**File**: `tests/guards/payment-completion-guard.spec.ts`

- Create organization with INCOMPLETE subscription
- Attempt to access protected route (dashboard)
- Verify redirect to Stripe Checkout
- Verify checkout URL generated correctly

#### Test 6.2: Guard Allows Active Subscription

**File**: `tests/guards/active-subscription.spec.ts`

- Create organization with ACTIVE subscription
- Access protected routes
- Verify no redirect, access granted

#### Test 6.3: Guard Bypasses Onboarding Routes

**File**: `tests/guards/onboarding-bypass.spec.ts`

- With INCOMPLETE subscription
- Access `/onboarding` or `/onboarding/payment-status`
- Verify guard bypassed, no redirect

### Test Suite 7: Error Handling and Edge Cases

#### Test 7.1: Network Errors During Onboarding

**File**: `tests/onboarding/network-errors.spec.ts`

- Simulate network failure during organization creation
- Verify error message displayed
- Verify user can retry

#### Test 7.2: Missing Required Fields

**File**: `tests/onboarding/validation.spec.ts`

- Attempt submission without company name
- Attempt submission without description
- Verify validation errors
- Verify form doesn't submit

#### Test 7.3: Stripe API Errors

**File**: `tests/onboarding/stripe-errors.spec.ts`

- Simulate Stripe API failure
- Verify error handling
- Verify user-friendly error message
- Verify organization not created in invalid state

#### Test 7.4: Concurrent Onboarding

**File**: `tests/onboarding/concurrent.spec.ts`

- Run multiple onboarding flows simultaneously
- Verify no race conditions
- Verify all complete successfully

### Test Suite 8: Payment Status Page

#### Test 8.1: Payment Status Success

**File**: `tests/payment-status/success.spec.ts`

- Navigate with organization_id and session_id
- Verify loading state
- Verify success message after ACTIVE status
- Verify redirect to dashboard

#### Test 8.2: Payment Status Pending

**File**: `tests/payment-status/pending.spec.ts`

- Navigate with INCOMPLETE subscription
- Verify pending message
- Verify polling behavior
- Verify retry payment button

#### Test 8.3: Payment Status Error

**File**: `tests/payment-status/error.spec.ts`

- Navigate with invalid organization_id
- Verify error message
- Verify retry options

---

## Documentation Generation

### Automatic Documentation Script

**File**: `botbat-console/scripts/generate-docs.ts`

```typescript
import * as fs from 'fs';
import * as path from 'path';

interface FlowDocConfig {
  name: string;
  title: string;
  description: string;
}

const FLOWS: FlowDocConfig[] = [
  {
    name: 'free-plan',
    title: 'Free Plan Onboarding',
    description: 'Complete onboarding flow for users selecting the free plan.',
  },
  {
    name: 'paid-plan',
    title: 'Paid Plan Onboarding',
    description: 'Complete onboarding flow with Stripe payment integration.',
  },
  {
    name: 'payment-cancel',
    title: 'Payment Cancellation',
    description: 'User journey when cancelling payment at Stripe.',
  },
  {
    name: 'payment-failure',
    title: 'Payment Failure',
    description: 'User journey when payment fails.',
  },
];

function generateFlowDocumentation(): void {
  const screenshotsDir = path.join(__dirname, '../docs/screenshots');
  const outputPath = path.join(__dirname, '../docs/ONBOARDING_FLOWS.md');

  let markdown = `# Botbat Onboarding Flow Documentation

*Auto-generated from E2E tests*

This document provides a visual walkthrough of all onboarding flows in the Botbat platform.

---

## Table of Contents

${FLOWS.map((f, i) => `${i + 1}. [${f.title}](#${f.name})`).join('\n')}

---

`;

  for (const flow of FLOWS) {
    const flowDir = path.join(screenshotsDir, flow.name);
    
    if (!fs.existsSync(flowDir)) {
      console.warn(`Warning: No screenshots found for flow: ${flow.name}`);
      continue;
    }

    const screenshots = fs.readdirSync(flowDir)
      .filter(f => f.endsWith('.png'))
      .sort();

    markdown += `## ${flow.title} {#${flow.name}}

${flow.description}

### Screenshots

`;

    for (const screenshot of screenshots) {
      // Extract step number and name from filename
      const match = screenshot.match(/^[a-z-]+-(\d+)-(.+)\.png$/);
      if (match) {
        const stepNum = parseInt(match[1]);
        const stepName = match[2].replace(/-/g, ' ');
        markdown += `#### Step ${stepNum}: ${stepName}

![${stepName}](./screenshots/${flow.name}/${screenshot})

`;
      }
    }

    markdown += `---

`;
  }

  fs.writeFileSync(outputPath, markdown);
  console.log(`Documentation generated: ${outputPath}`);
}

generateFlowDocumentation();
```



### Documentation Output Structure

```javascript
botbat-console/
├── docs/
│   ├── screenshots/
│   │   ├── free-plan/
│   │   │   ├── free-plan-01-login-page.png
│   │   │   ├── free-plan-02-login-filled.png
│   │   │   ├── free-plan-03-onboarding-welcome.png
│   │   │   ├── ...
│   │   │   └── free-plan-13-dashboard-redirect.png
│   │   ├── paid-plan/
│   │   │   ├── paid-plan-01-login-page.png
│   │   │   ├── ...
│   │   │   └── paid-plan-18-dashboard-active.png
│   │   ├── payment-cancel/
│   │   │   └── ...
│   │   └── payment-failure/
│   │       └── ...
│   ├── ONBOARDING_FLOWS.md          # Main documentation
│   └── ONBOARDING_FLOW_DOCUMENTATION.md  # Auto-generated by tests
```

---

## Test Data Management

### Setup/Teardown

- **Before each test**: Clean up test organizations, subscriptions, Stripe test customers
- **After each test**: Clean up created resources
- **Test isolation**: Each test uses unique organization names (timestamp-based)

### Test Users

- Create test user in Keycloak before test suite
- Use test credentials for authentication
- Clean up test user after suite completion

### Stripe Test Mode

- Use Stripe test API keys
- Use test cards for different scenarios:
- Success: 4242 4242 4242 4242
- Decline: 4000 0000 0000 0002
- 3D Secure: 4000 0025 0000 3155

---

## Test Execution

### Configuration

- **CI/CD**: Run tests in headless mode
- **Local**: Run in headed mode for debugging
- **Parallel execution**: Run test suites in parallel (isolated contexts)
- **Screenshots**: Capture on failure + always for documentation tests
- **Videos**: Record for failed tests

### Test Commands

```json
{
  "test:e2e": "playwright test",
  "test:e2e:ui": "playwright test --ui",
  "test:e2e:debug": "playwright test --debug",
  "test:e2e:headed": "playwright test --headed",
  "test:e2e:docs": "playwright test --project=documentation",
  "generate:docs": "ts-node scripts/generate-docs.ts"
}
```



### CI/CD Integration

```yaml
# .github/workflows/e2e-tests.yml
name: E2E Tests with Documentation

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
      
    - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          
    - name: Install dependencies
        run: yarn install
        working-directory: botbat-console
        
    - name: Install Playwright browsers
        run: npx playwright install --with-deps
        working-directory: botbat-console
        
    - name: Run E2E tests
        run: yarn test:e2e
        working-directory: botbat-console
        
    - name: Generate documentation
        run: yarn generate:docs
        working-directory: botbat-console
        
    - name: Upload screenshots
        uses: actions/upload-artifact@v4
        with:
          name: onboarding-documentation
          path: botbat-console/docs/screenshots/
          
    - name: Upload test report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: botbat-console/playwright-report/
```

---

## Files to Create

1. `botbat-console/playwright.config.ts` - Playwright configuration
2. `botbat-console/tests/helpers/auth.helper.ts` - Authentication helpers
3. `botbat-console/tests/helpers/stripe.helper.ts` - Stripe test helpers
4. `botbat-console/tests/helpers/api.helper.ts` - API helpers
5. `botbat-console/tests/helpers/db.helper.ts` - Database helpers
6. `botbat-console/tests/helpers/test-data.helper.ts` - Test data generators
7. **`botbat-console/tests/helpers/screenshot.helper.ts`** - Screenshot documentation helper
8. `botbat-console/tests/onboarding/free-plan.spec.ts`
9. `botbat-console/tests/onboarding/paid-plan-success.spec.ts`
10. `botbat-console/tests/onboarding/idempotency.spec.ts`
11. `botbat-console/tests/onboarding/payment-cancel.spec.ts`
12. `botbat-console/tests/onboarding/payment-failure.spec.ts`
13. `botbat-console/tests/onboarding/payment-polling.spec.ts`
14. `botbat-console/tests/onboarding/currency-mapping.spec.ts`
15. `botbat-console/tests/webhooks/checkout-completed.spec.ts`
16. `botbat-console/tests/webhooks/delayed-webhook.spec.ts`
17. `botbat-console/tests/guards/payment-completion-guard.spec.ts`
18. `botbat-console/tests/payment-status/success.spec.ts`
19. **`botbat-console/scripts/generate-docs.ts`** - Documentation generator
20. `botbat-console/.github/workflows/e2e-tests.yml` - CI/CD workflow

---

## Key Testing Points

1. **Idempotency**: Verify duplicate organization creation handled correctly
2. **Payment Flow**: Complete Stripe checkout and verify webhook processing
3. **Currency Handling**: Test multiple currencies based on country selection
4. **Webhook Reliability**: Test delayed, missing, and duplicate webhooks
5. **Payment Guard**: Verify redirects for incomplete subscriptions
6. **Error Handling**: Network errors, validation errors, API failures
7. **State Transitions**: Subscription status changes (INCOMPLETE → ACTIVE)
8. **User Experience**: Loading states, error messages, redirects
9. **Visual Documentation**: Screenshots at every step for documentation

---

## Environment Variables Required

- `CONSOLE_BASE_URL` - Frontend URL
- `API_BASE_URL` - Backend API URL
- `STRIPE_TEST_SECRET_KEY` - Stripe test mode secret key
- `STRIPE_TEST_PUBLISHABLE_KEY` - Stripe test mode publishable key
- `KEYCLOAK_TEST_USERNAME` - Test user credentials
- `KEYCLOAK_TEST_PASSWORD` - Test user password
- `DATABASE_URL` - For cleanup operations (test database)
- `SCREENSHOT_OUTPUT_DIR` - Optional: Custom screenshot output directory

---

## Screenshot Best Practices

### Naming Convention

```javascript
{flow}-{step-number}-{descriptive-name}.png
```

Examples:

- `free-plan-01-login-page.png`
- `paid-plan-12-stripe-checkout-page.png`

### Quality Guidelines

1. **Consistent viewport**: Use 1280x720 for all screenshots
2. **Wait for animations**: Add delay before capture
3. **Mask sensitive data**: Use Playwright's mask feature
4. **Highlight important elements**: Draw attention with outlines
5. **Full page when needed**: Capture full scrollable content for long forms

### Annotation Guidelines

- Use annotations sparingly for key callouts
- Position annotations to not obscure important UI
- Use consistent styling (color, font size)
- Remove annotations after capture

---

## Integration with Playwright MCP Browser Tools

The screenshot documentation can be enhanced using Playwright's MCP browser tools for:

1. **`browser_snapshot`**: Get accessibility tree for element targeting
2. **`browser_take_screenshot`**: Capture screenshots with specific options
3. **`browser_click`/`browser_type`**: Interact with elements precisely
4. **`browser_wait_for`**: Wait for specific text or elements
5. **`browser_console_messages`**: Capture any console errors during tests

This integration allows for: