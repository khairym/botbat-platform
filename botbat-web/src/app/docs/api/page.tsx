'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowLeft, Code, Lock, Zap } from 'lucide-react'

const endpoints = [
  {
    category: 'Authentication',
    endpoints: [
      { method: 'POST', path: '/auth/login', description: 'Authenticate user' },
      { method: 'POST', path: '/auth/refresh', description: 'Refresh access token' },
      { method: 'POST', path: '/auth/logout', description: 'Invalidate session' },
    ],
  },
  {
    category: 'Organizations',
    endpoints: [
      { method: 'GET', path: '/organizations', description: 'List organizations' },
      { method: 'POST', path: '/organizations', description: 'Create organization' },
      { method: 'GET', path: '/organizations/:id', description: 'Get organization details' },
      { method: 'PUT', path: '/organizations/:id', description: 'Update organization' },
    ],
  },
  {
    category: 'Workflows',
    endpoints: [
      { method: 'GET', path: '/workflow', description: 'List workflows' },
      { method: 'POST', path: '/workflow', description: 'Create workflow' },
      { method: 'GET', path: '/workflow/:id', description: 'Get workflow details' },
      { method: 'PUT', path: '/workflow/:id', description: 'Update workflow' },
      { method: 'POST', path: '/workflow/:id/publish', description: 'Publish workflow' },
      { method: 'PUT', path: '/workflow/:id/nodes', description: 'Update workflow nodes' },
    ],
  },
  {
    category: 'Campaigns',
    endpoints: [
      { method: 'GET', path: '/campaigns', description: 'List campaigns' },
      { method: 'POST', path: '/campaigns', description: 'Create campaign' },
      { method: 'GET', path: '/campaigns/:id', description: 'Get campaign details' },
      { method: 'POST', path: '/campaigns/:id/execute', description: 'Execute campaign' },
      { method: 'POST', path: '/campaigns/:id/pause', description: 'Pause campaign' },
    ],
  },
  {
    category: 'Templates',
    endpoints: [
      { method: 'GET', path: '/templates', description: 'List templates' },
      { method: 'POST', path: '/templates', description: 'Create template' },
      { method: 'POST', path: '/templates/:id/submit-approval', description: 'Submit for approval' },
      { method: 'POST', path: '/templates/:id/deploy/:channelId', description: 'Deploy to channel' },
    ],
  },
  {
    category: 'CDP Profiles',
    endpoints: [
      { method: 'GET', path: '/cdp/profiles', description: 'Search profiles' },
      { method: 'POST', path: '/cdp/profiles', description: 'Create profile' },
      { method: 'GET', path: '/cdp/profiles/:id', description: 'Get profile' },
      { method: 'PUT', path: '/cdp/profiles/:id', description: 'Update profile' },
    ],
  },
  {
    category: 'Billing',
    endpoints: [
      { method: 'GET', path: '/billing/plans', description: 'List available plans' },
      { method: 'GET', path: '/billing/subscription', description: 'Get current subscription' },
      { method: 'POST', path: '/billing/subscribe', description: 'Subscribe to plan' },
      { method: 'GET', path: '/billing/usage', description: 'Get usage statistics' },
    ],
  },
]

const methodColors: Record<string, string> = {
  GET: 'bg-green-500/20 text-green-400',
  POST: 'bg-blue-500/20 text-blue-400',
  PUT: 'bg-yellow-500/20 text-yellow-400',
  DELETE: 'bg-red-500/20 text-red-400',
  PATCH: 'bg-purple-500/20 text-purple-400',
}

