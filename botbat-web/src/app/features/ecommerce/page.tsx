'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  ShoppingCart, Package, Users, Bot, 
  BarChart3, ArrowRight, Check, Zap
} from 'lucide-react'

const features = [
  {
    icon: Package,
    title: 'Catalog Management',
    description: 'Complete product, variant, category, and inventory management.',
  },
  {
    icon: Users,
    title: 'CDP Integration',
    description: 'Real-time customer data sync with Apache Unomi CDP.',
  },
  {
    icon: Bot,
    title: 'AI Shopping Assistants',
    description: 'Intelligent chatbots for product discovery and support.',
  },
  {
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description: 'Business intelligence, orders, and customer insights.',
  },
]

const capabilities = [
  'Product catalog management',
  'Variant and pricing',
  'Inventory tracking',
  'Order management',
  'Customer profiles',
  'CDP synchronization',
  'AI chatbot builder',
  'Mobile app generation',
  'Multi-currency support',
  'Real-time stock alerts',
  'Supplier management',
  'Integration hub',
]

export default function EcommercePage() {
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
            <span className="text-primary-400 font-semibold mb-4 block">E-commerce Platform</span>
            <h1 className="heading-1 text-white mb-6">
              AI-powered commerce
              <br />
              <span className="gradient-text">for modern retail</span>
            </h1>
            <p className="text-dark-300 text-xl mb-10">
              Complete e-commerce platform with catalog management, CDP integration,
              AI assistants, and seamless customer engagement across all channels.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/signup" className="btn-primary text-lg px-8 py-4">
                Start Free Trial
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/docs/ecommerce" className="btn-secondary text-lg px-8 py-4">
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

