'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  BookOpen, Code, Workflow, Bot, Users, 
  Zap, FileText, Shield, Server, Database,
  MessageCircle, ArrowRight
} from 'lucide-react'

const sections = [
  {
    title: 'Getting Started',
    description: 'Learn the basics of the Botbat platform',
    icon: BookOpen,
    links: [
      { name: 'Platform Overview', href: '/docs/overview' },
      { name: 'Quick Start Guide', href: '/docs/quickstart' },
      { name: 'Authentication', href: '/docs/authentication' },
    ],
  },
  {
    title: 'API Reference',
    description: 'Complete API documentation',
    icon: Code,
    links: [
      { name: 'API Overview', href: '/docs/api' },
      { name: 'REST Endpoints', href: '/docs/api/endpoints' },
      { name: 'Response Formats', href: '/docs/api/responses' },
    ],
  },
  {
    title: 'Messaging Channels',
    description: 'Channel integration guides',
    icon: MessageCircle,
    links: [
      { name: 'WhatsApp Cloud API', href: '/docs/channels/whatsapp' },
      { name: 'Email (SES)', href: '/docs/channels/email' },
      { name: 'Web Chat Widget', href: '/docs/channels/webchat' },
    ],
  },
  {
    title: 'Workflow Studio',
    description: 'Build automation workflows',
    icon: Workflow,
    links: [
      { name: 'Workflow Concepts', href: '/docs/workflows' },
      { name: 'Node Types', href: '/docs/workflows/nodes' },
      { name: 'Testing Workflows', href: '/docs/workflows/testing' },
    ],
  },
  {
    title: 'AI Chatbots',
    description: 'RAG-based intelligent agents',
    icon: Bot,
    links: [
      { name: 'Chatbot Overview', href: '/docs/chatbots' },
      { name: 'RAG Integration', href: '/docs/chatbots/rag' },
      { name: 'MCP Protocol', href: '/docs/chatbots/mcp' },
    ],
  },
  {
    title: 'Customer Data Platform',
    description: 'Customer profiles and segmentation',
    icon: Users,
    links: [
      { name: 'CDP Overview', href: '/docs/cdp' },
      { name: 'Profiles', href: '/docs/cdp/profiles' },
      { name: 'Segments', href: '/docs/cdp/segments' },
    ],
  },
  {
    title: 'Campaigns',
    description: 'Multi-channel marketing',
    icon: Zap,
    links: [
      { name: 'Campaign Management', href: '/docs/campaigns' },
      { name: 'Audience Targeting', href: '/docs/campaigns/audiences' },
      { name: 'Analytics', href: '/docs/campaigns/analytics' },
    ],
  },
  {
    title: 'Templates',
    description: 'Message template management',
    icon: FileText,
    links: [
      { name: 'Template Engine', href: '/docs/templates' },
      { name: 'Approval Workflow', href: '/docs/templates/approval' },
      { name: 'Variables', href: '/docs/templates/variables' },
    ],
  },
  {
    title: 'Security',
    description: 'Authentication and authorization',
    icon: Shield,
    links: [
      { name: 'Keycloak Integration', href: '/docs/security/keycloak' },
      { name: 'RBAC', href: '/docs/security/rbac' },
      { name: 'API Security', href: '/docs/security/api' },
    ],
  },
  {
    title: 'System Architecture',
    description: 'Platform architecture and design',
    icon: Server,
    links: [
      { name: 'Architecture Overview', href: '/docs/architecture' },
      { name: 'Database Schema', href: '/docs/architecture/database' },
      { name: 'Deployment', href: '/docs/architecture/deployment' },
    ],
  },
]

export default function DocsPage() {
  return (
    <div className="min-h-screen pt-20">
      {/* Hero */}
      <section className="py-16 relative overflow-hidden border-b border-dark-800">
        <div className="absolute inset-0 mesh-bg opacity-50" />
        <div className="section-container relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl"
          >
            <h1 className="heading-1 text-white mb-4">
              Documentation
            </h1>
            <p className="text-dark-300 text-xl mb-8">
              Everything you need to build with Botbat. From quick start guides
              to detailed API references and system architecture.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/docs/quickstart" className="btn-primary">
                Quick Start Guide
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/docs/api" className="btn-secondary">
                API Reference
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Sections Grid */}
      <section className="py-16">
        <div className="section-container">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sections.map((section, index) => (
              <motion.div
                key={section.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
                className="glass-card p-6 group hover:border-primary-500/30 transition-all"
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center group-hover:bg-primary-500/20 transition-colors">
                    <section.icon className="w-6 h-6 text-primary-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-1">{section.title}</h3>
                    <p className="text-dark-400 text-sm">{section.description}</p>
                  </div>
                </div>
                <ul className="space-y-2 pl-16">
                  {section.links.map((link) => (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        className="text-dark-300 hover:text-primary-400 text-sm transition-colors flex items-center gap-2"
                      >
                        <span className="w-1 h-1 bg-dark-500 rounded-full" />
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

