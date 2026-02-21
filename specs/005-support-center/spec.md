# Feature Specification: Technical Support Help Center

**Feature Branch**: `005-support-center`  
**Created**: 2026-02-03  
**Status**: Draft  
**Input**: User description: "Implement a technical support system for the platform in full stack manner end to end. Customers can open support tickets in the botbat-console and botbat-apis projects through a module called Help Center or Support Center. Implement it end to end and make sure that we implement the other side of it in the fullstack project botbat-ops."

## Overview

A comprehensive technical support system that enables customers to seek help through a unified Help Center interface in the customer console (botbat-console), with backend support via botbat-apis, and administrative management capabilities in the operations dashboard (botbat-ops). The system introduces a new `BotbatSupportTicket` data model (separate from the existing conversational Tickets) to handle platform technical support, along with a customer-facing Help Center experience with knowledge base, self-service options, and streamlined ticket submission.

## Clarifications

### Session 2026-02-04

- Q: Should platform support tickets use the existing Ticket model or a separate model? → A: Create new `BotbatSupportTicket` model - completely separate from existing Ticket model with its own tables/relations. The existing Ticket model is for conversational support within customer organizations.
- Q: Who within an organization can submit and view support tickets? → A: Only users with organization membership roles of super-admin, admin, or developer can submit and view support tickets. Other membership roles (e.g., agent, viewer) do not have access to ticket submission or viewing features, but can browse the knowledge base.
- Q: What categories should be available for support tickets? → A: Extensive predefined categories: Billing & Payments, Technical Issue, Bug Report, Feature Request, Account & Access, Integration Help, API & Developer, General Inquiry, Performance Issues, Security Concern, Data & Privacy, Onboarding Help, Training Request, Compliance, Feedback.
- Q: Should Botbat support agents in botbat-ops have scoped or full visibility of tickets? → A: All Botbat support agents can view and respond to tickets from any organization. No scoping or assignment restrictions.
- Q: Who should receive email notifications for ticket updates? → A: The ticket submitter receives notifications by default. Other organization members with appropriate roles (super-admin, admin, developer) can opt-in to follow specific tickets and receive notifications.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Customer Submits Support Ticket (Priority: P1)

As an admin, super admin, or developer using the botbat platform, I want to submit a support ticket when I encounter an issue so that I can get help from the Botbat support team.

**Why this priority**: Core functionality that enables customers to request help - without this, the entire support system has no purpose.

**Independent Test**: Can be fully tested by an admin/super admin/developer logging into the console, navigating to Help Center, filling out a ticket form, and receiving confirmation. Delivers immediate value by connecting customers with support.

**Acceptance Scenarios**:

1. **Given** a logged-in user with admin, super admin, or developer role, **When** they navigate to Help Center and click "Submit a Ticket", **Then** they see a ticket submission form with fields for subject, category, priority, and description.

2. **Given** a logged-in user without admin/super admin/developer role, **When** they navigate to Help Center, **Then** they can browse knowledge base articles but do not see the "Submit a Ticket" or "My Tickets" options.

3. **Given** an authorized user filling out the ticket form, **When** they complete all required fields and submit, **Then** the ticket is created, they see a confirmation with ticket number, and receive an email notification.

4. **Given** an authorized user submitting a ticket, **When** they attach files (screenshots, logs), **Then** the attachments are uploaded and associated with the ticket.

5. **Given** an authorized user with an existing conversation, **When** they submit a ticket from within that conversation context, **Then** the ticket is automatically linked to the conversation for support agent reference.

---

### User Story 2 - Customer Views and Tracks Their Tickets (Priority: P1)

As a customer, I want to view all my submitted tickets and their status so that I can track the progress of my support requests.

**Why this priority**: Essential companion to ticket submission - customers must be able to track their requests to have confidence in the support system.

**Independent Test**: Can be tested by a customer viewing their ticket history, seeing status updates, and filtering/sorting tickets.

**Acceptance Scenarios**:

1. **Given** a customer with previously submitted tickets, **When** they navigate to "My Tickets" in the Help Center, **Then** they see a list of all their tickets with status, priority, and last updated date.

