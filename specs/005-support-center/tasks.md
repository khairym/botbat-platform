# Tasks: Technical Support Help Center

**Input**: Design documents from `/specs/005-support-center/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

This feature spans three projects:
- **botbat-apis**: `botbat-apis/src/`, `botbat-apis/prisma/`
- **botbat-console**: `botbat-console/src/`
- **botbat-ops**: `botbat-ops/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization, database schema, and shared configuration

- [ ] T001 Add BotbatSupportTicket enums to `botbat-apis/prisma/schema.prisma` (BotbatSupportTicketStatus, BotbatSupportTicketPriority, BotbatSupportTicketCategory, HelpArticleStatus)
- [ ] T002 Add BotbatSupportTicket model to `botbat-apis/prisma/schema.prisma` with all fields and relations per data-model.md
- [ ] T003 [P] Add BotbatSupportMessage model to `botbat-apis/prisma/schema.prisma`
- [ ] T004 [P] Add BotbatSupportNote model to `botbat-apis/prisma/schema.prisma`
- [ ] T005 [P] Add BotbatSupportHistory model to `botbat-apis/prisma/schema.prisma`
- [ ] T006 [P] Add BotbatSupportAttachment model to `botbat-apis/prisma/schema.prisma`
- [ ] T007 [P] Add BotbatSupportTicketFollower model to `botbat-apis/prisma/schema.prisma`
- [ ] T008 [P] Add HelpCategory model to `botbat-apis/prisma/schema.prisma`
- [ ] T009 [P] Add HelpArticle model to `botbat-apis/prisma/schema.prisma` (including searchVector as Unsupported type)
- [ ] T010 [P] Add HelpArticleFeedback model to `botbat-apis/prisma/schema.prisma`
- [ ] T011 Run Prisma migration: `npx prisma migrate dev --name add-support-center`
- [ ] T012 Create SQL migration for full-text search setup in `botbat-apis/prisma/migrations/` (GIN index, tsvector trigger per data-model.md)
- [ ] T013 Create ticket number sequence function in database migration (BST-000001 format)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core backend modules, DTOs, and services that ALL user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Backend Module Structure

- [ ] T014 Create Support module scaffold in `botbat-apis/src/modules/support/support.module.ts`
- [ ] T015 [P] Create Knowledge Base module scaffold in `botbat-apis/src/modules/knowledge-base/knowledge-base.module.ts`
- [ ] T016 [P] Create support types/interfaces in `botbat-apis/src/modules/support/types/index.ts`
- [ ] T017 [P] Create knowledge-base types/interfaces in `botbat-apis/src/modules/knowledge-base/types/index.ts`

### DTOs for Support Tickets

- [ ] T018 [P] Create CreateTicketDto in `botbat-apis/src/modules/support/dto/create-ticket.dto.ts`
- [ ] T019 [P] Create UpdateTicketDto in `botbat-apis/src/modules/support/dto/update-ticket.dto.ts`
- [ ] T020 [P] Create CreateMessageDto in `botbat-apis/src/modules/support/dto/create-message.dto.ts`
- [ ] T021 [P] Create CreateNoteDto in `botbat-apis/src/modules/support/dto/create-note.dto.ts`
- [ ] T022 [P] Create TicketFilterDto in `botbat-apis/src/modules/support/dto/ticket-filter.dto.ts`
- [ ] T023 [P] Create AttachmentUploadDto in `botbat-apis/src/modules/support/dto/attachment-upload.dto.ts`

### DTOs for Knowledge Base

- [ ] T024 [P] Create CreateArticleDto in `botbat-apis/src/modules/knowledge-base/dto/create-article.dto.ts`
- [ ] T025 [P] Create UpdateArticleDto in `botbat-apis/src/modules/knowledge-base/dto/update-article.dto.ts`
- [ ] T026 [P] Create CreateCategoryDto in `botbat-apis/src/modules/knowledge-base/dto/create-category.dto.ts`
- [ ] T027 [P] Create ArticleSearchDto in `botbat-apis/src/modules/knowledge-base/dto/article-search.dto.ts`
- [ ] T028 [P] Create ArticleFeedbackDto in `botbat-apis/src/modules/knowledge-base/dto/article-feedback.dto.ts`

