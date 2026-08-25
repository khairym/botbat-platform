# Quickstart: Technical Support Help Center

**Feature Branch**: `005-support-center`  
**Date**: 2026-02-04

## Overview

This guide covers the implementation of a full-stack technical support system across three projects:
- **botbat-console**: Customer Help Center (ticket submission, KB browsing)
- **botbat-apis**: Backend API (support module, notifications)
- **botbat-ops**: Admin dashboard (ticket management, KB authoring, analytics)

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ (with full-text search enabled)
- Redis (for BullMQ job queues)
- AWS S3 bucket (for file attachments)
- Access to all three project repositories

## Quick Setup

### 1. Database Schema (botbat-apis)

```bash
cd botbat-apis

# Add new models to prisma/schema.prisma (see data-model.md)
# Then run migration
npx prisma migrate dev --name add-support-center

# Generate Prisma client
npx prisma generate

# Run FTS setup SQL (for knowledge base search)
npx prisma db execute --file ./prisma/migrations/support-fts-setup.sql
```

### 2. Environment Variables

**botbat-apis/.env**
```env
# S3 for attachments
AWS_S3_BUCKET=botbat-support-attachments
AWS_S3_REGION=us-east-1
AWS_ACCESS_KEY_ID=xxx
AWS_SECRET_ACCESS_KEY=xxx

# Redis for BullMQ
REDIS_HOST=localhost
REDIS_PORT=6379

# Email (Nodemailer)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=xxx
SMTP_PASS=xxx
SUPPORT_EMAIL_FROM=support@botbat.io
```

**botbat-ops/.env.local**
```env
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### 3. Start Development

```bash
# Terminal 1: Backend
cd botbat-apis
npm run start:dev

# Terminal 2: Console
cd botbat-console
npm run dev

# Terminal 3: Ops Dashboard
cd botbat-ops
npm run dev
```

## Implementation Checkpoints

### Phase 1: Core Ticket Flow (P1)

#### Backend (botbat-apis)
- [ ] Create `SupportModule` with controller/service
- [ ] Implement ticket CRUD endpoints
- [ ] Add message endpoints
- [ ] Set up S3 presigned URL generation
- [ ] Configure BullMQ notification queue
- [ ] Implement email notifications

#### Console (botbat-console)
- [ ] Create Help Center route and layout
- [ ] Build ticket submission form
- [ ] Implement My Tickets list view
- [ ] Add ticket detail with message thread
- [ ] Implement file upload with presigned URLs

#### Ops (botbat-ops)
- [ ] Create support ticket queue page
- [ ] Build ticket detail view with response form
- [ ] Add status/priority/assignment controls
- [ ] Implement internal notes

### Phase 2: Knowledge Base (P2)

#### Backend
- [ ] Create `KnowledgeBaseModule`
- [ ] Implement article CRUD endpoints
- [ ] Set up PostgreSQL full-text search
- [ ] Add category management

#### Console
- [ ] Build article search component
- [ ] Create article detail view
- [ ] Add category browser
- [ ] Implement feedback (helpful/not helpful)

#### Ops
- [ ] Create article editor with rich text
- [ ] Build category manager with drag-drop
- [ ] Add article publish/draft workflow

### Phase 3: Analytics (P3)

#### Backend
- [ ] Create analytics aggregation queries
- [ ] Implement export endpoints

#### Ops
- [ ] Build metrics dashboard
- [ ] Add trend charts
- [ ] Create agent performance view
- [ ] Implement CSV/Excel export

## Key Implementation Patterns

### Role-Based Access (Console)

```typescript
// Check if user can submit tickets
const canSubmitTicket = (user: User) => {
  return ['super-admin', 'admin', 'developer'].includes(user.membershipRole);
};

// In component
const { user } = useAuth();
if (!canSubmitTicket(user)) {
  return <KnowledgeBaseOnly />;
}
```

### MobX Store (Console)

```typescript
// src/stores/help-center.store.ts
class HelpCenterStore {
  @observable tickets: BotbatSupportTicket[] = [];
  @observable isLoading = false;

  @action async loadMyTickets() {
    this.isLoading = true;
    try {
      this.tickets = await helpCenterService.getMyTickets();
    } finally {
      this.isLoading = false;
    }
  }
}
```

### BullMQ Notification (Backend)

```typescript
// src/modules/support/support.service.ts
@Injectable()
export class SupportService {
  constructor(
    @InjectQueue('support-notifications') 
    private notificationQueue: Queue
  ) {}

  async createTicket(dto: CreateTicketDto, user: User) {
    const ticket = await this.prisma.botbatSupportTicket.create({...});
    
    // Queue notification
    await this.notificationQueue.add('ticket-created', {
      ticketId: ticket.id,
      userId: user.id,
      email: user.email,
    });
    
    return ticket;
  }
}
```

### TanStack Query (Ops)

```typescript
// src/lib/api/support.ts
export const supportKeys = {
  all: ['support'] as const,
  tickets: () => [...supportKeys.all, 'tickets'] as const,
  ticket: (id: string) => [...supportKeys.tickets(), id] as const,
};

// In component
const { data: tickets } = useQuery({
  queryKey: supportKeys.tickets(),
  queryFn: () => api.get('/admin/support/tickets'),
});
```

## Testing Checklist

### Unit Tests
- [ ] Ticket status transitions
- [ ] Role-based access control
- [ ] File validation (type, size)
- [ ] Search query parsing

### Integration Tests
- [ ] Ticket creation flow
- [ ] Message threading
- [ ] Notification delivery
- [ ] S3 upload flow

### E2E Tests
- [ ] Customer submits ticket → agent responds → customer replies
- [ ] Article creation → publish → customer search
- [ ] Ticket merge workflow

## API Quick Reference

### Customer Endpoints (Console)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/support/tickets` | List my tickets |
| POST | `/api/v1/support/tickets` | Create ticket |
| GET | `/api/v1/support/tickets/:id` | Get ticket detail |
| POST | `/api/v1/support/tickets/:id/messages` | Add message |
| GET | `/api/v1/help/articles/search?q=` | Search articles |
| GET | `/api/v1/help/categories` | List categories |

### Admin Endpoints (Ops)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/admin/support/tickets` | List all tickets |
| PATCH | `/api/v1/admin/support/tickets/:id` | Update ticket |
| POST | `/api/v1/admin/support/tickets/:id/respond` | Add response |
| POST | `/api/v1/admin/support/tickets/:id/notes` | Add internal note |
| GET | `/api/v1/admin/support/analytics/overview` | Get metrics |

## Common Issues

### Issue: Full-text search not working
**Solution**: Ensure PostgreSQL FTS trigger is created:
```sql
SELECT * FROM pg_trigger WHERE tgname = 'help_article_search_update';
```

### Issue: Notifications not sending
**Solution**: Check Redis connection and BullMQ worker:
```bash
# Check Bull Board at http://localhost:3000/admin/queues
```

### Issue: File upload fails
**Solution**: Verify S3 CORS configuration allows uploads from console domain.

## Next Steps

1. Review [data-model.md](./data-model.md) for complete schema
2. Review [contracts/](./contracts/) for full API specifications
3. Run `/speckit.tasks` to generate implementation tasks
