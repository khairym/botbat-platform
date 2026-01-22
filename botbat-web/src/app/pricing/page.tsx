'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Check, X, ArrowRight, Zap, Shield, Headphones } from 'lucide-react'
import { cn } from '@/lib/utils'

const plans = [
  {
    name: 'Free',
    description: 'Perfect for getting started',
    price: { monthly: 0, yearly: 0 },
    features: {
      messages: '1,000',
      channels: 2,
      workflows: 5,
      agents: 1,
      storage: '100 MB',
      support: 'Community',
    },
    highlights: [
      { text: '1,000 messages/month', included: true },
      { text: '2 channels', included: true },
      { text: '5 workflows', included: true },
      { text: '1 agent seat', included: true },
      { text: '100 MB storage', included: true },
      { text: 'Community support', included: true },
      { text: 'Basic analytics', included: true },
      { text: 'API access', included: false },
      { text: 'Custom branding', included: false },
      { text: 'Priority support', included: false },
    ],
    cta: 'Get Started Free',
    popular: false,
  },
  {
    name: 'Basic',
    description: 'For growing businesses',
    price: { monthly: 29, yearly: 24 },
    features: {
      messages: '10,000',
      channels: 5,
      workflows: 20,
      agents: 5,
      storage: '1 GB',
      support: 'Email',
    },
    highlights: [
      { text: '10,000 messages/month', included: true },
      { text: '5 channels', included: true },
      { text: '20 workflows', included: true },
      { text: '5 agent seats', included: true },
      { text: '1 GB storage', included: true },
      { text: 'Email support', included: true },
      { text: 'Advanced analytics', included: true },
      { text: 'API access', included: true },
      { text: 'Custom branding', included: false },
      { text: 'Priority support', included: false },
    ],
    cta: 'Start Free Trial',
    popular: false,
  },
  {
    name: 'Professional',
    description: 'For scaling teams',
    price: { monthly: 99, yearly: 79 },
    features: {
      messages: '100,000',
      channels: 15,
      workflows: 100,
      agents: 20,
      storage: '10 GB',
      support: 'Priority',
    },
    highlights: [
      { text: '100,000 messages/month', included: true },
      { text: '15 channels', included: true },
      { text: '100 workflows', included: true },
      { text: '20 agent seats', included: true },
      { text: '10 GB storage', included: true },
      { text: 'Priority support', included: true },
      { text: 'Advanced analytics', included: true },
      { text: 'API access', included: true },
      { text: 'Custom branding', included: true },
      { text: 'Dedicated CSM', included: false },
    ],
    cta: 'Start Free Trial',
    popular: true,
  },
  {
    name: 'Enterprise',
    description: 'For large organizations',
    price: { monthly: 299, yearly: 249 },
    features: {
      messages: 'Unlimited',
      channels: 'Unlimited',
      workflows: 'Unlimited',
      agents: 'Unlimited',
      storage: '100 GB',
      support: 'Dedicated',
    },
    highlights: [
      { text: 'Unlimited messages', included: true },
      { text: 'Unlimited channels', included: true },
      { text: 'Unlimited workflows', included: true },
      { text: 'Unlimited agent seats', included: true },
      { text: '100 GB storage', included: true },
      { text: 'Dedicated support', included: true },
      { text: 'Advanced analytics', included: true },
      { text: 'API access', included: true },
      { text: 'Custom branding', included: true },
      { text: 'Dedicated CSM', included: true },
    ],
    cta: 'Contact Sales',
    popular: false,
  },
]

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly')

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
            className="text-center mb-16"
          >
            <h1 className="heading-1 text-white mb-4">
              Simple, transparent <span className="gradient-text">pricing</span>
            </h1>
            <p className="text-dark-300 text-lg max-w-2xl mx-auto mb-8">
              Choose the plan that fits your needs. All plans include a 14-day free trial.
            </p>

            {/* Billing Toggle */}
            <div className="inline-flex items-center p-1 bg-dark-800 rounded-xl">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={cn(
                  'px-6 py-2 rounded-lg text-sm font-medium transition-all',
                  billingCycle === 'monthly'
                    ? 'bg-primary-500 text-white'
                    : 'text-dark-400 hover:text-white'
                )}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle('yearly')}
                className={cn(
                  'px-6 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                  billingCycle === 'yearly'
                    ? 'bg-primary-500 text-white'
                    : 'text-dark-400 hover:text-white'
                )}
              >
                Yearly
                <span className="text-xs bg-success-500/20 text-success-400 px-2 py-0.5 rounded-full">
                  Save 20%
                </span>
              </button>
            </div>
          </motion.div>

          {/* Plans Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan, index) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                className={cn(
                  'glass-card p-6 flex flex-col relative',
                  plan.popular && 'border-primary-500/50 glow-primary'
                )}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-gradient-to-r from-primary-500 to-accent-500 rounded-full text-sm font-semibold text-white">
                    Most Popular
                  </div>
                )}

                <div className="mb-6">
                  <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>
                  <p className="text-dark-400 text-sm">{plan.description}</p>
                </div>

                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-white">
                      ${plan.price[billingCycle]}
                    </span>
                    <span className="text-dark-400">/month</span>
                  </div>
                  {billingCycle === 'yearly' && plan.price.yearly > 0 && (
                    <p className="text-success-400 text-sm mt-1">
                      Billed annually (${plan.price.yearly * 12}/year)
                    </p>
                  )}
                </div>

                <div className="flex-1 space-y-3 mb-6">
                  {plan.highlights.map((highlight, i) => (
                    <div key={i} className="flex items-center gap-2">
                      {highlight.included ? (
                        <Check className="w-5 h-5 text-success-500 flex-shrink-0" />
                      ) : (
                        <X className="w-5 h-5 text-dark-600 flex-shrink-0" />
                      )}
                      <span className={cn(
                        'text-sm',
                        highlight.included ? 'text-dark-300' : 'text-dark-500'
                      )}>
                        {highlight.text}
                      </span>
                    </div>
                  ))}
                </div>

                <Link
                  href={plan.name === 'Enterprise' ? '/contact' : '/signup'}
                  className={cn(
                    'w-full text-center py-3 rounded-xl font-semibold transition-all',
                    plan.popular
                      ? 'btn-primary'
                      : 'btn-secondary'
                  )}
                >
                  {plan.cta}
                  {plan.name !== 'Enterprise' && <ArrowRight className="inline ml-2 w-4 h-4" />}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Comparison */}
      <section className="py-24 bg-dark-900/50">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="heading-2 text-white mb-4">
              Enterprise-ready features
            </h2>
            <p className="text-dark-300 text-lg max-w-2xl mx-auto">
              Every plan includes our core platform capabilities.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Zap,
                title: 'High Performance',
                description: 'Built on modern infrastructure with 99.99% uptime SLA and global CDN.',
              },
              {
                icon: Shield,
                title: 'Enterprise Security',
                description: 'SOC 2 compliant, GDPR ready, with role-based access control and encryption.',
              },
              {
                icon: Headphones,
                title: 'Expert Support',
                description: 'From community forums to dedicated account managers for enterprise clients.',
              },
            ].map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-6 text-center"
              >
                <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-primary-500/10 flex items-center justify-center">
                  <feature.icon className="w-7 h-7 text-primary-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-dark-400 text-sm">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