### Core Services

- [ ] T029 Create SupportService with Prisma injection in `botbat-apis/src/modules/support/support.service.ts` (empty methods for ticket CRUD)
- [ ] T030 [P] Create KnowledgeBaseService in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts` (empty methods for article CRUD)
- [ ] T031 [P] Create SupportHistoryService for audit logging in `botbat-apis/src/modules/support/support-history.service.ts`

### Notification Infrastructure

- [ ] T032 Create BullMQ notification queue configuration in `botbat-apis/src/modules/support/queues/support-notifications.queue.ts`
- [ ] T033 Create NotificationProcessor (WorkerHost pattern) in `botbat-apis/src/modules/support/processors/notification.processor.ts`
- [ ] T034 Create email templates for ticket notifications in `botbat-apis/src/modules/support/templates/` (ticket-created, agent-responded, status-changed)

### S3 Attachment Infrastructure

- [ ] T035 Create AttachmentService for S3 presigned URLs in `botbat-apis/src/modules/support/attachment.service.ts`

### Frontend Service Layer (Console)

- [ ] T036 Create HelpCenterService API client in `botbat-console/src/services/help-center.service.ts`
- [ ] T037 [P] Create HelpCenterStore (MobX) in `botbat-console/src/stores/help-center.store.ts`

### Admin API Client (Ops)

- [ ] T038 Create support API client in `botbat-ops/src/lib/api/support.ts` with TanStack Query key factory
- [ ] T039 [P] Create knowledge-base API client in `botbat-ops/src/lib/api/knowledge-base.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Customer Submits Support Ticket (Priority: P1) 🎯 MVP

**Goal**: Enable customers (admin/super-admin/developer roles) to submit support tickets through Help Center

**Independent Test**: A user with admin role can navigate to Help Center, fill out ticket form, submit, and see confirmation with ticket number

### Backend Implementation (US1)

- [ ] T040 [US1] Implement createTicket method in `botbat-apis/src/modules/support/support.service.ts` (with ticket number generation, history logging)
- [ ] T041 [US1] Implement getTicketById method in `botbat-apis/src/modules/support/support.service.ts`
- [ ] T042 [US1] Implement createMessage method in `botbat-apis/src/modules/support/support.service.ts` (for initial description as first message)
- [ ] T043 [US1] Add role validation guard for ticket submission (super-admin, admin, developer only) in `botbat-apis/src/modules/support/guards/ticket-access.guard.ts`
- [ ] T044 [US1] Create SupportController with POST /support/tickets endpoint in `botbat-apis/src/modules/support/support.controller.ts`
- [ ] T045 [US1] Add POST /support/tickets/:id/attachments/request-upload endpoint for presigned URLs in `botbat-apis/src/modules/support/support.controller.ts`
- [ ] T046 [US1] Implement email notification on ticket creation in NotificationProcessor in `botbat-apis/src/modules/support/processors/notification.processor.ts`
- [ ] T047 [US1] Register Support module in AppModule in `botbat-apis/src/app.module.ts`

### Frontend Implementation (US1)

- [ ] T048 [US1] Add Help Center route to sidebar navigation in `botbat-console/src/router/routes.ts`
- [ ] T049 [US1] Create Help Center landing page in `botbat-console/src/pages/help-center/index.tsx`
- [ ] T050 [US1] Create role-based access check component (hide ticket features for non-authorized roles) in `botbat-console/src/components/help-center/RoleGate.tsx`
- [ ] T051 [US1] Create TicketForm component in `botbat-console/src/components/help-center/TicketForm.tsx` (subject, category, priority, description fields)
- [ ] T052 [US1] Create ticket submission page in `botbat-console/src/pages/help-center/tickets/new.tsx`
- [ ] T053 [US1] Create FileUploader component for attachments in `botbat-console/src/components/help-center/FileUploader.tsx` (with presigned URL upload)
- [ ] T054 [US1] Create TicketConfirmation component in `botbat-console/src/components/help-center/TicketConfirmation.tsx` (shows ticket number after submission)
- [ ] T055 [US1] Implement createTicket action in HelpCenterStore in `botbat-console/src/stores/help-center.store.ts`

