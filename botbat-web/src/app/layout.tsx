import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-geist-sans',
})

export const metadata: Metadata = {
  title: 'Botbat - Enterprise Communications Platform',
  description: 'Multi-tenant CPaaS platform for omni-channel messaging, AI chatbots, workflow automation, and customer engagement at scale.',
  keywords: ['CPaaS', 'Communications', 'WhatsApp', 'SMS', 'Email', 'Chatbot', 'AI', 'Automation', 'Enterprise'],
  authors: [{ name: 'Botbat Team' }],
  openGraph: {
    title: 'Botbat - Enterprise Communications Platform',
    description: 'Multi-tenant CPaaS platform for omni-channel messaging, AI chatbots, workflow automation, and customer engagement at scale.',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Botbat - Enterprise Communications Platform',
    description: 'Multi-tenant CPaaS platform for omni-channel messaging, AI chatbots, workflow automation, and customer engagement at scale.',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans`}>
        <div className="relative min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            {children}
          </main>
          <Footer />
        </div>
      </body>
    </html>
  )
}

