'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Menu, X, ChevronDown, 
  MessageSquare, Workflow, Bot, Users, 
  ShoppingCart, Headphones, BarChart3,
  FileText, Zap, ArrowRight
} from 'lucide-react'
import { cn } from '@/lib/utils'

const features = [
  { name: 'Omni-Channel Messaging', href: '/features/messaging', icon: MessageSquare, description: 'WhatsApp, Email, SMS, Web Chat & more' },
  { name: 'Workflow Studio', href: '/features/workflows', icon: Workflow, description: 'Visual automation builder' },
  { name: 'AI Chatbots', href: '/features/chatbots', icon: Bot, description: 'RAG-powered intelligent agents' },
  { name: 'Customer Data Platform', href: '/features/cdp', icon: Users, description: 'Unified customer profiles' },
  { name: 'Campaign Manager', href: '/features/campaigns', icon: Zap, description: 'Multi-channel marketing' },
  { name: 'Contact Center', href: '/features/contact-center', icon: Headphones, description: 'Live agent support' },
  { name: 'E-commerce', href: '/features/ecommerce', icon: ShoppingCart, description: 'AI-powered commerce' },
  { name: 'Analytics', href: '/features/analytics', icon: BarChart3, description: 'Real-time insights' },
]

const resources = [
  { name: 'Documentation', href: '/docs', icon: FileText },
  { name: 'API Reference', href: '/docs/api', icon: FileText },
  { name: 'System Architecture', href: '/docs/architecture', icon: FileText },
]

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [featuresOpen, setFeaturesOpen] = useState(false)
  const [resourcesOpen, setResourcesOpen] = useState(false)

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-dark-950/80 backdrop-blur-xl border-b border-dark-800/50">
      <div className="section-container">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
              <span className="text-white font-bold text-lg">B</span>
            </div>
            <span className="text-xl font-bold text-white">Botbat</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-1">
            {/* Features Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setFeaturesOpen(true)}
              onMouseLeave={() => setFeaturesOpen(false)}
            >
              <button className="flex items-center px-4 py-2 text-dark-300 hover:text-white transition-colors">
                Features
                <ChevronDown className={cn("ml-1 w-4 h-4 transition-transform", featuresOpen && "rotate-180")} />
              </button>
              <AnimatePresence>
                {featuresOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full left-1/2 -translate-x-1/2 pt-2"
                  >
                    <div className="glass-card p-4 w-[600px] grid grid-cols-2 gap-2">
                      {features.map((feature) => (
                        <Link
                          key={feature.name}
                          href={feature.href}
                          className="flex items-start p-3 rounded-xl hover:bg-dark-800/50 transition-colors group"
                        >
                          <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center mr-3 group-hover:bg-primary-500/20 transition-colors">
                            <feature.icon className="w-5 h-5 text-primary-400" />
                          </div>
                          <div>
                            <div className="font-medium text-white group-hover:text-primary-300 transition-colors">
                              {feature.name}
                            </div>
                            <div className="text-sm text-dark-400">
                              {feature.description}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link href="/pricing" className="px-4 py-2 text-dark-300 hover:text-white transition-colors">
              Pricing
            </Link>

            <Link href="/solutions" className="px-4 py-2 text-dark-300 hover:text-white transition-colors">
              Solutions
            </Link>

            {/* Resources Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setResourcesOpen(true)}
              onMouseLeave={() => setResourcesOpen(false)}
            >
              <button className="flex items-center px-4 py-2 text-dark-300 hover:text-white transition-colors">
                Resources
                <ChevronDown className={cn("ml-1 w-4 h-4 transition-transform", resourcesOpen && "rotate-180")} />
              </button>
              <AnimatePresence>
                {resourcesOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full right-0 pt-2"
                  >
                    <div className="glass-card p-3 w-56">
                      {resources.map((resource) => (
                        <Link
                          key={resource.name}
                          href={resource.href}
                          className="flex items-center p-3 rounded-lg hover:bg-dark-800/50 transition-colors"
                        >
                          <resource.icon className="w-5 h-5 text-primary-400 mr-3" />
                          <span className="text-dark-200 hover:text-white">{resource.name}</span>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="hidden lg:flex items-center space-x-3">
            <Link href="/login" className="px-4 py-2 text-dark-300 hover:text-white transition-colors">
              Log in
            </Link>
            <Link href="/signup" className="btn-primary text-sm">
              Start Free Trial
              <ArrowRight className="ml-2 w-4 h-4" />
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            className="lg:hidden p-2 text-dark-300 hover:text-white"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-dark-900 border-t border-dark-800"
          >
            <div className="section-container py-4 space-y-2">
              {features.map((feature) => (
                <Link
                  key={feature.name}
                  href={feature.href}
                  className="flex items-center p-3 rounded-lg hover:bg-dark-800/50"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <feature.icon className="w-5 h-5 text-primary-400 mr-3" />
                  <span className="text-dark-200">{feature.name}</span>
                </Link>
              ))}
              <div className="border-t border-dark-800 pt-4 mt-4 space-y-2">
                <Link href="/pricing" className="block p-3 text-dark-200 hover:text-white" onClick={() => setMobileMenuOpen(false)}>
                  Pricing
                </Link>
                <Link href="/solutions" className="block p-3 text-dark-200 hover:text-white" onClick={() => setMobileMenuOpen(false)}>
                  Solutions
                </Link>
                <Link href="/docs" className="block p-3 text-dark-200 hover:text-white" onClick={() => setMobileMenuOpen(false)}>
                  Documentation
                </Link>
              </div>
              <div className="border-t border-dark-800 pt-4 mt-4 space-y-3">
                <Link href="/login" className="block btn-secondary w-full text-center" onClick={() => setMobileMenuOpen(false)}>
                  Log in
                </Link>
                <Link href="/signup" className="block btn-primary w-full text-center" onClick={() => setMobileMenuOpen(false)}>
                  Start Free Trial
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

