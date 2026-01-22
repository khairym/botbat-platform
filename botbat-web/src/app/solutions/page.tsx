'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  ShoppingCart, Building2, Stethoscope, GraduationCap,
  Plane, Banknote, ArrowRight, Check
} from 'lucide-react'

const industries = [
  {
    icon: ShoppingCart,
    title: 'E-commerce & Retail',
    description: 'Engage customers across their shopping journey with order updates, abandoned cart recovery, and personalized recommendations.',
    useCases: [
      'Order confirmation & tracking',
      'Abandoned cart recovery',
      'Product recommendations',
      'Customer support automation',
      'Review collection',
    ],
  },
  {
    icon: Banknote,
    title: 'Banking & Finance',
    description: 'Secure, compliant customer communication for account alerts, transaction notifications, and support.',
    useCases: [
      'Transaction alerts',
      'Account notifications',
      'Loan application updates',
      'KYC verification',
      'Fraud prevention',
    ],
  },
  {
    icon: Stethoscope,
    title: 'Healthcare',
    description: 'HIPAA-compliant patient engagement with appointment reminders, health updates, and care coordination.',
    useCases: [
      'Appointment reminders',
      'Prescription notifications',
      'Lab result delivery',
      'Care plan updates',
      'Patient surveys',
    ],
  },
  {
    icon: Plane,
    title: 'Travel & Hospitality',
    description: 'Enhance guest experience with booking confirmations, travel updates, and concierge services.',
    useCases: [
      'Booking confirmations',
      'Flight/check-in reminders',
      'Travel itineraries',
      'Concierge services',
      'Loyalty programs',
    ],
  },
  {
    icon: GraduationCap,
    title: 'Education',
    description: 'Connect with students and parents through enrollment updates, class notifications, and support.',
    useCases: [
      'Enrollment updates',
      'Class schedules',
      'Assignment reminders',
      'Parent communication',
      'Event notifications',
    ],
  },
  {
    icon: Building2,
    title: 'Enterprise',
    description: 'Internal and external communication at scale with workflow automation and analytics.',
    useCases: [
      'Employee communication',
      'HR notifications',
      'IT support automation',
      'Vendor management',
      'Executive briefings',
    ],
  },
]

export default function SolutionsPage() {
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
              Solutions for every
              <br />
              <span className="gradient-text">industry</span>
            </h1>
            <p className="text-dark-300 text-xl mb-10">
              Botbat powers customer communication across industries. 
              From e-commerce to healthcare, we have you covered.
            </p>
            <Link href="/contact" className="btn-primary text-lg px-8 py-4">
              Talk to Sales
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Industries Grid */}
      <section className="py-24 bg-dark-900/50">
        <div className="section-container">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {industries.map((industry, index) => (
              <motion.div
                key={industry.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-8 group hover:border-primary-500/30 transition-all"
              >
                <div className="w-14 h-14 rounded-xl bg-primary-500/10 flex items-center justify-center mb-6 group-hover:bg-primary-500/20 transition-colors">
                  <industry.icon className="w-7 h-7 text-primary-400" />
                </div>
                
                <h3 className="text-xl font-semibold text-white mb-3">{industry.title}</h3>
                <p className="text-dark-400 mb-6">{industry.description}</p>
                
                <div className="space-y-3">
                  {industry.useCases.map((useCase) => (
                    <div key={useCase} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-success-500 flex-shrink-0" />
                      <span className="text-dark-300 text-sm">{useCase}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass-card p-12 text-center glow-primary"
          >
            <h2 className="heading-2 text-white mb-4">
              Don&apos;t see your industry?
            </h2>
            <p className="text-dark-300 text-lg mb-8 max-w-2xl mx-auto">
              Botbat is flexible enough for any use case. Contact us to discuss
              how we can help your specific business needs.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/contact" className="btn-primary text-lg px-8 py-4">
                Contact Sales
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link href="/signup" className="btn-secondary text-lg px-8 py-4">
                Try Free
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

