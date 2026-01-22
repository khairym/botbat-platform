'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, MessageCircle, Sparkles } from 'lucide-react'

export default function CTA() {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-dark-950 via-primary-950/30 to-dark-950" />
      <div className="absolute inset-0 mesh-bg opacity-50" />
      
      <div className="section-container relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="glass-card p-12 md:p-16 text-center glow-primary"
        >
          {/* Icon */}
          <div className="w-16 h-16 mx-auto mb-8 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          
          <h2 className="heading-2 text-white mb-4">
            Ready to transform your
            <br />
            <span className="gradient-text">customer engagement?</span>
          </h2>
          
          <p className="text-dark-300 text-lg max-w-2xl mx-auto mb-10">
            Start with a free trial and experience the power of unified omni-channel 
            communications, AI automation, and enterprise-grade reliability.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup" className="btn-primary text-lg px-8 py-4">
              Start Free Trial
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
            <Link href="/contact" className="btn-secondary text-lg px-8 py-4">
              <MessageCircle className="mr-2 w-5 h-5" />
              Contact Sales
            </Link>
          </div>
          
          <p className="text-dark-500 text-sm mt-6">
            No credit card required • 14-day free trial • Cancel anytime
          </p>
        </motion.div>
      </div>
    </section>
  )
}

