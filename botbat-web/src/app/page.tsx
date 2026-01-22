import Hero from '@/components/home/Hero'
import Features from '@/components/home/Features'
import Channels from '@/components/home/Channels'
import Workflow from '@/components/home/Workflow'
import Stats from '@/components/home/Stats'
import Testimonials from '@/components/home/Testimonials'
import CTA from '@/components/home/CTA'

export default function Home() {
  return (
    <>
      <Hero />
      <Channels />
      <Features />
      <Workflow />
      <Stats />
      <Testimonials />
      <CTA />
    </>
  )
}

