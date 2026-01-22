'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  Users, Target, Activity, Tag, BarChart3,
  ArrowRight, Check, Database, Sparkles
} from 'lucide-react'

const modules = [
  {
    icon: Users,
    title: 'Unified Profiles',
    description: 'Complete customer profiles with contact info, preferences, and interaction history.',
  },
  {
    icon: Target,
    title: 'Segmentation',
    description: 'Create dynamic segments based on behavior, properties, and custom rules.',
  },
  {
    icon: Activity,
    title: 'Event Tracking',
    description: 'Track customer actions and events across all touchpoints.',
  },
  {
    icon: Tag,
    title: 'Labels & Personas',
    description: 'Organize customers with labels and behavioral personas.',
  },
]

const features = [
  'Real-time profile updates',
  'Cross-channel identity resolution',
  'Behavioral segmentation',
  'Custom profile properties',
  'Event tracking & analytics',
  'Persona management',
  'Rule-based automation triggers',
  'CDP-powered personalization',
  'Workflow integration',
  'API access for external systems',
  'GDPR-compliant data handling',
  'Export and import capabilities',
]

export default function CDPPage() {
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
            <span className="text-primary-400 font-semibold mb-4 block">Customer Data Platform</span>
            <h1 className="heading-1 text-white mb-6">
              Know your customers
              <br />
              <span className="gradient-text">like never before</span>
            </h1>
            <p className="text-dark-300 text-xl mb-10">
              Unified customer profiles, behavioral segments, event tracking, and
              personalization rules—all powering intelligent engagement.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/signup" className="btn-primary text-lg px-8 py-4">
                Start Free Trial
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/docs/cdp" className="btn-secondary text-lg px-8 py-4">
                View Documentation
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Modules */}
      <section className="py-24 bg-dark-900/50">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="heading-2 text-white mb-4">
              CDP Modules
            </h2>
            <p className="text-dark-300 text-lg max-w-2xl mx-auto">
              A complete customer data platform built into your communications hub.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {modules.map((module, index) => (
              <motion.div
                key={module.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-6 text-center group hover:border-primary-500/30 transition-all"
              >
                <div className="w-14 h-14 rounded-xl bg-primary-500/10 mx-auto mb-4 flex items-center justify-center group-hover:bg-primary-500/20 transition-colors">
                  <module.icon className="w-7 h-7 text-primary-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{module.title}</h3>
                <p className="text-dark-400 text-sm">{module.description}</p>
              </motion.div>
            ))}
          </div>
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
                Complete customer
                <br />
                <span className="gradient-text">intelligence</span>
              </h2>
              <p className="text-dark-300 text-lg mb-8">
                Our CDP integrates seamlessly with all platform features—workflows,
                campaigns, chatbots, and more—to power personalized experiences.
              </p>

              <div className="space-y-4">
                {[
                  { icon: Database, text: 'Apache Unomi-powered backend' },
                  { icon: Sparkles, text: 'Real-time data synchronization' },
                  { icon: BarChart3, text: 'Behavioral analytics' },
                ].map((item) => (
                  <div key={item.text} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-accent-500/10 flex items-center justify-center">
                      <item.icon className="w-5 h-5 text-accent-400" />
                    </div>
                    <span className="text-dark-200">{item.text}</span>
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
    </div>
  )
}