export default function APIPage() {
  return (
    <div className="min-h-screen pt-20">
      <div className="section-container py-16">
        {/* Breadcrumb */}
        <Link href="/docs" className="inline-flex items-center text-dark-400 hover:text-white mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Documentation
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="heading-1 text-white mb-6">API Reference</h1>
          <p className="text-dark-300 text-xl mb-12 max-w-3xl">
            Complete REST API documentation for integrating with the Botbat platform.
            All endpoints require authentication and organization context.
          </p>
        </motion.div>

        {/* Quick Info */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-16"
        >
          <div className="grid md:grid-cols-3 gap-6">
            <div className="glass-card p-6">
              <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center mb-4">
                <Code className="w-6 h-6 text-primary-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Base URL</h3>
              <code className="text-sm text-accent-400 bg-dark-900 px-3 py-1 rounded">
                https://api.botbat.com/api/v1
              </code>
            </div>
            <div className="glass-card p-6">
              <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center mb-4">
                <Lock className="w-6 h-6 text-primary-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Authentication</h3>
              <code className="text-sm text-accent-400 bg-dark-900 px-3 py-1 rounded">
                Bearer &lt;jwt-token&gt;
              </code>
            </div>
            <div className="glass-card p-6">
              <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-primary-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Content Type</h3>
              <code className="text-sm text-accent-400 bg-dark-900 px-3 py-1 rounded">
                application/json
              </code>
            </div>
          </div>
        </motion.section>

        {/* Required Headers */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-16"
        >
          <h2 className="heading-3 text-white mb-6">Required Headers</h2>
          <div className="glass-card p-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="text-left py-3 px-4 text-dark-300 font-medium">Header</th>
                  <th className="text-left py-3 px-4 text-dark-300 font-medium">Description</th>
                  <th className="text-left py-3 px-4 text-dark-300 font-medium">Required</th>
                </tr>
              </thead>
              <tbody className="text-dark-400">
                <tr className="border-b border-dark-800">
                  <td className="py-3 px-4"><code className="text-accent-400">Authorization</code></td>
                  <td className="py-3 px-4">Bearer token from Keycloak</td>
                  <td className="py-3 px-4"><span className="text-success-400">Yes</span></td>
                </tr>
                <tr className="border-b border-dark-800">
                  <td className="py-3 px-4"><code className="text-accent-400">x-organization-id</code></td>
                  <td className="py-3 px-4">Organization UUID for multi-tenant context</td>
                  <td className="py-3 px-4"><span className="text-success-400">Yes*</span></td>
                </tr>
                <tr className="border-b border-dark-800">
                  <td className="py-3 px-4"><code className="text-accent-400">Content-Type</code></td>
                  <td className="py-3 px-4">Must be application/json for POST/PUT requests</td>
                  <td className="py-3 px-4"><span className="text-success-400">Yes</span></td>
                </tr>
                <tr>
                  <td className="py-3 px-4"><code className="text-accent-400">Accept-Language</code></td>
                  <td className="py-3 px-4">Response message localization (en, ar)</td>
                  <td className="py-3 px-4"><span className="text-dark-500">Optional</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </motion.section>

        {/* Endpoints */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-8"
        >
          <h2 className="heading-3 text-white mb-6">Endpoints</h2>
          
          {endpoints.map((category) => (
            <div key={category.category} className="glass-card overflow-hidden">
              <div className="bg-dark-800/50 px-6 py-4 border-b border-dark-700">
                <h3 className="text-lg font-semibold text-white">{category.category}</h3>
              </div>
              <div className="divide-y divide-dark-800">
                {category.endpoints.map((endpoint) => (
                  <div key={`${endpoint.method}-${endpoint.path}`} className="px-6 py-4 flex items-center gap-4">
                    <span className={`px-3 py-1 rounded text-xs font-bold ${methodColors[endpoint.method]}`}>
                      {endpoint.method}
                    </span>
                    <code className="text-dark-200 flex-1 font-mono text-sm">{endpoint.path}</code>
                    <span className="text-dark-400 text-sm">{endpoint.description}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </motion.section>

        {/* Example Request */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-16"
        >
          <h2 className="heading-3 text-white mb-6">Example Request</h2>
          <div className="glass-card p-6">
            <pre className="text-sm text-dark-300 overflow-x-auto">
{`curl -X GET "https://api.botbat.com/api/v1/workflows" \\
  -H "Authorization: Bearer eyJhbGciOiJSUzI1NiIsInR5..." \\
  -H "x-organization-id: 550e8400-e29b-41d4-a716-446655440000" \\
  -H "Content-Type: application/json" \\
  -H "Accept-Language: en"

# Response
{
  "status": 200,
  "message": "Data retrieved successfully",
  "data": {
    "items": [
      {
        "id": "workflow-uuid",
        "name": "Customer Support Bot",
        "status": "ACTIVE",
        "createdAt": "2024-01-01T00:00:00Z"
      }
    ],
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}`}
            </pre>
          </div>
        </motion.section>
      </div>
    </div>
  )
}

