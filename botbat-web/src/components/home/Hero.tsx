'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, Play, Sparkles, Shield, Zap } from 'lucide-react'

const floatingIcons = [
  { icon: '💬', position: 'top-20 left-[15%]', delay: 0 },
  { icon: '🤖', position: 'top-32 right-[20%]', delay: 0.2 },
  { icon: '📧', position: 'top-48 left-[25%]', delay: 0.4 },
  { icon: '📱', position: 'bottom-32 right-[15%]', delay: 0.6 },
  { icon: '🎯', position: 'bottom-40 left-[18%]', delay: 0.8 },
]

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
      {/* Background Effects */}
      <div className="absolute inset-0 mesh-bg" />
      <div className="absolute inset-0 grid-pattern" />
      
      {/* Animated Gradient Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/20 rounded-full blur-[128px] animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-500/20 rounded-full blur-[128px] animate-pulse-slow animation-delay-500" />
      
      {/* Floating Icons */}
      {floatingIcons.map((item, index) => (
        <motion.div
          key={index}
          className={`absolute ${item.position} text-4xl hidden lg:block`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 0.6, y: 0 }}
          transition={{ delay: item.delay + 1, duration: 0.8 }}
        >
          <motion.div
            animate={{ y: [0, -20, 0] }}
            transition={{ duration: 6, repeat: Infinity, delay: item.delay }}
          >
            {item.icon}
          </motion.div>
        </motion.div>
      ))}
      
      <div className="section-container relative z-10 py-20">
        <div className="max-w-5xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center px-4 py-2 rounded-full bg-primary-500/10 border border-primary-500/20 mb-8"
          >
            <Sparkles className="w-4 h-4 text-primary-400 mr-2" />
            <span className="text-sm text-primary-300">Enterprise-grade CPaaS Platform</span>
          </motion.div>
          
          {/* Main Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="heading-1 text-white mb-6"
          >
            Connect with customers
            <br />
            <span className="gradient-text">across every channel</span>
          </motion.h1>
          
          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl text-dark-300 max-w-3xl mx-auto mb-10 text-balance"
          >
            Botbat is a multi-tenant Communications Platform as a Service that unifies 
            WhatsApp, Email, SMS, Web Chat, and more with AI-powered automation, 
            workflow studio, and enterprise-grade security.
          </motion.p>
          
          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
          >
            <Link href="/signup" className="btn-primary text-lg px-8 py-4">
              Start Free Trial
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
            <button className="btn-secondary text-lg px-8 py-4">
              <Play className="mr-2 w-5 h-5" />
              Watch Demo
            </button>
          </motion.div>
          
          {/* Trust Badges */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex flex-wrap items-center justify-center gap-6 text-dark-400"
          >
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-success-500" />
              <span className="text-sm">SOC 2 Compliant</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-success-500" />
              <span className="text-sm">GDPR Ready</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-accent-400" />
              <span className="text-sm">99.99% Uptime</span>
            </div>
          </motion.div>
        </div>
        
        {/* Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-16 relative"
        >
          <div className="glass-card p-2 glow-primary max-w-5xl mx-auto">
            <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-dark-900">
              {/* Mock Dashboard UI */}
              <div className="absolute inset-0 p-4">
                {/* Top Bar */}
                <div className="h-10 bg-dark-800 rounded-lg mb-4 flex items-center px-4">
                  <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500/50" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
                    <div className="w-3 h-3 rounded-full bg-green-500/50" />
                  </div>
                  <div className="flex-1 flex justify-center">
                    <div className="h-6 w-64 bg-dark-700 rounded" />
                  </div>
                </div>
                
                {/* Content Grid */}
                <div className="grid grid-cols-12 gap-4 h-[calc(100%-56px)]">
                  {/* Sidebar */}
                  <div className="col-span-2 bg-dark-800/50 rounded-lg p-3 space-y-2">
                    {[...Array(8)].map((_, i) => (
                      <div key={i} className={`h-8 rounded ${i === 0 ? 'bg-primary-500/20' : 'bg-dark-700'}`} />
                    ))}
                  </div>
                  
                  {/* Main Content */}
                  <div className="col-span-7 space-y-4">
                    {/* Stats Cards */}
                    <div className="grid grid-cols-3 gap-4">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="bg-dark-800/50 rounded-lg p-4">
                          <div className="h-4 w-20 bg-dark-700 rounded mb-2" />
                          <div className="h-8 w-16 bg-primary-500/20 rounded" />
                        </div>
                      ))}
                    </div>
                    
                    {/* Chart Area */}
                    <div className="bg-dark-800/50 rounded-lg p-4 flex-1 h-48">
                      <div className="h-4 w-32 bg-dark-700 rounded mb-4" />
                      <div className="h-full flex items-end gap-2 pb-4">
                        {[40, 65, 45, 80, 55, 90, 70, 85, 60, 75].map((height, i) => (
                          <div 
                            key={i} 
                            className="flex-1 bg-gradient-to-t from-primary-500/50 to-accent-500/30 rounded-t"
                            style={{ height: `${height}%` }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  {/* Right Panel */}
                  <div className="col-span-3 bg-dark-800/50 rounded-lg p-3 space-y-3">
                    <div className="h-4 w-24 bg-dark-700 rounded" />
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="bg-dark-800 rounded-lg p-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary-500/20" />
                          <div className="h-3 w-20 bg-dark-700 rounded" />
                        </div>
                        <div className="h-2 bg-dark-700 rounded" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Gradient Overlay */}
              <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-dark-950 to-transparent" />
            </div>
          </div>
          
          {/* Decorative Elements */}
          <div className="absolute -left-4 top-1/2 w-24 h-24 bg-primary-500/20 rounded-full blur-3xl" />
          <div className="absolute -right-4 top-1/3 w-32 h-32 bg-accent-500/20 rounded-full blur-3xl" />
        </motion.div>
      </div>
    </section>
  )
}