**Checkpoint**: User Story 1 complete - customers can submit tickets and receive confirmation

---

## Phase 4: User Story 2 - Customer Views and Tracks Tickets (Priority: P1)

**Goal**: Enable customers to view their submitted tickets, see status updates, filter/sort, and add replies

**Independent Test**: A user can view "My Tickets" list, click on a ticket, see messages, and add a reply

### Backend Implementation (US2)

- [ ] T056 [US2] Implement getMyTickets method (with pagination, filtering) in `botbat-apis/src/modules/support/support.service.ts`
- [ ] T057 [US2] Implement getTicketMessages method in `botbat-apis/src/modules/support/support.service.ts`
- [ ] T058 [US2] Implement addCustomerMessage method (reply to ticket) in `botbat-apis/src/modules/support/support.service.ts`
- [ ] T059 [US2] Add GET /support/tickets endpoint in `botbat-apis/src/modules/support/support.controller.ts`
- [ ] T060 [US2] Add GET /support/tickets/:id endpoint in `botbat-apis/src/modules/support/support.controller.ts`
- [ ] T061 [US2] Add GET /support/tickets/:id/messages endpoint in `botbat-apis/src/modules/support/support.controller.ts`
- [ ] T062 [US2] Add POST /support/tickets/:id/messages endpoint in `botbat-apis/src/modules/support/support.controller.ts`
- [ ] T063 [US2] Implement ticket follow/unfollow endpoints (POST/DELETE /support/tickets/:id/followers) in `botbat-apis/src/modules/support/support.controller.ts`

### Frontend Implementation (US2)

- [ ] T064 [US2] Create TicketList component in `botbat-console/src/components/help-center/TicketList.tsx` (with status badges, filters)
- [ ] T065 [US2] Create TicketFilters component in `botbat-console/src/components/help-center/TicketFilters.tsx` (status, category, date range)
- [ ] T066 [US2] Create My Tickets page in `botbat-console/src/pages/help-center/tickets/index.tsx`
- [ ] T067 [US2] Create TicketDetail component in `botbat-console/src/components/help-center/TicketDetail.tsx` (header, status, messages)
- [ ] T068 [US2] Create MessageThread component in `botbat-console/src/components/help-center/MessageThread.tsx`
- [ ] T069 [US2] Create ReplyForm component in `botbat-console/src/components/help-center/ReplyForm.tsx`
- [ ] T070 [US2] Create ticket detail page in `botbat-console/src/pages/help-center/tickets/[id].tsx`
- [ ] T071 [US2] Create FollowButton component in `botbat-console/src/components/help-center/FollowButton.tsx`
- [ ] T072 [US2] Implement loadMyTickets, loadTicketDetail, addReply actions in HelpCenterStore in `botbat-console/src/stores/help-center.store.ts`

**Checkpoint**: User Story 2 complete - customers can view and track their tickets

---

## Phase 5: User Story 3 - Support Agent Manages Tickets (Priority: P1)

**Goal**: Enable Botbat support agents in botbat-ops to view all tickets, respond, update status, and add internal notes

**Independent Test**: A support agent can view ticket queue, open a ticket, send response, update status, and add internal note

### Backend Implementation (US3) - Admin Endpoints