2. **Given** a customer viewing their ticket list, **When** they click on a specific ticket, **Then** they see the full ticket details including all messages, notes, and attachments.

3. **Given** a customer viewing a ticket detail, **When** a support agent has responded, **Then** the customer sees the response and can reply to continue the conversation.

4. **Given** a customer with many tickets, **When** they use filters (by status, date range, category), **Then** the list updates to show only matching tickets.

---

### User Story 3 - Support Agent Manages Tickets (Priority: P1)

As a support agent using botbat-ops, I want to view, respond to, and manage customer tickets so that I can provide timely support.

**Why this priority**: Without agent-side management, tickets cannot be resolved - this completes the support loop.

**Independent Test**: Can be tested by a support agent logging into ops dashboard, viewing ticket queue, responding to a ticket, and updating its status.

**Acceptance Scenarios**:

1. **Given** a support agent logged into botbat-ops, **When** they navigate to Support section, **Then** they see a queue of all tickets across organizations with filtering options.

2. **Given** a support agent viewing the ticket queue, **When** they click on a ticket, **Then** they see full ticket details including customer information, conversation history (if linked), and ticket history.

3. **Given** a support agent viewing a ticket, **When** they write a response and click send, **Then** the response is added to the ticket and the customer is notified.

4. **Given** a support agent, **When** they update ticket status (In Progress, Pending Customer, Resolved, Closed), **Then** the status is saved and reflected in the customer's view.

5. **Given** a support agent, **When** they assign a ticket to themselves or another agent, **Then** the assignment is recorded and the assignee is notified.

---

### User Story 4 - Customer Searches Knowledge Base (Priority: P2)

As a customer, I want to search a knowledge base of help articles before submitting a ticket so that I can find answers to common questions quickly.

**Why this priority**: Self-service reduces support load and provides faster resolution for customers with common questions.

**Independent Test**: Can be tested by a customer searching for help articles, viewing article content, and marking articles as helpful.

**Acceptance Scenarios**:

1. **Given** a customer on the Help Center page, **When** they enter a search query, **Then** they see a list of relevant help articles ranked by relevance.

2. **Given** a customer viewing search results, **When** they click on an article, **Then** they see the full article content with formatting, images, and related articles.

3. **Given** a customer reading an article, **When** they click "Was this helpful?" (Yes/No), **Then** their feedback is recorded to improve article quality.

4. **Given** a customer who didn't find a solution in the knowledge base, **When** they click "Still need help?", **Then** they are taken to the ticket submission form with their search query pre-filled.

---

### User Story 5 - Admin Manages Knowledge Base (Priority: P2)

As a support administrator in botbat-ops, I want to create, edit, and organize help articles so that customers can find answers to common questions.

**Why this priority**: Knowledge base content must exist for customers to benefit from self-service; requires admin tooling.

**Independent Test**: Can be tested by an admin creating articles, organizing them into categories, and publishing them to the customer-facing knowledge base.

**Acceptance Scenarios**:

1. **Given** a support admin in botbat-ops, **When** they navigate to Knowledge Base section, **Then** they see a list of all articles with status (draft/published), category, and view count.

2. **Given** a support admin, **When** they click "Create Article", **Then** they see a rich text editor with fields for title, category, tags, and content.

3. **Given** a support admin editing an article, **When** they save as draft, **Then** the article is saved but not visible to customers.

4. **Given** a support admin, **When** they publish an article, **Then** it becomes searchable and visible in the customer Help Center.

5. **Given** a support admin, **When** they manage categories, **Then** they can create, rename, reorder, and delete categories for organizing articles.

---

### User Story 6 - Support Analytics Dashboard (Priority: P3)

As a support manager, I want to view analytics about support performance so that I can identify trends and improve support quality.

**Why this priority**: Analytics are important for optimization but the core support system must function first.

**Independent Test**: Can be tested by a manager viewing the analytics dashboard with metrics, charts, and exportable reports.

**Acceptance Scenarios**:

1. **Given** a support manager in botbat-ops, **When** they navigate to Support Analytics, **Then** they see key metrics: total tickets, average response time, resolution rate, and customer satisfaction.

