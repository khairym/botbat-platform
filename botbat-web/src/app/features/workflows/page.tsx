'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  Workflow, Play, GitBranch, Clock, MessageSquare, 
  Bot, Users, Database, Webhook, Code, Mail,
  ArrowRight, Check, Zap, TestTube
} from 'lucide-react'

const nodeTypes = [
  { icon: Play, name: 'Start', color: 'bg-green-500', description: 'Entry point for workflows' },
  { icon: MessageSquare, name: 'Text Message', color: 'bg-blue-500', description: 'Send text messages' },
  { icon: GitBranch, name: 'Condition', color: 'bg-yellow-500', description: 'Branch logic' },
  { icon: Bot, name: 'AI Response', color: 'bg-purple-500', description: 'AI-powered replies' },
  { icon: Clock, name: 'Delay', color: 'bg-orange-500', description: 'Timed delays' },
  { icon: Users, name: 'Agent Handover', color: 'bg-pink-500', description: 'Transfer to agents' },
  { icon: Database, name: 'CDP Update', color: 'bg-cyan-500', description: 'Update customer data' },
  { icon: Webhook, name: 'Webhook', color: 'bg-indigo-500', description: 'External API calls' },
  { icon: Code, name: 'Code Block', color: 'bg-red-500', description: 'Custom JavaScript' },
  { icon: Mail, name: 'Send Email', color: 'bg-emerald-500', description: 'Email delivery' },
]

const features = [
  {
    icon: Workflow,
    title: 'Visual Editor',
    description: 'Drag-and-drop interface with intuitive node connections and real-time preview.',
  },
  {
    icon: GitBranch,
    title: 'Advanced Logic',
    description: 'Conditional branching, loops, subflows, and variable management.',
  },
  {
    icon: TestTube,
    title: 'Built-in Testing',
    description: 'Test workflows with simulated conversations before going live.',
  },
  {
    icon: Zap,
    title: 'Version Control',
    description: 'Draft and published versions with rollback capabilities.',
  },
]

export default function WorkflowsPage() {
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
            <span className="text-primary-400 font-semibold mb-4 block">Workflow Studio</span>
            <h1 className="heading-1 text-white mb-6">
              Automate customer journeys
              <br />
              <span className="gradient-text">without code</span>
            </h1>
            <p className="text-dark-300 text-xl mb-10">
              Build sophisticated conversational flows with our visual workflow editor.
              25+ node types, subflows, AI integration, and more.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/signup" className="btn-primary text-lg px-8 py-4">
                Start Building
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/docs/workflows" className="btn-secondary text-lg px-8 py-4">
                View Documentation
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Node Types */}
      <section className="py-24 bg-dark-900/50">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="heading-2 text-white mb-4">
              25+ Node Types
            </h2>
            <p className="text-dark-300 text-lg max-w-2xl mx-auto">
              From simple messages to complex AI logic—everything you need to build powerful automations.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {nodeTypes.map((node, index) => (
              <motion.div
                key={node.name}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                className="glass-card p-4 text-center group hover:border-primary-500/30 transition-all"
              >
                <div className={`w-12 h-12 ${node.color} rounded-xl mx-auto mb-3 flex items-center justify-center group-hover:scale-110 transition-transform`}>
                  <node.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-semibold text-white text-sm mb-1">{node.name}</h3>
                <p className="text-dark-500 text-xs">{node.description}</p>
              </motion.div>
            ))}
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center text-dark-400 mt-8"
          >
            And many more including: Image, Video, Document, Buttons, Lists, Location, Subflows, Variables, and more...
          </motion.p>
        </div>
      </section>

      {/* Features */}
      <section className="py-24">
        <div className="section-container">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="heading-2 text-white mb-6">
                Everything you need
                <br />
                <span className="gradient-text">to automate</span>
              </h2>
              
              <div className="grid sm:grid-cols-2 gap-6">
                {features.map((feature) => (
                  <div key={feature.title} className="glass-card p-5">
                    <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center mb-3">
                      <feature.icon className="w-5 h-5 text-primary-400" />
                    </div>
                    <h3 className="font-semibold text-white mb-2">{feature.title}</h3>
                    <p className="text-dark-400 text-sm">{feature.description}</p>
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
              <h3 className="text-lg font-semibold text-white mb-6">Workflow Capabilities</h3>
              <div className="space-y-4">
                {[
                  'Visual drag-and-drop workflow builder',
                  'Conditional logic with multiple branches',
                  'Variable substitution and context management',
                  'Subflow support for reusable components',
                  'Delay and scheduling nodes',
                  'AI/LLM integration for intelligent responses',
                  'Agent handover with queue management',
                  'CDP profile updates and event tracking',
                  'External webhook and API calls',
                  'Built-in testing and simulation',
                  'Version control with draft/live modes',
                  'Performance analytics and logging',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-success-500 flex-shrink-0" />
                    <span className="text-dark-300">{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  )
}

