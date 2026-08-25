# API Contracts: Botbat Ops Control Panel

**Feature**: 006-ops-control-panel
**Date**: 2026-02-04

## Overview

This document defines the REST API contracts for the Botbat Ops Control Panel. All endpoints are accessed via Next.js API routes and return standardized response formats.

## Base URL

```
/api/admin/
```

## Response Format

### Success Response

```typescript
interface APIResponse<T> {
  success: true;
  status: number;
  message: string;
  data: T;
}
```

### Error Response

```typescript
interface APIResponse<null> {
  success: false;
  status: number;
  message: string;
  data: null;
}
```

### Paginated Response

```typescript
interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
```

---

## Dashboard Endpoints

### GET /api/admin/stats

Get dashboard statistics.

**Response**: `APIResponse<DashboardStats>`

```json
{
  "success": true,
  "status": 200,
  "message": "Stats retrieved successfully",
  "data": {
    "organizations": {
      "total": 1250,
      "active": 1100,
      "suspended": 45,
      "newThisMonth": 78
    },
    "subscriptions": {
      "total": 1180,
      "active": 950,
      "trial": 120,
      "pastDue": 35,
      "canceled": 75
    },
    "registrations": {
      "total": 890,
      "pending": 23,
      "approved": 845,
      "rejected": 22
    },
    "users": {
      "total": 5420,
      "activeToday": 342
    },
    "revenue": {
      "thisMonth": 125000,
      "lastMonth": 118000,
      "growth": 5.93
    }
  }
}
```

### GET /api/admin/alerts

Get platform alerts.

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| type | string | No | Filter by alert type (warning, error, info) |
| limit | number | No | Number of alerts (default: 10) |

**Response**: `APIResponse<Alert[]>`

### GET /api/admin/activity

Get activity log.

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | number | No | Page number (default: 1) |
| limit | number | No | Items per page (default: 20) |
| actorId | string | No | Filter by actor |
| event | string | No | Filter by event type |
| startDate | string | No | Filter from date (ISO 8601) |
| endDate | string | No | Filter to date (ISO 8601) |

**Response**: `APIResponse<PaginatedResponse<ActivityLog>>`

---

## Organization Endpoints

### GET /api/admin/organizations

List organizations with search and filters.

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | number | No | Page number (default: 1) |
| limit | number | No | Items per page (default: 20) |
| search | string | No | Search by name, email, or ID |
| status | string | No | Filter by status |

**Response**: `APIResponse<PaginatedResponse<OrganizationListItem>>`

```json
{
  "success": true,
  "status": 200,
  "message": "Organizations retrieved successfully",
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "Acme Corp",
        "status": "ACTIVE",
        "createdAt": "2025-01-15T10:30:00Z",
        "current_plan_name": "Professional",
        "current_plan_type": "PROFESSIONAL"
      }
    ],
    "total": 1250,
    "page": 1,
    "limit": 20,
    "totalPages": 63
  }
}
```

### GET /api/admin/organizations/:id

Get organization details.

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Organization ID |

**Response**: `APIResponse<Organization>`

### GET /api/organizations/:id/billing

Get organization billing information.

**Response**: `APIResponse<BillingResponse>`

```typescript
interface BillingResponse {
  subscription: Subscription | null;
  plan: Plan | null;
  invoices: Invoice[];
  paymentMethod: PaymentMethodSummary | null;
}
```

### GET /api/organizations/:id/usage

Get organization usage metrics.

**Response**: `APIResponse<UsageResponse>`

```typescript
interface UsageResponse {
  period: { start: string; end: string };
  messages: { sent: number; limit: number };
  apiCalls: { count: number; limit: number };
  storage: { used: number; limit: number };
}
```

---

## Subscription Endpoints

### GET /api/admin/subscriptions

List subscriptions with filters.

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | number | No | Page number (default: 1) |
| limit | number | No | Items per page (default: 20) |
| status | string | No | Filter by status |
| planId | string | No | Filter by plan |
| organizationId | string | No | Filter by organization |

**Response**: `APIResponse<PaginatedResponse<Subscription>>`

### GET /api/admin/subscriptions/:id

Get subscription details.

**Response**: `APIResponse<Subscription>`

### GET /api/admin/subscriptions/:id/invoices

Get subscription invoices.

**Response**: `APIResponse<Invoice[]>`

---

## Registration Endpoints

### GET /api/admin/registrations

