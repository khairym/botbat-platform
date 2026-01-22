# Botbat Web - Enterprise Marketing Website

A modern, enterprise-grade marketing website for the Botbat CPaaS (Communications Platform as a Service) platform.

## 🚀 Quick Start

```bash
# Install dependencies
yarn install

# Start development server
yarn dev

# Build for production
yarn build

# Start production server
yarn start
```

The development server runs at [http://localhost:3100](http://localhost:3100)

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Fonts**: Inter (via next/font)

## 📁 Project Structure

```
botbat-web/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── about/             # About page
│   │   ├── contact/           # Contact page
│   │   ├── docs/              # Documentation hub
│   │   │   ├── api/           # API reference
│   │   │   └── architecture/  # System architecture
│   │   ├── features/          # Feature pages
│   │   │   ├── messaging/     # Omni-channel messaging
│   │   │   ├── workflows/     # Workflow studio
│   │   │   ├── chatbots/      # AI chatbots
│   │   │   ├── cdp/           # Customer data platform
│   │   │   └── campaigns/     # Campaign manager
│   │   ├── pricing/           # Pricing page
│   │   ├── solutions/         # Industry solutions
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Homepage
│   │   └── globals.css        # Global styles
│   ├── components/            # React components
│   │   ├── home/             # Homepage sections
│   │   │   ├── Hero.tsx
│   │   │   ├── Channels.tsx
│   │   │   ├── Features.tsx
│   │   │   ├── Workflow.tsx
│   │   │   ├── Stats.tsx
│   │   │   ├── Testimonials.tsx
│   │   │   └── CTA.tsx
│   │   └── layout/           # Layout components
│   │       ├── Navbar.tsx
│   │       └── Footer.tsx
│   └── lib/                  # Utilities
│       └── utils.ts
├── public/                   # Static assets
├── tailwind.config.ts       # Tailwind configuration
├── next.config.js           # Next.js configuration
└── package.json
```

## 🎨 Design System

### Colors

The design uses a dark theme with violet/indigo primary colors and cyan accents:

- **Primary**: Deep violet spectrum (#8b5cf6 - #4c1d95)
- **Accent**: Electric cyan (#06b6d4 - #22d3ee)
- **Dark backgrounds**: Slate spectrum (#0f172a - #020617)
- **Success**: Green (#22c55e)

### Typography

- **Display**: Cabinet Grotesk (fallback to system)
- **Sans**: Inter
- **Mono**: JetBrains Mono

### Components

- **Glass Cards**: Frosted glass effect with blur
- **Gradient Text**: Animated gradient text
- **Glow Effects**: Subtle glow on interactive elements
- **Mesh Background**: Radial gradient overlays

## 📄 Pages

| Page | Route | Description |
|------|-------|-------------|
| Home | `/` | Landing page with hero, features, testimonials |
| Pricing | `/pricing` | Plan comparison and pricing |
| Solutions | `/solutions` | Industry-specific solutions |
| About | `/about` | Company information |
| Contact | `/contact` | Contact form and info |
| **Feature Pages** | | |
| Messaging | `/features/messaging` | Omni-channel messaging |
| Workflows | `/features/workflows` | Visual workflow studio |
| Chatbots | `/features/chatbots` | AI-powered chatbots |
| CDP | `/features/cdp` | Customer data platform |
| Campaigns | `/features/campaigns` | Campaign management |
| **Documentation** | | |
| Docs Hub | `/docs` | Documentation index |
| Architecture | `/docs/architecture` | System architecture |
| API Reference | `/docs/api` | REST API documentation |

## 🔧 Configuration

### Environment Variables

Create a `.env.local` file for local development:

```env
# Analytics (optional)
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX

# API endpoints (if needed)
NEXT_PUBLIC_API_URL=https://api.botbat.com
```

### Tailwind Config

The Tailwind configuration includes:
- Custom color palette
- Extended animations (float, gradient, slide)
- Glass morphism utilities
- Mesh gradient backgrounds

## 🚀 Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Deploy automatically

### Docker

```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile
COPY . .
RUN yarn build

FROM node:18-alpine AS runner
WORKDIR /app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
CMD ["yarn", "start"]
```

### Static Export

```bash
# Add to next.config.js: output: 'export'
yarn build
# Deploy the 'out' folder to any static host
```

## 📊 Performance

- **Lighthouse Score**: 95+ (Performance, Accessibility, Best Practices, SEO)
- **First Contentful Paint**: < 1s
- **Time to Interactive**: < 2s
- **Core Web Vitals**: All green

## 🔗 Integration with Platform

This marketing website is designed to integrate with the Botbat platform:

- **botbat-apis**: Backend NestJS services
- **botbat-console**: Admin dashboard (React)
- **botbat-cart**: E-commerce frontend (Next.js)

### API Documentation

The documentation pages reference the actual platform APIs and architecture from `botbat-apis`.

## 📝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `yarn lint` and `yarn build`
5. Submit a pull request

## 📜 License

MIT License - see [LICENSE](LICENSE) for details.

---

Built with ❤️ by the Botbat Team

