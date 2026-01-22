'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  Workflow, Bot, Users, Zap, 
  ShoppingCart, Headphones, BarChart3,
  ArrowRight, MessageSquare, FileText, Lock
} from 'lucide-react'

const features = [
  {
    icon: Workflow,
    title: 'Visual Workflow Studio',
    description: 'Drag-and-drop automation builder with 25+ node types. Create sophisticated customer journeys without code.',
    href: '/features/workflows',
    color: 'primary',
    highlights: ['25+ Node Types', 'Visual Editor', 'Testing & Analytics'],
  },
  {
    icon: Bot,
    title: 'AI-Powered Chatbots',
    description: 'RAG-based intelligent agents that learn from your documents and websites. MCP protocol for tool integration.',
    href: '/features/chatbots',
    color: 'accent',
    highlights: ['RAG Integration', 'Document Training', 'Multi-tool Support'],
  },
  {
    icon: Users,
    title: 'Customer Data Platform',
    description: 'Unified customer profiles, behavioral segments, event tracking, and personalization rules.',
    href: '/features/cdp',
    color: 'primary',
    highlights: ['Unified Profiles', 'Segmentation', 'Event Tracking'],
  },
  {
    icon: Zap,
    title: 'Campaign Manager',
    description: 'Multi-channel marketing campaigns with scheduling, audience targeting, and performance analytics.',
    href: '/features/campaigns',
    color: 'accent',
    highlights: ['Multi-Channel', 'A/B Testing', 'Auto-Scheduling'],
  },
  {
    icon: FileText,
    title: 'Template Engine',
    description: 'Create, manage, and deploy message templates with approval workflows and variable substitution.',
    href: '/features/templates',
    color: 'primary',
    highlights: ['Approval Workflow', 'Version Control', 'Multi-Language'],
  },
  {
    icon: Headphones,
    title: 'Contact Center',
    description: 'Live agent handover, queue management, and real-time collaboration for customer support.',
    href: '/features/contact-center',
    color: 'accent',
    highlights: ['Live Chat', 'Agent Routing', 'Queue Management'],
  },
  {
    icon: ShoppingCart,
    title: 'E-commerce Integration',
    description: 'AI-powered commerce platform with catalog management, CDP integration, and chatbot builder.',
    href: '/features/ecommerce',
    color: 'primary',
    highlights: ['Catalog Management', 'CDP Sync', 'AI Assistants'],
  },
  {
    icon: BarChart3,
    title: 'Analytics & Insights',
    description: 'Real-time dashboards, performance metrics, and actionable insights across all channels.',
    href: '/features/analytics',
    color: 'accent',
    highlights: ['Real-time Data', 'Custom Reports', 'Trend Analysis'],
  },
]

export default function Features() {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 mesh-bg opacity-50" />
      
      <div className="section-container relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-primary-400 font-semibold mb-4 block">Platform Features</span>
          <h2 className="heading-2 text-white mb-4">
            Everything you need to
            <br />
            <span className="gradient-text">engage at scale</span>
          </h2>
          <p className="text-dark-300 text-lg max-w-2xl mx-auto">
            A complete suite of tools for customer communication, automation, 
            and intelligence—all in one enterprise-grade platform.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
            >
              <Link href={feature.href} className="block h-full">
                <div className="feature-card h-full flex flex-col">
                  <div className={`w-12 h-12 rounded-xl mb-4 flex items-center justify-center ${
                    feature.color === 'primary' 
                      ? 'bg-primary-500/10 group-hover:bg-primary-500/20' 
                      : 'bg-accent-500/10 group-hover:bg-accent-500/20'
                  } transition-colors`}>
                    <feature.icon className={`w-6 h-6 ${
                      feature.color === 'primary' ? 'text-primary-400' : 'text-accent-400'
                    }`} />
                  </div>
                  
                  <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-primary-300 transition-colors">
                    {feature.title}
                  </h3>
                  
                  <p className="text-dark-400 text-sm mb-4 flex-1">
                    {feature.description}
                  </p>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    {feature.highlights.map((highlight) => (
                      <span 
                        key={highlight}
                        className="text-xs px-2 py-1 rounded-full bg-dark-800 text-dark-300"
                      >
                        {highlight}
                      </span>
                    ))}
                  </div>
                  
                  <div className="flex items-center text-primary-400 text-sm font-medium group-hover:text-primary-300 transition-colors">
                    Learn more
                    <ArrowRight className="ml-1 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