- [ ] T073 [US3] Create AdminSupportController in `botbat-apis/src/modules/support/admin-support.controller.ts`
- [ ] T074 [US3] Implement getAllTickets method (cross-org, with filters) in `botbat-apis/src/modules/support/support.service.ts`
- [ ] T075 [US3] Implement updateTicket method (status, priority, category) in `botbat-apis/src/modules/support/support.service.ts`
- [ ] T076 [US3] Implement assignTicket method in `botbat-apis/src/modules/support/support.service.ts`
- [ ] T077 [US3] Implement addAgentResponse method in `botbat-apis/src/modules/support/support.service.ts`
- [ ] T078 [US3] Implement addInternalNote method in `botbat-apis/src/modules/support/support.service.ts`
- [ ] T079 [US3] Add GET /admin/support/tickets endpoint in `botbat-apis/src/modules/support/admin-support.controller.ts`
- [ ] T080 [US3] Add GET /admin/support/tickets/:id endpoint in `botbat-apis/src/modules/support/admin-support.controller.ts`
- [ ] T081 [US3] Add PATCH /admin/support/tickets/:id endpoint in `botbat-apis/src/modules/support/admin-support.controller.ts`
- [ ] T082 [US3] Add POST /admin/support/tickets/:id/respond endpoint in `botbat-apis/src/modules/support/admin-support.controller.ts`
- [ ] T083 [US3] Add POST /admin/support/tickets/:id/assign endpoint in `botbat-apis/src/modules/support/admin-support.controller.ts`
- [ ] T084 [US3] Add GET/POST /admin/support/tickets/:id/notes endpoints in `botbat-apis/src/modules/support/admin-support.controller.ts`
- [ ] T085 [US3] Implement email notification on agent response in NotificationProcessor

### Frontend Implementation (US3) - Ops Dashboard

- [ ] T086 [US3] Create TicketQueue component in `botbat-ops/src/components/support/TicketQueue.tsx`
- [ ] T087 [US3] Create TicketQueueFilters component in `botbat-ops/src/components/support/TicketQueueFilters.tsx` (status, priority, org, agent, date)
- [ ] T088 [US3] Create support tickets list page in `botbat-ops/src/app/support/tickets/page.tsx`
- [ ] T089 [US3] Create TicketDetailView component in `botbat-ops/src/components/support/TicketDetailView.tsx` (customer info, org info, messages, history)
- [ ] T090 [US3] Create TicketResponseForm component in `botbat-ops/src/components/support/TicketResponseForm.tsx` (rich text editor)
- [ ] T091 [US3] Create TicketStatusSelect component in `botbat-ops/src/components/support/TicketStatusSelect.tsx`
- [ ] T092 [US3] Create TicketAssignment component in `botbat-ops/src/components/support/TicketAssignment.tsx`
- [ ] T093 [US3] Create InternalNotes component in `botbat-ops/src/components/support/InternalNotes.tsx`
- [ ] T094 [US3] Create ticket detail page in `botbat-ops/src/app/support/tickets/[id]/page.tsx`
- [ ] T095 [US3] Add TanStack Query hooks for ticket operations in `botbat-ops/src/lib/api/support.ts` (useTickets, useTicket, useUpdateTicket, useRespondToTicket)

**Checkpoint**: User Story 3 complete - support agents can manage tickets end-to-end

---

## Phase 6: User Story 4 - Customer Searches Knowledge Base (Priority: P2)

**Goal**: Enable all customers to search and browse help articles, provide feedback

**Independent Test**: A user can search for articles, view article content, and mark as helpful/not helpful

### Backend Implementation (US4)

- [ ] T096 [US4] Implement searchArticles method (PostgreSQL FTS with ts_rank) in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T097 [US4] Implement getPublishedArticles method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T098 [US4] Implement getArticleBySlug method (increment view count) in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T099 [US4] Implement getCategories method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T100 [US4] Implement submitFeedback method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T101 [US4] Implement getPopularArticles method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T102 [US4] Create KnowledgeBaseController in `botbat-apis/src/modules/knowledge-base/knowledge-base.controller.ts`
- [ ] T103 [US4] Add GET /help/articles/search endpoint in `botbat-apis/src/modules/knowledge-base/knowledge-base.controller.ts`
- [ ] T104 [US4] Add GET /help/articles endpoint in `botbat-apis/src/modules/knowledge-base/knowledge-base.controller.ts`
- [ ] T105 [US4] Add GET /help/articles/:slug endpoint in `botbat-apis/src/modules/knowledge-base/knowledge-base.controller.ts`
- [ ] T106 [US4] Add GET /help/categories endpoint in `botbat-apis/src/modules/knowledge-base/knowledge-base.controller.ts`
- [ ] T107 [US4] Add POST /help/articles/:id/feedback endpoint in `botbat-apis/src/modules/knowledge-base/knowledge-base.controller.ts`
- [ ] T108 [US4] Add GET /help/popular endpoint in `botbat-apis/src/modules/knowledge-base/knowledge-base.controller.ts`
- [ ] T109 [US4] Register KnowledgeBase module in AppModule in `botbat-apis/src/app.module.ts`

