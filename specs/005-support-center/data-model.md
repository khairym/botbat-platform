# Data Model: Technical Support Help Center

**Feature Branch**: `005-support-center`  
**Date**: 2026-02-04  
**Database**: PostgreSQL via Prisma ORM

## Entity Relationship Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           SUPPORT TICKET DOMAIN                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Organization ◄───────┐                                                      │
│       │               │                                                      │
│       │ 1:N           │ 1:N                                                  │
│       ▼               │                                                      │
│  ┌─────────────────────────────────────┐                                    │
│  │      BotbatSupportTicket            │                                    │
│  │  ─────────────────────────────────  │                                    │
│  │  id, subject, description, status,  │                                    │
│  │  priority, category, organizationId,│◄────── BotbatSupportTicketFollower │
│  │  submitterId, assignedAgentId,      │        (N:M with User)             │
│  │  conversationId (optional)          │                                    │
│  └─────────────────────────────────────┘                                    │
│       │           │           │                                              │
│       │ 1:N       │ 1:N       │ 1:N                                          │
│       ▼           ▼           ▼                                              │
│  ┌─────────┐ ┌─────────┐ ┌─────────────┐                                    │
│  │ Message │ │  Note   │ │  History    │                                    │
│  │(public) │ │(internal│ │ (audit log) │                                    │
│  └─────────┘ └─────────┘ └─────────────┘                                    │
│       │                                                                      │
│       │ 1:N                                                                  │
│       ▼                                                                      │
│  ┌─────────────┐                                                            │
│  │ Attachment  │                                                            │
│  └─────────────┘                                                            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                          KNOWLEDGE BASE DOMAIN                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────┐      1:N      ┌─────────────────────┐                  │
│  │  HelpCategory   │◄──────────────│    HelpArticle      │                  │
│  │  ─────────────  │               │  ─────────────────  │                  │
│  │  id, name,      │               │  id, title, content,│                  │
│  │  description,   │               │  categoryId, tags,  │                  │
│  │  icon, order    │               │  status, viewCount, │                  │
│  └─────────────────┘               │  helpfulCount,      │                  │
│                                    │  searchVector       │                  │
│                                    └─────────────────────┘                  │
│                                             │                                │
│                                             │ 1:N                            │
│                                             ▼                                │
│                                    ┌─────────────────────┐                  │
│                                    │ HelpArticleFeedback │                  │
│                                    └─────────────────────┘                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Prisma Schema

### Enums

```prisma
enum BotbatSupportTicketStatus {
  OPEN
  IN_PROGRESS
  PENDING_CUSTOMER
  RESOLVED
  CLOSED
  MERGED
}

enum BotbatSupportTicketPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
  CRITICAL
}

enum BotbatSupportTicketCategory {
  BILLING_PAYMENTS
  TECHNICAL_ISSUE
  BUG_REPORT
  FEATURE_REQUEST
  ACCOUNT_ACCESS
  INTEGRATION_HELP
  API_DEVELOPER
  GENERAL_INQUIRY
  PERFORMANCE_ISSUES
  SECURITY_CONCERN
  DATA_PRIVACY
  ONBOARDING_HELP
  TRAINING_REQUEST
  COMPLIANCE
  FEEDBACK
}

enum HelpArticleStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}
```

### Support Ticket Entities

```prisma
model BotbatSupportTicket {
  id                String                       @id @default(cuid())
  ticketNumber      String                       @unique // Human-readable: BST-000001
  subject           String                       @db.VarChar(255)
  description       String                       @db.Text
  status            BotbatSupportTicketStatus    @default(OPEN)
  priority          BotbatSupportTicketPriority  @default(MEDIUM)
  category          BotbatSupportTicketCategory
  
  // Relationships
  organizationId    String
  organization      Organization                 @relation(fields: [organizationId], references: [id])
  submitterId       String                       // User who created the ticket
  submitter         User                         @relation("TicketSubmitter", fields: [submitterId], references: [id])
  assignedAgentId   String?                      // Botbat support agent (ops user)
  conversationId    String?                      // Optional link to existing conversation
  mergedIntoId      String?                      // If merged, points to target ticket
  mergedInto        BotbatSupportTicket?         @relation("TicketMerge", fields: [mergedIntoId], references: [id])
  mergedTickets     BotbatSupportTicket[]        @relation("TicketMerge")
  
  // Related entities
  messages          BotbatSupportMessage[]
  notes             BotbatSupportNote[]
  history           BotbatSupportHistory[]
  followers         BotbatSupportTicketFollower[]
  
  // Timestamps
  createdAt         DateTime                     @default(now())
  updatedAt         DateTime                     @updatedAt
  firstResponseAt   DateTime?
  resolvedAt        DateTime?
  closedAt          DateTime?
  deletedAt         DateTime?                    // Soft delete
  
  @@index([organizationId])
  @@index([submitterId])
  @@index([status])
  @@index([category])
  @@index([assignedAgentId])
  @@index([createdAt])
  @@map("botbat_support_ticket")
}

model BotbatSupportMessage {
  id                String                @id @default(cuid())
  content           String                @db.Text
  isFromAgent       Boolean               @default(false) // true = Botbat agent, false = customer
  
  // Relationships
  ticketId          String
  ticket            BotbatSupportTicket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  authorId          String                // User ID (customer or ops agent)
  attachments       BotbatSupportAttachment[]
  
  // Timestamps
  createdAt         DateTime              @default(now())
  updatedAt         DateTime              @updatedAt
  deletedAt         DateTime?             // Soft delete
  
  @@index([ticketId])
  @@index([authorId])
  @@map("botbat_support_message")
}

model BotbatSupportNote {
  id                String                @id @default(cuid())
  content           String                @db.Text
  
  // Relationships
  ticketId          String
  ticket            BotbatSupportTicket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  authorId          String                // Ops agent who created the note
  
  // Timestamps
  createdAt         DateTime              @default(now())
  updatedAt         DateTime              @updatedAt
  deletedAt         DateTime?             // Soft delete
  
  @@index([ticketId])
  @@map("botbat_support_note")
}

model BotbatSupportHistory {
  id                String                @id @default(cuid())
  action            String                // e.g., "status_changed", "assigned", "message_added"
  actorId           String                // User who performed the action
  actorType         String                // "customer" or "agent"
  oldValue          Json?                 // Previous state
  newValue          Json?                 // New state
  metadata          Json?                 // Additional context
  
  // Relationships
  ticketId          String
  ticket            BotbatSupportTicket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  
  // Timestamps
  createdAt         DateTime              @default(now())
  
  @@index([ticketId])
  @@index([actorId])
  @@index([action])
  @@map("botbat_support_history")
}

model BotbatSupportAttachment {
  id                String                @id @default(cuid())
  filename          String                @db.VarChar(255)
  originalFilename  String                @db.VarChar(255)
  contentType       String                @db.VarChar(100)
  size              Int                   // Size in bytes
  s3Key             String                // S3 object key
  s3Bucket          String                // S3 bucket name
  
  // Relationships
  messageId         String
  message           BotbatSupportMessage  @relation(fields: [messageId], references: [id], onDelete: Cascade)
  uploadedById      String
  
  // Timestamps
  createdAt         DateTime              @default(now())
  deletedAt         DateTime?             // Soft delete
  
  @@index([messageId])
  @@map("botbat_support_attachment")
}

model BotbatSupportTicketFollower {
  id                String                @id @default(cuid())
  
  // Relationships
  ticketId          String
  ticket            BotbatSupportTicket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  userId            String
  
  // Timestamps
  createdAt         DateTime              @default(now())
  
  @@unique([ticketId, userId])
  @@index([userId])
  @@map("botbat_support_ticket_follower")
}
```

### Knowledge Base Entities

```prisma
model HelpCategory {
  id                String                @id @default(cuid())
  name              String                @db.VarChar(100)
  slug              String                @unique @db.VarChar(100)
  description       String?               @db.Text
  icon              String?               @db.VarChar(50) // Icon name for UI
  displayOrder      Int                   @default(0)
  
  // Relationships
  articles          HelpArticle[]
  parentId          String?               // For nested categories (optional)
  parent            HelpCategory?         @relation("CategoryHierarchy", fields: [parentId], references: [id])
  children          HelpCategory[]        @relation("CategoryHierarchy")
  
  // Timestamps
  createdAt         DateTime              @default(now())
  updatedAt         DateTime              @updatedAt
  deletedAt         DateTime?             // Soft delete
  
  @@index([slug])
  @@index([displayOrder])
  @@map("help_category")
}

model HelpArticle {
  id                String                @id @default(cuid())
  title             String                @db.VarChar(255)
  slug              String                @unique @db.VarChar(255)
  content           String                @db.Text // Rich text (HTML or Markdown)
  excerpt           String?               @db.VarChar(500) // Short summary
  status            HelpArticleStatus     @default(DRAFT)
  tags              String[]              // Array of tags for filtering
  
  // Search
  searchVector      Unsupported("tsvector")? // PostgreSQL full-text search
  
  // Metrics
  viewCount         Int                   @default(0)
  helpfulCount      Int                   @default(0)
  notHelpfulCount   Int                   @default(0)
  
  // Relationships
  categoryId        String
  category          HelpCategory          @relation(fields: [categoryId], references: [id])
  authorId          String                // Ops user who created
  lastEditedById    String?               // Ops user who last edited
  feedback          HelpArticleFeedback[]
  
  // Timestamps
  createdAt         DateTime              @default(now())
  updatedAt         DateTime              @updatedAt
  publishedAt       DateTime?
  deletedAt         DateTime?             // Soft delete
  
  @@index([categoryId])
  @@index([status])
  @@index([slug])
  @@map("help_article")
}

model HelpArticleFeedback {
  id                String                @id @default(cuid())
  isHelpful         Boolean
  comment           String?               @db.Text // Optional feedback text
  
  // Relationships
  articleId         String
  article           HelpArticle           @relation(fields: [articleId], references: [id], onDelete: Cascade)
  userId            String?               // Optional - can be anonymous
  sessionId         String?               // For anonymous tracking
  
  // Timestamps
  createdAt         DateTime              @default(now())
  
  @@index([articleId])
  @@map("help_article_feedback")
}
```

## State Transitions

### Ticket Status Flow

```
                    ┌──────────────┐
                    │     OPEN     │ ◄── Initial state on creation
                    └──────────────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
              ▼            ▼            ▼
       ┌────────────┐ ┌──────────┐ ┌─────────┐
       │IN_PROGRESS │ │ RESOLVED │ │ MERGED  │
       └────────────┘ └──────────┘ └─────────┘
              │            │            │
              ▼            │            │
    ┌──────────────────┐   │            │
    │PENDING_CUSTOMER  │   │            │
    └──────────────────┘   │            │
              │            │            │
              └────────────┼────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │    CLOSED    │ ◄── Terminal state
                    └──────────────┘
```

### Valid Transitions

| From | To | Trigger |
|------|-----|---------|
| OPEN | IN_PROGRESS | Agent starts working |
| OPEN | RESOLVED | Agent resolves directly |
| OPEN | MERGED | Agent merges ticket |
| IN_PROGRESS | PENDING_CUSTOMER | Agent requests info |
| IN_PROGRESS | RESOLVED | Agent resolves |
| PENDING_CUSTOMER | IN_PROGRESS | Customer responds |
| PENDING_CUSTOMER | CLOSED | Auto-close after timeout |
| RESOLVED | CLOSED | Customer confirms or timeout |
| RESOLVED | IN_PROGRESS | Customer reopens |
| Any (except CLOSED/MERGED) | CLOSED | Manual close |

### Article Status Flow

```
  ┌─────────┐     publish      ┌───────────┐     archive     ┌──────────┐
  │  DRAFT  │ ───────────────► │ PUBLISHED │ ──────────────► │ ARCHIVED │
  └─────────┘                  └───────────┘                 └──────────┘
       ▲                             │                            │
       │         unpublish           │         restore            │
       └─────────────────────────────┘◄───────────────────────────┘
```

## Validation Rules

### BotbatSupportTicket
- `subject`: Required, 5-255 characters
- `description`: Required, 10-10000 characters
- `category`: Required, must be valid enum value
- `priority`: Optional, defaults to MEDIUM
- `submitterId`: Must have role super-admin, admin, or developer

### BotbatSupportMessage
- `content`: Required, 1-50000 characters
- `attachments`: Max 5 per message

### BotbatSupportAttachment
- `size`: Max 10MB per file
- `contentType`: Whitelist: image/*, application/pdf, text/plain, application/zip
- Total attachments per ticket: Max 50MB

### HelpArticle
- `title`: Required, 5-255 characters
- `content`: Required, 50-100000 characters
- `slug`: Auto-generated from title, must be unique
- `tags`: Max 10 tags, each 2-50 characters

### HelpCategory
- `name`: Required, 2-100 characters
- `slug`: Auto-generated from name, must be unique
- `displayOrder`: Non-negative integer

## Indexes and Performance

### Critical Indexes (defined in schema)
- `botbat_support_ticket`: organizationId, submitterId, status, category, assignedAgentId, createdAt
- `botbat_support_message`: ticketId, authorId
- `botbat_support_history`: ticketId, actorId, action
- `help_article`: categoryId, status, slug + GIN index on searchVector

### Full-Text Search Setup
```sql
-- Create GIN index for full-text search
CREATE INDEX idx_help_article_search ON help_article USING GIN(search_vector);

-- Trigger to auto-update search vector
CREATE OR REPLACE FUNCTION help_article_search_trigger() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', COALESCE(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.excerpt, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.content, '')), 'C');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

CREATE TRIGGER help_article_search_update
  BEFORE INSERT OR UPDATE ON help_article
  FOR EACH ROW EXECUTE FUNCTION help_article_search_trigger();
```

## Migration Notes

1. **Ticket Number Generation**: Use database sequence for `ticketNumber` (BST-000001 format)
2. **Search Vector**: Add as Unsupported type in Prisma, manage via raw SQL migration
3. **Soft Delete Extension**: Implement via Prisma Client Extension in application code
4. **Existing Data**: No migration of existing Ticket data - BotbatSupportTicket is completely new
