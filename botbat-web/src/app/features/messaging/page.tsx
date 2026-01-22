'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  MessageCircle, Mail, Phone, Globe, Send, 
  Facebook, ArrowRight, Check, Zap, Shield, Clock
} from 'lucide-react'

const channels = [
  {
    name: 'WhatsApp Business',
    icon: MessageCircle,
    color: 'from-green-500 to-green-600',
    description: 'Official WhatsApp Business API integration with template messages, interactive buttons, and media support.',
    features: ['Cloud API', 'Template Messages', 'Interactive Buttons', 'Media Sharing'],
  },
  {
    name: 'Email',
    icon: Mail,
    color: 'from-blue-500 to-blue-600',
    description: 'Enterprise email delivery with Amazon SES integration, tracking, and analytics.',
    features: ['AWS SES', 'Tracking Pixels', 'HTML Templates', 'Bounce Handling'],
  },
  {
    name: 'SMS',
    icon: Phone,
    color: 'from-orange-500 to-orange-600',
    description: 'Global SMS delivery with intelligent routing and carrier-grade reliability.',
    features: ['Global Coverage', 'Sender Registration', 'Two-way SMS', 'Delivery Reports'],
  },
  {
    name: 'Web Chat',
    icon: Globe,
    color: 'from-purple-500 to-purple-600',
    description: 'Embeddable chat widget with real-time messaging and file sharing.',
    features: ['Customizable Widget', 'Real-time Messaging', 'File Sharing', 'Typing Indicators'],
  },
  {
    name: 'Telegram',
    icon: Send,
    color: 'from-sky-500 to-sky-600',
    description: 'Full Telegram Bot API integration with rich message support.',
    features: ['Bot Integration', 'Inline Keyboards', 'Media Messages', 'Webhook Support'],
  },
  {
    name: 'Messenger',
    icon: Facebook,
    color: 'from-blue-600 to-blue-700',
    description: 'Facebook Messenger integration for customer engagement on social.',
    features: ['Page Integration', 'Quick Replies', 'Templates', 'Handover Protocol'],
  },
]

const benefits = [
  {
    icon: Zap,
    title: 'Unified Inbox',
    description: 'All conversations from all channels in one place.',
  },
  {
    icon: Shield,
    title: 'Enterprise Security',
    description: 'End-to-end encryption and compliance-ready.',
  },
  {
    icon: Clock,
    title: 'Real-time Delivery',
    description: 'Messages delivered in milliseconds globally.',
  },
]

export default function MessagingPage() {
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
            <span className="text-accent-400 font-semibold mb-4 block">Omni-Channel Messaging</span>
            <h1 className="heading-1 text-white mb-6">
              Connect on every channel
              <br />
              <span className="gradient-text">your customers use</span>
            </h1>
            <p className="text-dark-300 text-xl mb-10">
              WhatsApp, Email, SMS, Web Chat, Telegram, and more—all unified in one 
              powerful platform. Reach customers where they are.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/signup" className="btn-primary text-lg px-8 py-4">
                Start Free Trial
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/docs" className="btn-secondary text-lg px-8 py-4">
                View Documentation
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Channels Grid */}
      <section className="py-24 bg-dark-900/50">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="heading-2 text-white mb-4">
              Supported Channels
            </h2>
            <p className="text-dark-300 text-lg max-w-2xl mx-auto">
              Native integrations with the world&apos;s most popular messaging platforms.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {channels.map((channel, index) => (
              <motion.div
                key={channel.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-6 group hover:border-primary-500/30 transition-all"
              >
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${channel.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <channel.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">{channel.name}</h3>
                <p className="text-dark-400 text-sm mb-4">{channel.description}</p>
                <div className="flex flex-wrap gap-2">
                  {channel.features.map((feature) => (
                    <span key={feature} className="text-xs px-2 py-1 bg-dark-800 rounded-full text-dark-300">
                      {feature}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-24">
        <div className="section-container">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="heading-2 text-white mb-6">
                Why choose Botbat for
                <br />
                <span className="gradient-text">messaging?</span>
              </h2>
              <div className="space-y-6">
                {benefits.map((benefit) => (
                  <div key={benefit.title} className="flex gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center flex-shrink-0">
                      <benefit.icon className="w-6 h-6 text-primary-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-1">{benefit.title}</h3>
                      <p className="text-dark-400">{benefit.description}</p>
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
              <h3 className="text-lg font-semibold text-white mb-6">Key Capabilities</h3>
              <div className="space-y-4">
                {[
                  'Unified conversation history across all channels',
                  'Rich media support (images, videos, documents)',
                  'Interactive message elements (buttons, lists)',
                  'Template message management with approval workflow',
                  'Real-time delivery and read receipts',
                  'Automatic language detection',
                  'Webhook integrations for external systems',
                  'Analytics and performance metrics',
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

