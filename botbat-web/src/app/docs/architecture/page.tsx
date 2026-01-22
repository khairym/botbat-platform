'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowLeft, Server, Database, Shield, Zap, Globe, Cloud } from 'lucide-react'

export default function ArchitecturePage() {
  return (
    <div className="min-h-screen pt-20">
      <div className="section-container py-16">
        {/* Breadcrumb */}
        <Link href="/docs" className="inline-flex items-center text-dark-400 hover:text-white mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Documentation
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="heading-1 text-white mb-6">System Architecture</h1>
          <p className="text-dark-300 text-xl mb-12 max-w-3xl">
            Botbat is built on a modern, scalable microservices architecture designed
            for enterprise-grade reliability, security, and performance.
          </p>
        </motion.div>

        {/* Architecture Overview */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-16"
        >
          <h2 className="heading-3 text-white mb-6">Platform Overview</h2>
          <div className="glass-card p-8 overflow-x-auto">
            <pre className="text-xs md:text-sm text-dark-300">
{`┌─────────────────────────────────────────────────────────────────────────────────────┐
│                              BOTBAT PLATFORM ARCHITECTURE                            │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                      │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                           FRONTEND APPLICATIONS                              │    │
│  ├─────────────────────────────────────────────────────────────────────────────┤    │
│  │                                                                              │    │
│  │  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐         │    │
│  │  │  Botbat Console  │  │   Botbat Cart    │  │   Botbat Web     │         │    │
│  │  │   (React/Vite)   │  │   (Next.js 14)   │  │   (Next.js 14)   │         │    │
│  │  │  Admin Dashboard │  │  E-commerce App  │  │  Marketing Site  │         │    │
│  │  └──────────────────┘  └──────────────────┘  └──────────────────┘         │    │
│  │                                                                              │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                        │                                             │
│                                        ▼                                             │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                              API GATEWAY                                     │    │
│  │                          (Load Balancer / CDN)                               │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                        │                                             │
│                                        ▼                                             │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                           AUTHENTICATION                                     │    │
│  │                              (Keycloak)                                      │    │
│  │                     JWT | OAuth 2.0 | RBAC | Multi-tenant                    │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                        │                                             │
│                                        ▼                                             │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                            BACKEND SERVICES                                  │    │
│  │                              (NestJS / TS)                                   │    │
│  ├─────────────────────────────────────────────────────────────────────────────┤    │
│  │                                                                              │    │
│  │  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐│    │
│  │  │ Messaging  │ │  Workflow  │ │ AI Chatbot │ │  Campaign  │ │    CDP     ││    │
│  │  │  Module    │ │  Runtime   │ │  Module    │ │  Manager   │ │  Module    ││    │
│  │  └────────────┘ └────────────┘ └────────────┘ └────────────┘ └────────────┘│    │
│  │                                                                              │    │
│  │  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐│    │
│  │  │  Template  │ │  Billing   │ │   User     │ │ Analytics  │ │   File     ││    │
│  │  │  Engine    │ │  (Stripe)  │ │ Management │ │  Service   │ │ Management ││    │
│  │  └────────────┘ └────────────┘ └────────────┘ └────────────┘ └────────────┘│    │
│  │                                                                              │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                        │                                             │
│            ┌───────────────────────────┼───────────────────────────┐                │
│            ▼                           ▼                           ▼                │
│  ┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐          │
│  │   PostgreSQL     │      │     Redis        │      │   RabbitMQ       │          │
│  │  (Primary DB)    │      │  (Cache/Queue)   │      │ (Message Broker) │          │
│  │   via Prisma     │      │   BullMQ Jobs    │      │   RAG Service    │          │
│  └──────────────────┘      └──────────────────┘      └──────────────────┘          │
│                                                                                      │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                          EXTERNAL INTEGRATIONS                               │    │
│  ├─────────────────────────────────────────────────────────────────────────────┤    │
│  │  WhatsApp Cloud API │ Telegram API │ AWS SES │ Twilio │ Stripe │ Apache Unomi  │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                                                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘`}
            </pre>
          </div>
        </motion.section>

        {/* Core Technologies */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-16"
        >
          <h2 className="heading-3 text-white mb-6">Core Technologies</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Server,
                title: 'Backend',
                items: ['NestJS (TypeScript)', 'Prisma ORM', 'PostgreSQL', 'Redis/BullMQ'],
              },
              {
                icon: Globe,
                title: 'Frontend',
                items: ['React (Vite)', 'Next.js 14', 'Tailwind CSS', 'Framer Motion'],
              },
              {
                icon: Shield,
                title: 'Security',
                items: ['Keycloak SSO', 'JWT Bearer Auth', 'RBAC', 'Multi-tenant Isolation'],
              },
              {
                icon: Cloud,
                title: 'Cloud & Infrastructure',
                items: ['Docker/K8s', 'AWS Services', 'CDN Distribution', 'Auto-scaling'],
              },
              {
                icon: Database,
                title: 'Data Layer',
                items: ['PostgreSQL', 'Redis Cache', 'Apache Unomi CDP', 'S3 File Storage'],
              },
              {
                icon: Zap,
                title: 'Message Queues',
                items: ['RabbitMQ', 'BullMQ', 'Event-driven', 'Async Processing'],
              },
            ].map((tech) => (
              <div key={tech.title} className="glass-card p-6">
                <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center mb-4">
                  <tech.icon className="w-6 h-6 text-primary-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-3">{tech.title}</h3>
                <ul className="space-y-2">
                  {tech.items.map((item) => (
                    <li key={item} className="text-dark-400 text-sm flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary-500 rounded-full" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </motion.section>

        {/* API Response Format */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-16"
        >
          <h2 className="heading-3 text-white mb-6">API Response Format</h2>
          <div className="glass-card p-8">
            <p className="text-dark-300 mb-6">
              All API responses follow a consistent structure for easy integration:
            </p>
            <pre className="bg-dark-900 p-6 rounded-xl text-sm text-dark-300 overflow-x-auto">
{`// Standard API Response
interface APIResponse<T> {
  status: number;      // HTTP status code
  message: string;     // Localized message
  data: T;            // Response payload
}

// Example Success Response
{
  "status": 200,
  "message": "Data retrieved successfully",
  "data": {
    "id": "uuid",
    "name": "Example",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}

// Paginated Response
{
  "status": 200,
  "message": "Data retrieved successfully",
  "data": {
    "items": [...],
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10
  }
}`}
            </pre>
          </div>
        </motion.section>

        {/* Security Architecture */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-16"
        >
          <h2 className="heading-3 text-white mb-6">Security Architecture</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Authentication</h3>
              <ul className="space-y-3 text-dark-300">
                <li className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-success-500 mt-0.5 flex-shrink-0" />
                  <span>Keycloak-based SSO with JWT tokens</span>
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-success-500 mt-0.5 flex-shrink-0" />
                  <span>OAuth 2.0 / OpenID Connect flows</span>
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-success-500 mt-0.5 flex-shrink-0" />
                  <span>Refresh token rotation</span>
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-success-500 mt-0.5 flex-shrink-0" />
                  <span>Session management</span>
                </li>
              </ul>
            </div>
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Authorization</h3>
              <ul className="space-y-3 text-dark-300">
                <li className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-success-500 mt-0.5 flex-shrink-0" />
                  <span>Role-Based Access Control (RBAC)</span>
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-success-500 mt-0.5 flex-shrink-0" />
                  <span>Resource-based permissions</span>
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-success-500 mt-0.5 flex-shrink-0" />
                  <span>Organization-level isolation</span>
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-success-500 mt-0.5 flex-shrink-0" />
                  <span>Capability-based roles</span>
                </li>
              </ul>
            </div>
          </div>
        </motion.section>

        {/* Module Diagram */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <h2 className="heading-3 text-white mb-6">Backend Modules</h2>
          <div className="glass-card p-8 overflow-x-auto">
            <pre className="text-xs md:text-sm text-dark-300">
{`src/modules/
├── ai-chatbot/          # AI-powered chatbot with RAG integration
│   ├── mcp/             # Model Context Protocol server
│   └── services/        # Chatbot management services
├── analytics/           # Performance metrics and dashboards
├── billing/             # Stripe subscription management
├── campaign/            # Multi-channel marketing campaigns
├── cdp/                 # Customer Data Platform
│   ├── cdp-profiles/    # Customer profiles
│   ├── cdp-segments/    # Behavioral segments
│   └── cdp-events/      # Event tracking
├── channel/             # Channel configuration
├── channel-integration/ # Channel providers (WhatsApp, Email, SMS, etc.)
├── chat/                # Real-time messaging
├── dashboard/           # Admin dashboard data
├── file-management/     # S3 file handling
├── integrations/        # Third-party integrations
├── notifications/       # Push notifications
├── omni-workflow-runtime/  # Workflow execution engine
├── organization/        # Multi-tenant organizations
├── quota-tracking/      # Usage and quota management
├── sender-registration/ # Sender ID registration
├── template-engine/     # Message templates
├── user-management/     # User and role management
├── users/               # User profiles
├── workflow/            # Workflow builder
└── workflow-execution/  # Workflow runtime`}
            </pre>
          </div>
        </motion.section>
      </div>
    </div>
  )
}

