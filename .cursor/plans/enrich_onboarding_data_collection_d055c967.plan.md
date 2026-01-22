---
name: Enrich Onboarding Data Collection
overview: Enrich the onboarding flow to collect company industry and size information. Update the UI to include professional form fields, extend the TypeScript types, and ensure data flows through to the backend API which already supports these fields.
todos:
  - id: "1"
    content: Update OnboardingFormData and CreateOrganizationRequest types to include industry and size fields
    status: completed
  - id: "2"
    content: Create constants file with industry options and company size mappings (employee ranges to SMALL/MEDIUM/LARGE)
    status: completed
  - id: "3"
    content: Update CompanyInfoStep component to add industry and size dropdown fields with professional UI
    status: completed
    dependencies:
      - "1"
      - "2"
  - id: "4"
    content: Initialize industry and size fields in OnboardingFlow formData state
    status: completed
    dependencies:
      - "1"
  - id: "5"
    content: Update handleSubmit in OnboardingFlow to include industry and size in API call
    status: completed
    dependencies:
      - "1"
      - "4"
  - id: "6"
    content: Add translation keys for new fields and options
    status: pending
  - id: "7"
    content: Test the complete flow to ensure data is saved correctly
    status: completed
    dependencies:
      - "3"
      - "4"
      - "5"
---

# Enrich Onboarding Data Collection

## Overview

Enhance the onboarding flow to collect additional company information (industry and company size) with a professional UI. The backend already supports these fields via the DTO, so we only need to update the frontend.

## Current State

- **Database**: Organization model already has `industry` (String?) and `size` (OrganizationSize enum: SMALL, MEDIUM, LARGE)
- **Backend DTO**: `CreateOrganizationDto` already accepts `industry` and `size` fields
- **Backend Service**: `AccountOnboardingService` already saves these fields when creating organizations
- **Frontend**: Only collects `name`, `description`, and `website` in CompanyInfoStep
- **Frontend Types**: `OnboardingFormData` needs to be extended

## Implementation Plan

### 1. Update TypeScript Types

**File**: `botbat-console/src/types/OrganizationDTO.ts`

- Add `industry?: string` to `OnboardingFormData` interface
- Add `size?: 'SMALL' | 'MEDIUM' | 'LARGE'` to `OnboardingFormData` interface
- Note: OrganizationSize enum values are SMALL, MEDIUM, LARGE (uppercase)

### 2. Create Industry and Size Constants

**File**: `botbat-console/src/pages/onboarding/constants.ts` (new file)Create constants for:

- **Industry options**: Standard list (Technology, Finance, Healthcare, Retail, Manufacturing, Education, Real Estate, Professional Services, Hospitality, E-commerce, Telecommunications, Media & Entertainment, Transportation, Energy, Non-profit, Other)
- **Company size options**: Map employee ranges to enum values
- SMALL: "1-10 employees"
- MEDIUM: "11-50 employees"  
- LARGE: "51-200 employees"
- (Optional: could add "201-500" and "500+" but enum only has 3 values, so map these to LARGE)

### 3. Update CompanyInfoStep Component

**File**: `botbat-console/src/pages/onboarding/steps/CompanyInfoStep.tsx`Enhance the UI with:

- Add industry dropdown/select field with proper styling matching existing design
- Add company size dropdown/select field with employee range labels
- Maintain consistent spacing and styling with existing fields
- Add proper labels, placeholders, and help text
- Ensure responsive design (works on mobile and desktop)
- Use proper form validation (industry and size should be required or optional based on business rules)
- Match the professional design pattern from BillingInfoStep

UI improvements:

- Use select/dropdown components consistent with the design system
- Add icons for industry and size fields if appropriate
- Ensure proper focus states and accessibility
- Use motion animations consistent with existing step transitions

### 4. Update OnboardingFlow Component

**File**: `botbat-console/src/pages/onboarding/index.tsx`

- Initialize `industry` and `size` fields in `formData` state (set to empty/undefined initially)
- Pass the new fields through to CompanyInfoStep (already handled via formData prop)

### 5. Update Organization Creation API Call

**File**: `botbat-console/src/pages/onboarding/index.tsx` (handleSubmit function)

- Include `industry: formData.industry` in the `createOrganization` call
- Include `size: formData.size` in the `createOrganization` call
- The AccountService.createOrganization already accepts these via CreateOrganizationRequest

### 6. Verify Backend DTO Mapping

**File**: `botbat-console/src/types/OrganizationDTO.ts`

- Verify `CreateOrganizationRequest` interface includes `industry?: string` and `size?: OrganizationSize`
- If not present, add these fields to match the backend DTO

### 7. UI/UX Enhancements

Ensure professional appearance:

- Consistent spacing and typography
- Clear visual hierarchy
- Proper form field grouping
- Helpful placeholder text and descriptions
- Loading states if needed
- Error states for validation
- Smooth transitions between fields

### 8. Translation Keys

**Files**: Translation files in `botbat-console/locales/`Add translation keys for:

- `company-industry` / `company-industry-label`
- `company-size` / `company-size-label`
- `select-industry` / `select-size` (placeholders)
- `company-industry-help` / `company-size-help` (help text)
- Industry option labels
- Size option labels

## Data Flow

```javascript
User Input (CompanyInfoStep)
  ↓
formData state (industry, size)
  ↓
handleSubmit in OnboardingFlow
  ↓
AccountService.createOrganization({
  ...existingFields,
  industry: formData.industry,
  size: formData.size
})
  ↓
POST /organizations API
  ↓
CreateOrganizationDto (backend)
  ↓
AccountOnboardingService.onboardOrganization
  ↓
Prisma Organization.create({
  industry: dto.industry,
  size: dto.size
})
  ↓
Database (Organization table)
```



## Testing Considerations

- Test form validation (required vs optional fields)
- Test that industry and size are saved correctly to database
- Test UI responsiveness on different screen sizes
- Test form state persistence when navigating between steps
- Verify data appears correctly after organization creation

## Files to Modify

1. `botbat-console/src/types/OrganizationDTO.ts` - Add fields to interfaces
2. `botbat-console/src/pages/onboarding/constants.ts` - New file with industry/size options
3. `botbat-console/src/pages/onboarding/steps/CompanyInfoStep.tsx` - Add form fields
4. `botbat-console/src/pages/onboarding/index.tsx` - Update formData initialization and API call
5. Translation files (if applicable) - Add new translation keys