List sender registrations.

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | number | No | Page number (default: 1) |
| limit | number | No | Items per page (default: 20) |
| status | string | No | Filter by status |
| channelType | string | No | Filter by channel type |

**Response**: `APIResponse<PaginatedResponse<SenderRegistration>>`

### GET /api/admin/registrations/:id

Get registration details.

**Response**: `APIResponse<SenderRegistration>`

### POST /api/admin/registrations/:id/approve

Approve a registration.

**Request Body**: None required

**Response**: `APIResponse<SenderRegistration>`

### POST /api/admin/registrations/:id/reject

Reject a registration.

**Request Body**:
```json
{
  "reason": "string (required)"
}
```

**Response**: `APIResponse<SenderRegistration>`

---

## User Endpoints

### GET /api/admin/users

List users with search.

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | number | No | Page number (default: 1) |
| limit | number | No | Items per page (default: 20) |
| search | string | No | Search by email or username |
| enabled | boolean | No | Filter by enabled status |

**Response**: `APIResponse<PaginatedResponse<User>>`

### GET /api/admin/users/:id

Get user details with memberships.

**Response**: `APIResponse<User>`

### POST /api/admin/users/:id/disable

Disable a user account.

**Request Body**:
```json
{
  "reason": "string (required)"
}
```

**Response**: `APIResponse<User>`

### POST /api/admin/users/:id/enable

Enable a user account.

**Response**: `APIResponse<User>`

---

## Support Ticket Endpoints

### GET /api/admin/support-tickets

List support tickets.

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | number | No | Page number (default: 1) |
| limit | number | No | Items per page (default: 20) |
| status | string | No | Filter by status |
| priority | string | No | Filter by priority |
| category | string | No | Filter by category |
| organizationId | string | No | Filter by organization |
| search | string | No | Search by ticket number or subject |

**Response**: `APIResponse<PaginatedResponse<CustomerSupportTicket>>`

### GET /api/admin/support-tickets/stats

Get ticket statistics.

**Response**: `APIResponse<CustomerTicketStats>`

### GET /api/admin/support-tickets/:id

Get ticket details.

**Response**: `APIResponse<CustomerSupportTicket>`

### PATCH /api/admin/support-tickets/:id

Update ticket (status, priority, assignment).

**Request Body**:
```json
{
  "status": "IN_PROGRESS",
  "priority": "HIGH",
  "assignedToId": "uuid"
}
```

**Response**: `APIResponse<CustomerSupportTicket>`

### DELETE /api/admin/support-tickets/:id

Soft delete a ticket.

**Response**: `APIResponse<{ deleted: true }>`

### GET /api/admin/support-tickets/:id/messages

Get ticket messages.

**Response**: `APIResponse<CustomerSupportMessage[]>`

### POST /api/admin/support-tickets/:id/messages

Send a message on ticket.

**Request Body**:
```json
{
  "content": "string (required)"
}
```

**Response**: `APIResponse<CustomerSupportMessage>`

### GET /api/admin/support-tickets/:id/notes

Get ticket internal notes.

**Response**: `APIResponse<CustomerSupportNote[]>`

### POST /api/admin/support-tickets/:id/notes

Add internal note.

**Request Body**:
```json
{
  "content": "string (required)"
}
```

**Response**: `APIResponse<CustomerSupportNote>`

### GET /api/admin/support-tickets/:id/history

Get ticket audit history.

**Response**: `APIResponse<CustomerSupportHistory[]>`

### POST /api/admin/support-tickets/:id/close

Close a ticket.

**Response**: `APIResponse<CustomerSupportTicket>`

### POST /api/admin/support-tickets/:id/reopen

Reopen a closed ticket.

**Response**: `APIResponse<CustomerSupportTicket>`

---

## Error Codes

| Status Code | Meaning |
|-------------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request - Invalid parameters |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 422 | Unprocessable Entity - Validation failed |
| 500 | Internal Server Error |

---

## Authentication

All endpoints require a valid Keycloak access token in the Authorization header:

```
Authorization: Bearer <access_token>
```

The token is automatically injected by the Axios interceptor configured in `src/lib/api.ts`.

---

## Rate Limiting

No specific rate limiting for admin endpoints (internal use only). Standard server capacity limits apply.

---

## Versioning

Current API version: v1 (implicit in base URL)

Future versions will use explicit versioning: `/api/v2/admin/`
