# Botbat RAG Service

A standalone RAG (Retrieval Augmented Generation) service wrapper that consumes RabbitMQ messages, generates mock/static responses, and publishes responses back to callback queues. This service enables end-to-end testing of the RAG integration flow.

## Features

- Consumes RabbitMQ messages for all RAG operations:
  - RAG Query
  - Chunk Document
  - Chunk Website
  - Delete Document
  - Update Embeddings
- Generates realistic mock responses with sample chunks
- Publishes responses to callback queues for the platform to consume
- Handles graceful shutdown and error recovery

## Prerequisites

- Node.js 18+ and npm/yarn
- RabbitMQ server running (default: `amqp://localhost:5672`)

## Installation

1. Install dependencies:
```bash
npm install
# or
yarn install
```

2. Copy `.env.example` to `.env` and configure:
```bash
cp .env.example .env
```

3. Update `.env` with your RabbitMQ configuration:
```
RABBITMQ_URL=amqp://localhost:5672
RABBITMQ_USERNAME=your_username  # Optional
RABBITMQ_PASSWORD=your_password  # Optional
LOG_LEVEL=info
```

## Building

Build TypeScript to JavaScript:
```bash
npm run build
```

## Running

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

## Message Flow

1. Platform publishes RAG request to RabbitMQ queue (e.g., `RAG.Query`)
2. RAG Service consumes the message
3. Service generates mock response with sample data
4. Service publishes response to callback queue: `rag.responses.{organizationId}`
5. Platform consumes response from callback queue

## Mock Responses

### RAG Query
Returns 3-5 mock chunks with:
- Realistic similarity scores (0.7-0.95)
- Query-specific content
- Proper metadata (documentId, chunkId, pageNumber)

### Chunk Document
Returns success response with:
- Random chunk count (8-20 chunks)
- Processing time (1.5-2.5 seconds)
- Embedding model information

### Chunk Website
Returns success response with:
- Random pages crawled (5-20 pages)
- Total chunks (pages × 3-10 chunks per page)
- Processing time (2-5 seconds)

### Delete Document / Update Embeddings
Returns simple success responses

## Queue Names

**Consumer Queues:**
- `RAG.Query`
- `RAG.ChunkDocument`
- `RAG.ChunkWebsite`
- `RAG.DeleteDocument`
- `RAG.UpdateEmbeddings`

**Publisher Queues (Callback):**
- `rag.responses.{organizationId}`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `RABBITMQ_URL` | RabbitMQ connection URL | `amqp://localhost:5672` |
| `RABBITMQ_USERNAME` | RabbitMQ username (optional) | - |
| `RABBITMQ_PASSWORD` | RabbitMQ password (optional) | - |
| `LOG_LEVEL` | Logging level | `info` |

## Development

Watch mode for TypeScript compilation:
```bash
npm run watch
```

## License

ISC