### Frontend Implementation (US4)

- [ ] T110 [US4] Create ArticleSearch component in `botbat-console/src/components/help-center/ArticleSearch.tsx`
- [ ] T111 [US4] Create ArticleSearchResults component in `botbat-console/src/components/help-center/ArticleSearchResults.tsx`
- [ ] T112 [US4] Create CategoryBrowser component in `botbat-console/src/components/help-center/CategoryBrowser.tsx`
- [ ] T113 [US4] Create ArticleCard component in `botbat-console/src/components/help-center/ArticleCard.tsx`
- [ ] T114 [US4] Create ArticleView component in `botbat-console/src/components/help-center/ArticleView.tsx` (with related articles)
- [ ] T115 [US4] Create ArticleFeedback component in `botbat-console/src/components/help-center/ArticleFeedback.tsx` (helpful yes/no buttons)
- [ ] T116 [US4] Create articles browse page in `botbat-console/src/pages/help-center/articles/index.tsx`
- [ ] T117 [US4] Create article detail page in `botbat-console/src/pages/help-center/articles/[slug].tsx`
- [ ] T118 [US4] Update Help Center landing page with search and categories in `botbat-console/src/pages/help-center/index.tsx`
- [ ] T119 [US4] Create "Still need help?" CTA linking to ticket form (with search query pre-fill) in `botbat-console/src/components/help-center/StillNeedHelp.tsx`
- [ ] T120 [US4] Add article-related actions to HelpCenterStore in `botbat-console/src/stores/help-center.store.ts`

**Checkpoint**: User Story 4 complete - customers can search and browse knowledge base

---

## Phase 7: User Story 5 - Admin Manages Knowledge Base (Priority: P2)

**Goal**: Enable support admins in botbat-ops to create, edit, organize, and publish help articles

**Independent Test**: An admin can create a draft article, edit it, organize into categories, and publish to make it visible in console

### Backend Implementation (US5) - Admin KB Endpoints

- [ ] T121 [US5] Create AdminKnowledgeBaseController in `botbat-apis/src/modules/knowledge-base/admin-knowledge-base.controller.ts`
- [ ] T122 [US5] Implement createArticle method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T123 [US5] Implement updateArticle method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T124 [US5] Implement deleteArticle method (soft delete) in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T125 [US5] Implement publishArticle method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T126 [US5] Implement unpublishArticle method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T127 [US5] Implement createCategory method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T128 [US5] Implement updateCategory method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T129 [US5] Implement deleteCategory method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T130 [US5] Implement reorderCategories method in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T131 [US5] Add admin KB CRUD endpoints in `botbat-apis/src/modules/knowledge-base/admin-knowledge-base.controller.ts`

### Frontend Implementation (US5) - Ops Dashboard

- [ ] T132 [US5] Create ArticleList component in `botbat-ops/src/components/support/ArticleList.tsx` (with status, category, view count)
- [ ] T133 [US5] Create ArticleEditor component in `botbat-ops/src/components/support/ArticleEditor.tsx` (rich text with TipTap or similar)
- [ ] T134 [US5] Create articles list page in `botbat-ops/src/app/support/articles/page.tsx`
- [ ] T135 [US5] Create article create page in `botbat-ops/src/app/support/articles/new/page.tsx`
- [ ] T136 [US5] Create article edit page in `botbat-ops/src/app/support/articles/[id]/page.tsx`
- [ ] T137 [US5] Create CategoryManager component in `botbat-ops/src/components/support/CategoryManager.tsx` (with drag-and-drop reorder)
- [ ] T138 [US5] Create categories management page in `botbat-ops/src/app/support/categories/page.tsx`
- [ ] T139 [US5] Add TanStack Query hooks for KB operations in `botbat-ops/src/lib/api/knowledge-base.ts`

