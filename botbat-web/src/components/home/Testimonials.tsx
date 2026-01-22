'use client'

import { motion } from 'framer-motion'
import { Star, Quote } from 'lucide-react'

const testimonials = [
  {
    quote: "Botbat transformed how we engage with customers. The workflow studio saved us months of development time.",
    author: "Sarah Chen",
    role: "CTO",
    company: "TechFlow Inc",
    avatar: "SC",
    rating: 5,
  },
  {
    quote: "The AI chatbot integration is phenomenal. Our support efficiency increased by 300% within the first month.",
    author: "Marcus Johnson",
    role: "Head of Support",
    company: "GlobalRetail",
    avatar: "MJ",
    rating: 5,
  },
  {
    quote: "Multi-channel campaigns are now effortless. We reach customers on WhatsApp, Email, and SMS from one platform.",
    author: "Amira Hassan",
    role: "Marketing Director",
    company: "Nexus Solutions",
    avatar: "AH",
    rating: 5,
  },
]

export default function Testimonials() {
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
          <span className="text-primary-400 font-semibold mb-4 block">Testimonials</span>
          <h2 className="heading-2 text-white mb-4">
            Loved by <span className="gradient-text">enterprise teams</span>
          </h2>
          <p className="text-dark-300 text-lg max-w-2xl mx-auto">
            See how leading companies use Botbat to transform their customer communications.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.author}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              className="glass-card p-6 flex flex-col"
            >
              {/* Rating */}
              <div className="flex gap-1 mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-yellow-500 text-yellow-500" />
                ))}
              </div>

              {/* Quote */}
              <div className="relative flex-1 mb-6">
                <Quote className="absolute -top-2 -left-2 w-8 h-8 text-primary-500/20" />
                <p className="text-dark-200 relative z-10">
                  &ldquo;{testimonial.quote}&rdquo;
                </p>
              </div>

              {/* Author */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-semibold">
                  {testimonial.avatar}
                </div>
                <div>
                  <div className="text-white font-semibold">{testimonial.author}</div>
                  <div className="text-dark-400 text-sm">
                    {testimonial.role} at {testimonial.company}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

