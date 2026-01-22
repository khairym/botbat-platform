'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  FileText, CheckCircle, Code, Globe, 
  Layers, ArrowRight, Check, Zap
} from 'lucide-react'

const features = [
  {
    icon: FileText,
    title: 'Template Management',
    description: 'Create and manage message templates across all channels.',
  },
  {
    icon: CheckCircle,
    title: 'Approval Workflow',
    description: 'Built-in approval process with role-based permissions.',
  },
  {
    icon: Code,
    title: 'Variable Support',
    description: 'Dynamic content with typed variables and validation.',
  },
  {
    icon: Layers,
    title: 'Version Control',
    description: 'Full version history with rollback capabilities.',
  },
]

const capabilities = [
  'Multi-channel templates',
  'WhatsApp template submission',
  'Approval workflow',
  'Variable substitution',
  'Version history',
  'Preview with sample data',
  'Deployment management',
  'Template categories',
  'Multi-language support',
  'Media attachments',
  'Button templates',
  'Validation rules',
]

export default function TemplatesPage() {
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
            <span className="text-primary-400 font-semibold mb-4 block">Template Engine</span>
            <h1 className="heading-1 text-white mb-6">
              Message templates
              <br />
              <span className="gradient-text">done right</span>
            </h1>
            <p className="text-dark-300 text-xl mb-10">
              Create, manage, and deploy message templates with approval workflows,
              variable substitution, and version control across all channels.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/signup" className="btn-primary text-lg px-8 py-4">
                Start Free Trial
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/docs/templates" className="btn-secondary text-lg px-8 py-4">
                View Documentation
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-dark-900/50">
        <div className="section-container">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-6 text-center"
              >
                <div className="w-14 h-14 rounded-xl bg-primary-500/10 mx-auto mb-4 flex items-center justify-center">
                  <feature.icon className="w-7 h-7 text-primary-400" />
                </div>
                <h3 className="font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-dark-400 text-sm">{feature.description}</p>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass-card p-8 max-w-4xl mx-auto"
          >
            <h3 className="text-lg font-semibold text-white mb-6 text-center">Full Capabilities</h3>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
              {capabilities.map((cap) => (
                <div key={cap} className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-success-500 flex-shrink-0" />
                  <span className="text-dark-300 text-sm">{cap}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