**Checkpoint**: User Story 5 complete - admins can manage knowledge base content

---

## Phase 8: User Story 6 - Support Analytics Dashboard (Priority: P3)

**Goal**: Enable support managers to view performance metrics, trends, and export reports

**Independent Test**: A manager can view analytics dashboard with metrics, filter by date range, view charts, and export report

### Backend Implementation (US6)

- [ ] T140 [US6] Implement getAnalyticsOverview method in `botbat-apis/src/modules/support/analytics.service.ts`
- [ ] T141 [US6] Implement getTicketTrends method in `botbat-apis/src/modules/support/analytics.service.ts`
- [ ] T142 [US6] Implement getAgentPerformance method in `botbat-apis/src/modules/support/analytics.service.ts`
- [ ] T143 [US6] Implement exportAnalytics method (CSV/XLSX generation) in `botbat-apis/src/modules/support/analytics.service.ts`
- [ ] T144 [US6] Create AnalyticsController in `botbat-apis/src/modules/support/analytics.controller.ts`
- [ ] T145 [US6] Add GET /admin/support/analytics/overview endpoint in `botbat-apis/src/modules/support/analytics.controller.ts`
- [ ] T146 [US6] Add GET /admin/support/analytics/trends endpoint in `botbat-apis/src/modules/support/analytics.controller.ts`
- [ ] T147 [US6] Add GET /admin/support/analytics/agents endpoint in `botbat-apis/src/modules/support/analytics.controller.ts`
- [ ] T148 [US6] Add GET /admin/support/analytics/export endpoint in `botbat-apis/src/modules/support/analytics.controller.ts`

### Frontend Implementation (US6) - Ops Dashboard

- [ ] T149 [US6] Create SupportMetrics component in `botbat-ops/src/components/support/SupportMetrics.tsx` (cards with key metrics)
- [ ] T150 [US6] Create TicketTrendsChart component in `botbat-ops/src/components/support/TicketTrendsChart.tsx`
- [ ] T151 [US6] Create CategoryBreakdownChart component in `botbat-ops/src/components/support/CategoryBreakdownChart.tsx`
- [ ] T152 [US6] Create AgentPerformanceTable component in `botbat-ops/src/components/support/AgentPerformanceTable.tsx`
- [ ] T153 [US6] Create DateRangeFilter component in `botbat-ops/src/components/support/DateRangeFilter.tsx`
- [ ] T154 [US6] Create ExportButton component in `botbat-ops/src/components/support/ExportButton.tsx`
- [ ] T155 [US6] Create analytics page in `botbat-ops/src/app/support/analytics/page.tsx`
- [ ] T156 [US6] Add TanStack Query hooks for analytics in `botbat-ops/src/lib/api/support.ts`

**Checkpoint**: User Story 6 complete - managers can view analytics and export reports

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

### Ticket Merge Feature

- [ ] T157 [P] Implement mergeTickets method in `botbat-apis/src/modules/support/support.service.ts`
- [ ] T158 [P] Add POST /admin/support/tickets/:id/merge endpoint in `botbat-apis/src/modules/support/admin-support.controller.ts`
- [ ] T159 Create TicketMergeDialog component in `botbat-ops/src/components/support/TicketMergeDialog.tsx`

### Navigation & Sidebar Updates

- [ ] T160 [P] Add Support section to ops sidebar in `botbat-ops/src/components/layout/sidebar.tsx` (Tickets, Articles, Categories, Analytics)
- [ ] T161 [P] Update console sidebar with Help Center link in `botbat-console/src/components/layout/Sidebar.tsx`

### Error Handling & Edge Cases

- [ ] T162 Handle expired subscription ticket submission (allow for billing issues) in `botbat-apis/src/modules/support/guards/ticket-access.guard.ts`
- [ ] T163 [P] Handle merged ticket redirect in ticket detail views (both console and ops)
- [ ] T164 [P] Add local draft saving for ticket form in `botbat-console/src/components/help-center/TicketForm.tsx`

### Performance & Caching

