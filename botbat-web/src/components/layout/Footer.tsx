import Link from 'next/link'
import { 
  MessageSquare, Workflow, Bot, Users, 
  ShoppingCart, Headphones, BarChart3, Zap,
  Twitter, Linkedin, Github, Youtube
} from 'lucide-react'

const footerLinks = {
  product: {
    title: 'Product',
    links: [
      { name: 'Omni-Channel Messaging', href: '/features/messaging' },
      { name: 'Workflow Studio', href: '/features/workflows' },
      { name: 'AI Chatbots', href: '/features/chatbots' },
      { name: 'Customer Data Platform', href: '/features/cdp' },
      { name: 'Campaign Manager', href: '/features/campaigns' },
      { name: 'Contact Center', href: '/features/contact-center' },
      { name: 'E-commerce', href: '/features/ecommerce' },
    ],
  },
  resources: {
    title: 'Resources',
    links: [
      { name: 'Documentation', href: '/docs' },
      { name: 'API Reference', href: '/docs/api' },
      { name: 'System Architecture', href: '/docs/architecture' },
      { name: 'Changelog', href: '/changelog' },
      { name: 'Status', href: '/status' },
    ],
  },
  company: {
    title: 'Company',
    links: [
      { name: 'About Us', href: '/about' },
      { name: 'Careers', href: '/careers' },
      { name: 'Contact', href: '/contact' },
      { name: 'Partners', href: '/partners' },
    ],
  },
  legal: {
    title: 'Legal',
    links: [
      { name: 'Privacy Policy', href: '/privacy' },
      { name: 'Terms of Service', href: '/terms' },
      { name: 'Security', href: '/security' },
      { name: 'GDPR', href: '/gdpr' },
    ],
  },
}

const socialLinks = [
  { name: 'Twitter', href: 'https://twitter.com/botbat', icon: Twitter },
  { name: 'LinkedIn', href: 'https://linkedin.com/company/botbat', icon: Linkedin },
  { name: 'GitHub', href: 'https://github.com/botbat', icon: Github },
  { name: 'YouTube', href: 'https://youtube.com/botbat', icon: Youtube },
]

export default function Footer() {
  return (
    <footer className="bg-dark-950 border-t border-dark-800/50">
      {/* Main Footer */}
      <div className="section-container py-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link href="/" className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
                <span className="text-white font-bold text-lg">B</span>
              </div>
              <span className="text-xl font-bold text-white">Botbat</span>
            </Link>
            <p className="text-dark-400 text-sm mb-6 max-w-xs">
              Enterprise-grade Communications Platform as a Service for modern businesses.
            </p>
            <div className="flex space-x-4">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-dark-800 flex items-center justify-center text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Links Columns */}
          {Object.entries(footerLinks).map(([key, section]) => (
            <div key={key}>
              <h3 className="text-white font-semibold mb-4">{section.title}</h3>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="text-dark-400 hover:text-white text-sm transition-colors"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-dark-800/50">
        <div className="section-container py-6 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <p className="text-dark-500 text-sm">
            © {new Date().getFullYear()} Botbat. All rights reserved.
          </p>
          <div className="flex items-center space-x-6">
            <span className="text-dark-500 text-sm flex items-center">
              <span className="w-2 h-2 bg-success-500 rounded-full mr-2 animate-pulse" />
              All systems operational
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}

