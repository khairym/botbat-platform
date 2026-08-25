# Research: Technical Support Help Center

**Feature Branch**: `005-support-center`  
**Date**: 2026-02-04  
**Status**: Complete

## 1. Prisma Data Model Patterns (Ticket/Message/Note Relationships)

### Decision
Use **Prisma Client Extensions** for soft delete and audit logging with a separate `BotbatSupportHistory` table.

### Rationale
- Prisma does not natively support soft deletes
- Client Extensions (replacing deprecated middleware) intercept operations cleanly
- Separate audit table allows flexible querying without bloating main tables
- JSON-Patch diffs provide complete change history

### Alternatives Considered
| Alternative | Why Rejected |
|-------------|--------------|
| Database triggers only | Less portable, harder to maintain in code |
| Prisma middleware | Deprecated in favor of Client Extensions |
| No soft deletes | Audit requirements mandate data preservation |

### Implementation Pattern
```prisma
model BotbatSupportTicket {
  id          String    @id @default(cuid())
  messages    BotbatSupportMessage[]
  notes       BotbatSupportNote[]
  deletedAt   DateTime?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}
```

---

## 2. Email Notification Architecture (BullMQ + Nodemailer)

### Decision
Use **BullMQ** with **WorkerHost processor pattern** and **Bull Board** for monitoring.

### Rationale
- BullMQ is the active successor to Bull (Bull is in maintenance mode)
- WorkerHost pattern is the NestJS 10+ recommended approach
- Bull Board provides visual monitoring for production debugging
- Dead Letter Queues handle poison jobs gracefully
- Separates notification logic from ticket business logic

### Alternatives Considered
| Alternative | Why Rejected |
|-------------|--------------|
| Synchronous email sending | Blocks request, poor UX, no retry capability |
| Bull (original) | In maintenance mode, BullMQ is the successor |
| AWS SES directly | Less control over retry logic and monitoring |
| RabbitMQ | Overkill for internal notifications, BullMQ simpler |

### Implementation Pattern
```typescript
// Separate queues for different notification types
@Processor('support-notifications')
export class SupportNotificationProcessor extends WorkerHost {
  async process(job: Job<TicketNotificationPayload>) {
    switch (job.name) {
      case 'ticket-created':
      case 'agent-responded':
      case 'status-changed':
        await this.mailerService.sendMail({...});
    }
  }
}
```

---

## 3. Knowledge Base Full-Text Search

### Decision
Use **PostgreSQL native full-text search** via raw SQL with `tsvector`/`tsquery` and GIN indexes.

### Rationale
- Prisma FTS for PostgreSQL is still in Preview (GA only for MySQL)
- PostgreSQL FTS provides ranking, stemming, and multi-column search
- GIN indexes ensure performant searches
- No external service dependency (Elasticsearch) for initial implementation
- Can upgrade to Elasticsearch later if scale demands

### Alternatives Considered
| Alternative | Why Rejected |
|-------------|--------------|
| Prisma Preview FTS | Limited features, no ranking, preview stability concerns |
| Elasticsearch | Infrastructure overhead, overkill for initial KB size |
| Algolia | External dependency, cost, not needed at current scale |
| LIKE queries | No relevance ranking, poor performance at scale |

### Implementation Pattern
```sql
-- Add search vector column with GIN index
ALTER TABLE help_article ADD COLUMN search_vector tsvector;
CREATE INDEX idx_article_search ON help_article USING GIN(search_vector);

-- Auto-update trigger
CREATE TRIGGER article_search_update BEFORE INSERT OR UPDATE ON help_article
FOR EACH ROW EXECUTE FUNCTION
  tsvector_update_trigger(search_vector, 'pg_catalog.english', title, content);

-- Search query with ranking
SELECT *, ts_rank(search_vector, query) as rank
FROM help_article, to_tsquery('english', $1) query
WHERE search_vector @@ query AND published = true
ORDER BY rank DESC LIMIT 20;
```

---

## 4. File Attachment Handling (S3 Presigned URLs)

### Decision
Use **presigned URLs** for direct S3 uploads with server-side validation before URL generation.

### Rationale
- Offloads file transfer bandwidth from API servers
- Client uploads directly to S3, reducing server load
- Presigned URLs have time-limited validity (security)
- Server validates file metadata before generating URL
- Supports large file multipart uploads if needed

### Alternatives Considered
| Alternative | Why Rejected |
|-------------|--------------|
| Server-side upload (multer) | Bandwidth bottleneck, memory pressure |
| Base64 in request body | Payload size limits, inefficient encoding |
| Third-party file service | Additional dependency, cost |

