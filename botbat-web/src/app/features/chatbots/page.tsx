'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  Bot, Brain, FileText, Globe, MessageSquare,
  Sparkles, ArrowRight, Check, Zap, Database
} from 'lucide-react'

const capabilities = [
  {
    icon: FileText,
    title: 'Document Training',
    description: 'Upload PDFs, Word docs, and other files to train your AI on your knowledge base.',
  },
  {
    icon: Globe,
    title: 'Website Crawling',
    description: 'Automatically crawl and index your website content for AI training.',
  },
  {
    icon: Brain,
    title: 'RAG Integration',
    description: 'Retrieval Augmented Generation for accurate, context-aware responses.',
  },
  {
    icon: Zap,
    title: 'MCP Protocol',
    description: 'Model Context Protocol for tool integration and external actions.',
  },
]

const features = [
  'Natural language understanding',
  'Multi-language support',
  'Context-aware responses',
  'Document and website training',
  'Integration with workflows',
  'E-commerce product queries',
  'CDP data access',
  'Human handover triggers',
  'Conversation analytics',
  'A/B testing capabilities',
]

export default function ChatbotsPage() {
  return (
    <div className="min-h-screen pt-20">
      {/* Hero */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 mesh-bg" />
        <div className="section-container relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto text-center"
          >
            <span className="text-accent-400 font-semibold mb-4 block">AI Chatbots</span>
            <h1 className="heading-1 text-white mb-6">
              Intelligent agents that
              <br />
              <span className="gradient-text">understand your business</span>
            </h1>
            <p className="text-dark-300 text-xl mb-10">
              Build AI-powered chatbots trained on your documents and websites.
              RAG-based responses with tool integration via MCP protocol.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/signup" className="btn-primary text-lg px-8 py-4">
                Create Your First Bot
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/docs/chatbots" className="btn-secondary text-lg px-8 py-4">
                View Documentation
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-dark-900/50">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="heading-2 text-white mb-4">
              How It Works
            </h2>
            <p className="text-dark-300 text-lg max-w-2xl mx-auto">
              Train, deploy, and manage AI chatbots in minutes.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Upload Knowledge',
                description: 'Add documents, websites, or connect to your data sources.',
              },
              {
                step: '02',
                title: 'Train AI',
                description: 'Our RAG system automatically processes and indexes your content.',
              },
              {
                step: '03',
                title: 'Deploy',
                description: 'Connect to any channel and start engaging customers instantly.',
              },
            ].map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-8 text-center"
              >
                <div className="text-5xl font-bold gradient-text mb-4">{item.step}</div>
                <h3 className="text-xl font-semibold text-white mb-2">{item.title}</h3>
                <p className="text-dark-400">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="py-24">
        <div className="section-container">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="heading-2 text-white mb-6">
                Powered by
                <br />
                <span className="gradient-text">advanced AI</span>
              </h2>
              
              <div className="space-y-6">
                {capabilities.map((cap) => (
                  <div key={cap.title} className="flex gap-4">
                    <div className="w-12 h-12 rounded-xl bg-accent-500/10 flex items-center justify-center flex-shrink-0">
                      <cap.icon className="w-6 h-6 text-accent-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-1">{cap.title}</h3>
                      <p className="text-dark-400">{cap.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="glass-card p-8"
            >
              <h3 className="text-lg font-semibold text-white mb-6">All Features</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                {features.map((feature) => (
                  <div key={feature} className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-success-500 flex-shrink-0" />
                    <span className="text-dark-300 text-sm">{feature}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Architecture */}
      <section className="py-24 bg-dark-900/50">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="heading-2 text-white mb-4">
              Enterprise Architecture
            </h2>
            <p className="text-dark-300 text-lg max-w-2xl mx-auto">
              Built on a robust, scalable architecture with MCP protocol support.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass-card p-8 max-w-4xl mx-auto"
          >
            <pre className="text-xs md:text-sm text-dark-300 overflow-x-auto">
{`┌─────────────────────────────────────────────────────────────┐
│                    Botbat Platform (NestJS)                  │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐   │
│  │     AI Chatbot Management Module                      │   │
│  │  - Chatbot CRUD                                      │   │
│  │  - Intent Classification (LLM)                       │   │
│  │  - Tool Router                                       │   │
│  └──────────────────────────────────────────────────────┘   │
│                          │                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │     MCP Server Layer                                 │   │
│  │  - MCP Protocol Handler                              │   │
│  │  - Tool Registry                                     │   │
│  │  - Tool Execution Engine                             │   │
│  └──────────────────────────────────────────────────────┘   │
│         │              │              │                      │
│         ▼              ▼              ▼                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                 │
│  │ RAG Tool │  │Ecommerce │  │  CDP     │                 │
│  │ (MCP)    │  │  Tool    │  │  Tool    │                 │
│  └──────────┘  └──────────┘  └──────────┘                 │
└─────────────────────────────────────────────────────────────┘`}
            </pre>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

