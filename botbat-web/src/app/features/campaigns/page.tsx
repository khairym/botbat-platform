'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  Zap, Target, Calendar, BarChart3, Users,
  MessageCircle, Mail, Phone, ArrowRight, Check
} from 'lucide-react'

const channels = [
  { icon: MessageCircle, name: 'WhatsApp', color: 'bg-green-500' },
  { icon: Mail, name: 'Email', color: 'bg-blue-500' },
  { icon: Phone, name: 'SMS', color: 'bg-orange-500' },
]

const features = [
  {
    icon: Target,
    title: 'Audience Targeting',
    description: 'Target CDP segments or upload custom contact lists.',
  },
  {
    icon: Calendar,
    title: 'Smart Scheduling',
    description: 'Schedule campaigns with timezone awareness and optimal send times.',
  },
  {
    icon: BarChart3,
    title: 'Performance Analytics',
    description: 'Real-time delivery, open, and click tracking.',
  },
  {
    icon: Zap,
    title: 'Template Integration',
    description: 'Use approved templates with dynamic variable substitution.',
  },
]

const capabilities = [
  'Multi-channel campaign execution',
  'CDP segment targeting',
  'CSV contact upload',
  'Template message support',
  'Variable personalization',
  'Scheduled and immediate sends',
  'Timezone optimization',
  'Delivery status tracking',
  'Open and click tracking',
  'A/B testing support',
  'Campaign pause/resume',
  'Detailed analytics',
]

export default function CampaignsPage() {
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
            <span className="text-accent-400 font-semibold mb-4 block">Campaign Manager</span>
            <h1 className="heading-1 text-white mb-6">
              Reach customers at scale
              <br />
              <span className="gradient-text">on every channel</span>
            </h1>
            <p className="text-dark-300 text-xl mb-10">
              Multi-channel marketing campaigns with audience targeting, scheduling,
              and comprehensive analytics—all in one platform.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/signup" className="btn-primary text-lg px-8 py-4">
                Start Campaign
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/docs/campaigns" className="btn-secondary text-lg px-8 py-4">
                View Documentation
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Channels */}
      <section className="py-24 bg-dark-900/50">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="heading-2 text-white mb-4">
              Campaign Channels
            </h2>
            <p className="text-dark-300 text-lg max-w-2xl mx-auto">
              Send campaigns through WhatsApp, Email, and SMS from one unified platform.
            </p>
          </motion.div>

          <div className="flex justify-center gap-6 flex-wrap">
            {channels.map((channel, index) => (
              <motion.div
                key={channel.name}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-8 text-center min-w-[200px]"
              >
                <div className={`w-16 h-16 ${channel.color} rounded-xl mx-auto mb-4 flex items-center justify-center`}>
                  <channel.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white">{channel.name}</h3>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24">
        <div className="section-container">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-6"
              >
                <div className="w-12 h-12 rounded-xl bg-accent-500/10 mb-4 flex items-center justify-center">
                  <feature.icon className="w-6 h-6 text-accent-400" />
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

