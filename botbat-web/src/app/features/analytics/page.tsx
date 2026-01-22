'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  BarChart3, TrendingUp, PieChart, Activity, 
  Download, ArrowRight, Check, Zap
} from 'lucide-react'

const features = [
  {
    icon: BarChart3,
    title: 'Real-time Dashboards',
    description: 'Live metrics and KPIs updated in real-time across all channels.',
  },
  {
    icon: TrendingUp,
    title: 'Trend Analysis',
    description: 'Historical data analysis with pattern recognition and forecasting.',
  },
  {
    icon: PieChart,
    title: 'Channel Insights',
    description: 'Performance breakdown by channel, campaign, and workflow.',
  },
  {
    icon: Download,
    title: 'Export & Reports',
    description: 'Scheduled reports and data exports in multiple formats.',
  },
]

const metrics = [
  'Message delivery rates',
  'Open and click tracking',
  'Response time analytics',
  'Campaign performance',
  'Workflow execution stats',
  'Agent productivity',
  'Customer satisfaction',
  'Channel comparison',
  'Conversion tracking',
  'ROI calculation',
  'Custom dashboards',
  'Scheduled exports',
]

export default function AnalyticsPage() {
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
            <span className="text-accent-400 font-semibold mb-4 block">Analytics & Insights</span>
            <h1 className="heading-1 text-white mb-6">
              Data-driven decisions
              <br />
              <span className="gradient-text">at every level</span>
            </h1>
            <p className="text-dark-300 text-xl mb-10">
              Real-time dashboards, performance metrics, and actionable insights
              across all your communication channels and campaigns.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/signup" className="btn-primary text-lg px-8 py-4">
                Start Free Trial
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/docs/analytics" className="btn-secondary text-lg px-8 py-4">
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
                <div className="w-14 h-14 rounded-xl bg-accent-500/10 mx-auto mb-4 flex items-center justify-center">
                  <feature.icon className="w-7 h-7 text-accent-400" />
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
            <h3 className="text-lg font-semibold text-white mb-6 text-center">Available Metrics</h3>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
              {metrics.map((metric) => (
                <div key={metric} className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-success-500 flex-shrink-0" />
                  <span className="text-dark-300 text-sm">{metric}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