- [ ] T165 [P] Add caching for published articles in `botbat-apis/src/modules/knowledge-base/knowledge-base.service.ts`
- [ ] T166 [P] Add pagination to all list endpoints

### Final Validation

- [ ] T167 Run quickstart.md validation checklist
- [ ] T168 Verify all API contracts match implementation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies - can start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 (migration must complete first) - BLOCKS all user stories
- **Phases 3-8 (User Stories)**: All depend on Phase 2 completion
  - US1 (Submit Ticket) → US2 (View/Track) have logical dependency
  - US3 (Agent Management) can start in parallel with US1/US2
  - US4 (KB Search) and US5 (KB Admin) can start in parallel
  - US6 (Analytics) can start after US3 (needs ticket data)
- **Phase 9 (Polish)**: Can start after primary user stories complete

### User Story Dependencies

| Story | Priority | Dependencies | Can Parallel With |
|-------|----------|--------------|-------------------|
| US1 (Submit) | P1 | Phase 2 | US3, US4, US5 |
| US2 (View/Track) | P1 | US1 (uses same models) | US3, US4, US5 |
| US3 (Agent Manage) | P1 | Phase 2 | US1, US2, US4, US5 |
| US4 (KB Search) | P2 | Phase 2 | US1, US2, US3, US5 |
| US5 (KB Admin) | P2 | Phase 2 | US1, US2, US3, US4 |
| US6 (Analytics) | P3 | US3 (needs tickets) | None recommended |

### Parallel Opportunities

**Within Phase 2 (Foundational)**:
- All DTOs can be created in parallel
- Module scaffolds can be created in parallel
- Service shells can be created in parallel

**Cross-User Story**:
- Console team: US1 → US2 → US4 (customer-facing flow)
- Ops team: US3 → US5 → US6 (admin flow)
- Backend: Can work ahead on all services

---

## Parallel Example: Phase 2 DTOs

```bash
# Launch all DTO tasks in parallel:
Task: "Create CreateTicketDto in botbat-apis/src/modules/support/dto/create-ticket.dto.ts"
Task: "Create UpdateTicketDto in botbat-apis/src/modules/support/dto/update-ticket.dto.ts"
Task: "Create CreateMessageDto in botbat-apis/src/modules/support/dto/create-message.dto.ts"
Task: "Create CreateArticleDto in botbat-apis/src/modules/knowledge-base/dto/create-article.dto.ts"
# ... all T018-T028 can run together
```

## Parallel Example: User Story 1 Models

```bash
# Backend and frontend can work in parallel:
# Backend team:
Task: "Implement createTicket method in support.service.ts"
Task: "Create SupportController with POST /support/tickets endpoint"

# Frontend team (can start with mocks):
Task: "Create TicketForm component in botbat-console"
Task: "Create ticket submission page in botbat-console"
```

---

## Implementation Strategy

### MVP First (User Stories 1-3 Only)

1. Complete Phase 1: Setup (database schema)
2. Complete Phase 2: Foundational (modules, DTOs, services)
3. Complete Phase 3: US1 - Customer can submit tickets
4. Complete Phase 4: US2 - Customer can view/track tickets
5. Complete Phase 5: US3 - Agent can manage tickets
6. **STOP and VALIDATE**: Full ticket lifecycle works end-to-end
7. Deploy MVP

### Incremental Delivery

1. MVP (US1-3) → Basic ticketing functional
2. Add US4-5 → Knowledge base functional
3. Add US6 → Analytics available
4. Polish → Production-ready

### Team Split Strategy

**Backend Developer**:
- Phase 1-2 (all backend setup)
- US1-3 backend (ticket APIs)
- US4-6 backend (KB + analytics APIs)

**Console Developer**:
- US1 frontend (submit ticket)
- US2 frontend (view/track tickets)
- US4 frontend (KB search)

**Ops Developer**:
- US3 frontend (ticket management)
- US5 frontend (KB admin)
- US6 frontend (analytics)

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [Story] label maps task to specific user story for traceability
- All Prisma models in Phase 1 before migration
- Backend endpoints before frontend components (or use mocks)
- Notification processor can be enhanced incrementally
- S3 presigned URLs require AWS credentials configured