### Implementation Pattern
```typescript
// 1. Client requests upload URL with metadata
POST /support/tickets/:id/attachments/request-upload
Body: { filename: "screenshot.png", contentType: "image/png", size: 1024000 }

// 2. Server validates and returns presigned URL
Response: { uploadUrl: "https://s3...", attachmentId: "..." }

// 3. Client uploads directly to S3
PUT {uploadUrl} with file content

// 4. Client confirms upload completion
POST /support/tickets/:id/attachments/:attachmentId/confirm
```

### Validation Rules
- Allowed types: image/*, application/pdf, text/plain, application/zip
- Max size: 10MB per file, 50MB total per ticket
- URL expiration: 15 minutes

---

## 5. MobX Store Pattern (botbat-console)

### Decision
Implement **RootStore pattern** with domain-specific stores (`HelpCenterStore`) using computed values for derived state.

### Rationale
- Consistent with existing botbat-console store architecture
- RootStore enables cross-store communication if needed
- Computed values optimize re-renders for filtered lists
- Stores remain testable when injected via props
- Clear separation: Store (state) vs Service (API calls)

### Alternatives Considered
| Alternative | Why Rejected |
|-------------|--------------|
| React Query in console | Inconsistent with existing MobX patterns |
| Context-only state | Less powerful than MobX for complex state |
| Redux | Different paradigm from existing codebase |
| mobx-state-tree | Overkill, no need for snapshots/time-travel |

### Implementation Pattern
```typescript
class HelpCenterStore {
  @observable tickets: BotbatSupportTicket[] = [];
  @observable selectedTicket: BotbatSupportTicket | null = null;
  @observable articles: HelpArticle[] = [];
  @observable searchQuery = '';
  @observable isLoading = false;

  @computed get filteredArticles() {
    if (!this.searchQuery) return this.articles;
    return this.articles.filter(a => 
      a.title.toLowerCase().includes(this.searchQuery.toLowerCase())
    );
  }

  @computed get openTickets() {
    return this.tickets.filter(t => t.status !== 'CLOSED');
  }

  @action async loadMyTickets() {
    this.isLoading = true;
    this.tickets = await helpCenterService.getMyTickets();
    this.isLoading = false;
  }
}
```

---

## 6. TanStack Query Patterns (botbat-ops)

### Decision
Use **optimistic updates** with cache rollback and **hierarchical query keys** for granular invalidation.

### Rationale
- Consistent with existing botbat-ops data fetching patterns
- Optimistic updates provide instant feedback for status changes
- Hierarchical keys enable precise cache invalidation
- Cancel in-flight queries prevents race conditions
- Query key factory ensures consistency across components

### Alternatives Considered
| Alternative | Why Rejected |
|-------------|--------------|
| SWR | TanStack Query already in use in ops |
| No optimistic updates | Slower perceived performance |
| Invalidate-only (no optimistic) | Acceptable fallback but UX is slower |

### Implementation Pattern
```typescript
// Query key factory
export const supportKeys = {
  all: ['support'] as const,
  tickets: () => [...supportKeys.all, 'tickets'] as const,
  ticket: (id: string) => [...supportKeys.tickets(), id] as const,
  articles: () => [...supportKeys.all, 'articles'] as const,
  article: (id: string) => [...supportKeys.articles(), id] as const,
};

// Optimistic update for ticket status
const updateStatus = useMutation({
  mutationFn: (data: { id: string; status: TicketStatus }) => 
    api.patch(`/support/tickets/${data.id}`, { status: data.status }),
  onMutate: async ({ id, status }) => {
    await queryClient.cancelQueries({ queryKey: supportKeys.ticket(id) });
    const previous = queryClient.getQueryData(supportKeys.ticket(id));
    queryClient.setQueryData(supportKeys.ticket(id), (old) => ({ ...old, status }));
    return { previous };
  },
  onError: (err, { id }, context) => {
    queryClient.setQueryData(supportKeys.ticket(id), context?.previous);
  },
  onSettled: (data, error, { id }) => {
    queryClient.invalidateQueries({ queryKey: supportKeys.tickets() });
  },
});
```

---

## Summary

| Topic | Decision | Key Benefit |
|-------|----------|-------------|
| Data Model | Prisma Client Extensions for soft delete/audit | Clean separation, portable |
| Notifications | BullMQ + WorkerHost + Bull Board | Async, monitorable, resilient |
| Search | PostgreSQL FTS with tsvector/GIN | No external deps, ranked results |
| File Uploads | S3 presigned URLs | Scalable, offloads API bandwidth |
| Console State | MobX RootStore with computed | Consistent with existing patterns |
| Ops Data | TanStack Query optimistic updates | Fast UX, granular cache control |

All technical decisions align with existing project patterns and provide a solid foundation for implementation.
