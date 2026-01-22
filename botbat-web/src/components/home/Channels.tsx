'use client'

import { motion } from 'framer-motion'
import { 
  MessageCircle, Mail, Phone, Globe, 
  Send, Instagram, Facebook, MessageSquare
} from 'lucide-react'

const channels = [
  { name: 'WhatsApp', icon: MessageCircle, color: 'from-green-500 to-green-600', status: 'Live' },
  { name: 'Email', icon: Mail, color: 'from-blue-500 to-blue-600', status: 'Live' },
  { name: 'SMS', icon: Phone, color: 'from-orange-500 to-orange-600', status: 'Live' },
  { name: 'Web Chat', icon: Globe, color: 'from-purple-500 to-purple-600', status: 'Live' },
  { name: 'Telegram', icon: Send, color: 'from-sky-500 to-sky-600', status: 'Live' },
  { name: 'Messenger', icon: Facebook, color: 'from-blue-600 to-blue-700', status: 'Live' },
  { name: 'Instagram', icon: Instagram, color: 'from-pink-500 to-purple-600', status: 'Coming' },
  { name: 'Voice', icon: MessageSquare, color: 'from-indigo-500 to-indigo-600', status: 'Coming' },
]

export default function Channels() {
  return (
    <section className="py-24 relative overflow-hidden">
      <div className="section-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="heading-2 text-white mb-4">
            One platform, <span className="gradient-text">every channel</span>
          </h2>
          <p className="text-dark-300 text-lg max-w-2xl mx-auto">
            Connect with customers on their preferred channels. Unified inbox, 
            consistent experience, seamless conversations.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
          {channels.map((channel, index) => (
            <motion.div
              key={channel.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              className="glass-card p-6 text-center group hover:border-primary-500/30 transition-all duration-300"
            >
              <div className={`w-14 h-14 mx-auto mb-4 rounded-xl bg-gradient-to-br ${channel.color} flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300`}>
                <channel.icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-white font-semibold mb-1">{channel.name}</h3>
              <span className={`text-xs px-2 py-1 rounded-full ${
                channel.status === 'Live' 
                  ? 'bg-success-500/10 text-success-400' 
                  : 'bg-dark-700 text-dark-400'
              }`}>
                {channel.status}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

