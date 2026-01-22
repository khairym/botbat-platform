'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  Target, Users, Zap, Globe, Shield, 
  ArrowRight, Heart, Lightbulb
} from 'lucide-react'

const values = [
  {
    icon: Target,
    title: 'Customer First',
    description: 'Every feature we build starts with understanding customer needs.',
  },
  {
    icon: Lightbulb,
    title: 'Innovation',
    description: 'Pushing the boundaries of what communication platforms can do.',
  },
  {
    icon: Shield,
    title: 'Security',
    description: 'Enterprise-grade security is built into everything we create.',
  },
  {
    icon: Heart,
    title: 'Reliability',
    description: '99.99% uptime SLA because your business depends on us.',
  },
]

const stats = [
  { value: '2020', label: 'Founded' },
  { value: '50+', label: 'Team Members' },
  { value: '10M+', label: 'Messages/Month' },
  { value: '99.99%', label: 'Uptime' },
]

export default function AboutPage() {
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
            <h1 className="heading-1 text-white mb-6">
              Building the future of
              <br />
              <span className="gradient-text">customer communication</span>
            </h1>
            <p className="text-dark-300 text-xl">
              Botbat is an enterprise-grade Communications Platform as a Service (CPaaS)
              that helps businesses connect with customers across every channel.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-dark-900/50">
        <div className="section-container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="text-4xl font-bold gradient-text mb-2">{stat.value}</div>
                <div className="text-dark-400">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-24">
        <div className="section-container">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <span className="text-primary-400 font-semibold mb-4 block">Our Mission</span>
              <h2 className="heading-2 text-white mb-6">
                Empowering businesses to
                <span className="gradient-text"> engage smarter</span>
              </h2>
              <p className="text-dark-300 text-lg mb-6">
                We believe every business deserves enterprise-grade communication tools.
                Our mission is to democratize access to powerful omni-channel messaging,
                AI automation, and customer intelligence.
              </p>
              <p className="text-dark-300 text-lg">
                From startups to Fortune 500 companies, Botbat provides the infrastructure
                to build meaningful customer relationships at scale.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="grid grid-cols-2 gap-4"
            >
              {values.map((value, index) => (
                <div
                  key={value.title}
                  className="glass-card p-6"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center mb-4">
                    <value.icon className="w-6 h-6 text-primary-400" />
                  </div>
                  <h3 className="font-semibold text-white mb-2">{value.title}</h3>
                  <p className="text-dark-400 text-sm">{value.description}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-dark-900/50">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass-card p-12 text-center"
          >
            <h2 className="heading-2 text-white mb-4">
              Ready to get started?
            </h2>
            <p className="text-dark-300 text-lg mb-8 max-w-2xl mx-auto">
              Join thousands of businesses using Botbat to transform their customer engagement.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/signup" className="btn-primary text-lg px-8 py-4">
                Start Free Trial
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/contact" className="btn-secondary text-lg px-8 py-4">
                Contact Sales
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

