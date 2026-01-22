'use client'

import { motion } from 'framer-motion'
import { 
  Play, GitBranch, Clock, MessageSquare, 
  Bot, Users, Database, Webhook, ArrowRight
} from 'lucide-react'
import Link from 'next/link'

const nodeTypes = [
  { icon: Play, name: 'Start', color: 'bg-green-500' },
  { icon: MessageSquare, name: 'Message', color: 'bg-blue-500' },
  { icon: GitBranch, name: 'Condition', color: 'bg-yellow-500' },
  { icon: Bot, name: 'AI Response', color: 'bg-purple-500' },
  { icon: Clock, name: 'Delay', color: 'bg-orange-500' },
  { icon: Users, name: 'Agent', color: 'bg-pink-500' },
  { icon: Database, name: 'CDP Update', color: 'bg-cyan-500' },
  { icon: Webhook, name: 'Webhook', color: 'bg-indigo-500' },
]

export default function Workflow() {
  return (
    <section className="py-24 relative overflow-hidden bg-dark-900/50">
      <div className="section-container">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Content */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <span className="text-accent-400 font-semibold mb-4 block">Workflow Studio</span>
            <h2 className="heading-2 text-white mb-6">
              Build powerful automations
              <br />
              <span className="gradient-text">visually</span>
            </h2>
            <p className="text-dark-300 text-lg mb-8">
              Our drag-and-drop workflow studio lets you create sophisticated 
              customer journeys with 25+ node types. No coding required.
            </p>

            {/* Node Types Preview */}
            <div className="grid grid-cols-4 gap-3 mb-8">
              {nodeTypes.map((node, index) => (
                <motion.div
                  key={node.name}
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="glass-card p-3 text-center hover:border-primary-500/30 transition-all cursor-pointer"
                >
                  <div className={`w-8 h-8 ${node.color} rounded-lg mx-auto mb-2 flex items-center justify-center`}>
                    <node.icon className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs text-dark-400">{node.name}</span>
                </motion.div>
              ))}
            </div>

            <div className="flex flex-wrap gap-6 mb-8 text-sm">
              <div className="flex items-center gap-2 text-dark-300">
                <div className="w-5 h-5 rounded-full bg-success-500/20 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-success-500" />
                </div>
                25+ Node Types
              </div>
              <div className="flex items-center gap-2 text-dark-300">
                <div className="w-5 h-5 rounded-full bg-success-500/20 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-success-500" />
                </div>
                Subflow Support
              </div>
              <div className="flex items-center gap-2 text-dark-300">
                <div className="w-5 h-5 rounded-full bg-success-500/20 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-success-500" />
                </div>
                Built-in Testing
              </div>
            </div>

            <Link href="/features/workflows" className="btn-primary inline-flex">
              Explore Workflow Studio
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
          </motion.div>

          {/* Visual */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            <div className="glass-card p-6 glow-primary">
              {/* Mock Workflow Editor */}
              <div className="aspect-square bg-dark-900 rounded-xl overflow-hidden relative">
                {/* Grid Background */}
                <div className="absolute inset-0 grid-pattern opacity-50" />
                
                {/* Nodes */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 }}
                  className="absolute top-8 left-1/2 -translate-x-1/2 w-32 h-12 bg-green-500/20 border border-green-500/50 rounded-lg flex items-center justify-center"
                >
                  <Play className="w-5 h-5 text-green-400 mr-2" />
                  <span className="text-green-400 text-sm font-medium">Start</span>
                </motion.div>

                {/* Connection Line */}
                <svg className="absolute top-20 left-1/2 -translate-x-1/2 w-1 h-12" viewBox="0 0 2 48">
                  <motion.line
                    x1="1" y1="0" x2="1" y2="48"
                    stroke="rgba(139, 92, 246, 0.5)"
                    strokeWidth="2"
                    initial={{ pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3, duration: 0.5 }}
                  />
                </svg>

                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.4 }}
                  className="absolute top-32 left-1/2 -translate-x-1/2 w-40 h-16 bg-blue-500/20 border border-blue-500/50 rounded-lg flex flex-col items-center justify-center"
                >
                  <MessageSquare className="w-5 h-5 text-blue-400 mb-1" />
                  <span className="text-blue-400 text-sm font-medium">Send Message</span>
                </motion.div>

                {/* Branch Lines */}
                <svg className="absolute top-48 left-1/2 -translate-x-1/2 w-48 h-12" viewBox="0 0 192 48">
                  <motion.path
                    d="M 96 0 L 96 24 L 32 24 L 32 48"
                    stroke="rgba(139, 92, 246, 0.5)"
                    strokeWidth="2"
                    fill="none"
                    initial={{ pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5, duration: 0.5 }}
                  />
                  <motion.path
                    d="M 96 0 L 96 24 L 160 24 L 160 48"
                    stroke="rgba(139, 92, 246, 0.5)"
                    strokeWidth="2"
                    fill="none"
                    initial={{ pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5, duration: 0.5 }}
                  />
                </svg>

                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.6 }}
                  className="absolute top-60 left-1/4 -translate-x-1/2 w-32 h-12 bg-purple-500/20 border border-purple-500/50 rounded-lg flex items-center justify-center"
                >
                  <Bot className="w-5 h-5 text-purple-400 mr-2" />
                  <span className="text-purple-400 text-sm font-medium">AI</span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.6 }}
                  className="absolute top-60 left-3/4 -translate-x-1/2 w-32 h-12 bg-pink-500/20 border border-pink-500/50 rounded-lg flex items-center justify-center"
                >
                  <Users className="w-5 h-5 text-pink-400 mr-2" />
                  <span className="text-pink-400 text-sm font-medium">Agent</span>
                </motion.div>
              </div>
            </div>

            {/* Decorative */}
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary-500/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-accent-500/10 rounded-full blur-3xl" />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