2. **Given** a support manager viewing analytics, **When** they filter by date range, **Then** all metrics and charts update to reflect the selected period.

3. **Given** a support manager, **When** they view ticket trends, **Then** they see charts showing ticket volume over time, by category, and by priority.

4. **Given** a support manager, **When** they view agent performance, **Then** they see metrics per agent including tickets handled, average response time, and resolution rate.

---

### Edge Cases

- What happens when a customer submits a ticket while their organization's subscription is expired? The ticket should still be accepted to allow communication about billing issues.
- How does the system handle very large file attachments? Files exceeding the size limit (10MB per file, 50MB total per ticket) are rejected with a clear error message.
- What happens when a customer tries to view a ticket that has been merged with another? They are redirected to the merged ticket with an explanation.
- How does the system handle ticket submission when the API is temporarily unavailable? The form shows an error message and allows retry; draft is saved locally.
- What happens if a support agent tries to respond to a ticket that was just closed by the customer? The agent is notified and can reopen if needed.
- How does search handle queries with no results? Display "No articles found" with suggestions and a prominent "Submit a Ticket" option.

## Requirements *(mandatory)*

### Functional Requirements

**Customer Console (botbat-console) - Help Center Module**

- **FR-001**: System MUST provide a Help Center accessible from the main navigation sidebar.
- **FR-001a**: System MUST restrict ticket submission and viewing to users with organization membership roles of super-admin, admin, or developer only. Users with other membership roles (e.g., agent, viewer) can browse the knowledge base but cannot submit or view tickets.
- **FR-002**: System MUST display a search bar prominently on the Help Center landing page.
- **FR-003**: System MUST show categorized help article navigation (browse by category).
- **FR-004**: System MUST provide a "Submit a Ticket" call-to-action visible from any Help Center page.
- **FR-005**: Ticket submission form MUST include fields: subject (required), category (required), priority (optional, defaults to Medium), description (required), and file attachments (optional).
- **FR-005a**: System MUST provide the following predefined ticket categories: Billing & Payments, Technical Issue, Bug Report, Feature Request, Account & Access, Integration Help, API & Developer, General Inquiry, Performance Issues, Security Concern, Data & Privacy, Onboarding Help, Training Request, Compliance, Feedback.
- **FR-006**: System MUST display a "My Tickets" section showing all tickets submitted by the current user.
- **FR-007**: System MUST allow customers to add replies to open tickets.
- **FR-008**: System MUST show ticket status with clear visual indicators (Open, In Progress, Pending Customer Response, Resolved, Closed).
- **FR-009**: System MUST send email notifications to the ticket submitter for: ticket created, agent responded, status changed.
- **FR-009a**: System MUST allow authorized users (super-admin, admin, developer) to follow/unfollow specific tickets to receive notifications.
- **FR-009b**: System MUST send email notifications to all followers of a ticket when: agent responds, status changes.
- **FR-010**: System MUST support file attachments up to 10MB per file and 50MB total per ticket.

**Backend APIs (botbat-apis) - Support Endpoints**

- **FR-011**: API MUST provide endpoints for ticket CRUD operations scoped to the customer's organization.
- **FR-012**: API MUST provide endpoints for knowledge base article retrieval and search.
- **FR-013**: API MUST provide full-text search capability for knowledge base articles.
- **FR-014**: API MUST track article view counts and helpfulness ratings.
- **FR-015**: API MUST support file upload and storage for ticket attachments.
- **FR-016**: API MUST send notification events for ticket lifecycle changes (for email/push notifications).
- **FR-017**: API MUST log all ticket activities in ticket history for audit purposes.

**Operations Dashboard (botbat-ops) - Support Management**

- **FR-018**: System MUST provide a support ticket queue showing all tickets across all organizations. All Botbat support agents have full visibility and can respond to any ticket regardless of organization.
- **FR-019**: System MUST allow filtering tickets by: status, priority, category, organization, assigned agent, date range.
- **FR-020**: System MUST allow support agents to respond to tickets with rich text formatting.
- **FR-021**: System MUST allow agents to update ticket status, priority, and category.
- **FR-022**: System MUST allow agents to assign tickets to themselves or other agents.
- **FR-023**: System MUST allow agents to add internal notes (not visible to customers).
- **FR-024**: System MUST provide a knowledge base article editor with rich text formatting.
- **FR-025**: System MUST allow organizing articles into categories with drag-and-drop reordering.
- **FR-026**: System MUST support article drafts before publishing.
- **FR-027**: System MUST provide support analytics dashboard with key performance metrics.
- **FR-028**: System MUST allow exporting ticket data and analytics reports.

### Key Entities

- **BotbatSupportTicket**: A platform technical support request submitted by a customer to Botbat's support team. Completely separate from the existing conversational Ticket model. Contains subject, description, status, priority, category, and is associated with a customer, organization, and optionally a conversation reference. Tracks creation time, updates, and resolution. This model handles platform-level support (billing issues, feature requests, technical problems with Botbat itself).

- **BotbatSupportMessage**: A message within a support ticket thread. Can be from customer or Botbat support agent. Contains content, author, timestamp, and attachment references.

- **BotbatSupportNote**: An internal note on a support ticket visible only to Botbat support agents (in botbat-ops). Used for internal collaboration and documentation.

- **BotbatSupportHistory**: Audit log of all changes to a support ticket including status changes, assignments, and edits.

- **HelpArticle**: A knowledge base article for platform documentation. Contains title, content (rich text), category, tags, and tracks view count and helpfulness ratings. Has draft/published status. Organization-agnostic (global to all Botbat customers).

- **HelpCategory**: A grouping for help articles. Contains name, description, icon, and display order.

- **BotbatSupportAttachment**: A file attached to a support ticket or message. Contains file metadata (name, size, type) and storage reference.

- **BotbatSupportTicketFollower**: A user who has opted-in to follow a specific ticket. Links a user to a ticket and enables them to receive notifications for ticket updates. Only users with super-admin, admin, or developer roles can follow tickets.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Customers can submit a support ticket and receive confirmation within 5 seconds of submission.
- **SC-002**: Customers can find relevant help articles through search with results displayed within 2 seconds.
- **SC-003**: Support agents can view and respond to tickets with full context (customer info, conversation history) in a single view.
- **SC-004**: 80% of customers attempting to submit a ticket successfully complete the submission on first attempt.
- **SC-005**: Average time for a support agent to send first response is trackable and displayed in analytics.
- **SC-006**: Knowledge base articles can be created, edited, and published by admins without technical assistance.
- **SC-007**: System supports at least 100 concurrent users browsing Help Center without performance degradation.
- **SC-008**: All ticket actions (create, update, respond, close) are logged and auditable.
- **SC-009**: Customers can track their ticket status in real-time without needing to contact support for updates.
- **SC-010**: Support managers can generate performance reports covering ticket volume, resolution times, and agent productivity.

## Assumptions

- A new `BotbatSupportTicket` model will be created, completely separate from the existing conversational Tickets module (which serves organization-level customer support). The existing Tickets module remains unchanged.
- The existing support issues interface in botbat-ops provides UI/UX patterns that can be adapted for managing BotbatSupportTickets.
- Keycloak authentication is available and consistent across all three applications.
- Email notification infrastructure exists or can be integrated via existing patterns.
- File storage infrastructure (S3 or equivalent) is available for ticket attachments.
- The knowledge base will be organization-agnostic (global articles) initially, with potential for organization-specific articles in the future.
- Support agents will have a specific role/permission in botbat-ops that grants access to the support management features.
- BotbatSupportTicket is for platform-level support (Botbat helping customers), while the existing Ticket is for conversational support (customer organizations helping their end-users).

## Out of Scope

- Real-time chat/live support (separate feature)
- AI-powered ticket auto-response or chatbot integration
- SLA management and automated escalation
- Multi-language support for knowledge base articles
- Customer satisfaction surveys (CSAT) after ticket resolution
- Integration with third-party helpdesk systems (Zendesk, Freshdesk, etc.)
- Mobile app support (focus is on web console)
