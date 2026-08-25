# How RAG (Retrieval-Augmented Generation) Works in Botbat

## Overview

RAG (Retrieval-Augmented Generation) enhances AI chatbot responses by retrieving relevant information from a knowledge base before generating answers. This allows chatbots to provide accurate, context-aware responses based on uploaded documents, websites, or other knowledge sources.

## RAG Architecture

```mermaid
flowchart TD
  subgraph Botbat_Platform_NestJS["Botbat Platform (NestJS)"]
    direction TB
    AI_Chatbot_Service["AI Chatbot Service
- Intent Classification
- Tool Router"]
    RAG_Tool_Service["RAG Tool Service (MCP)
- Publishes queries to RabbitMQ
- Receives responses from RAG service"]
    AI_Chatbot_Service --> RAG_Tool_Service
    RAG_Tool_Service -- RabbitMQ --> RAG_External
  end

  subgraph RAG_External["RAG Service (External/Standalone)"]
    Document_Processing["Document Processing
- Chunk documents
- Generate embeddings
- Store in vector database"]
    Query_Processing["Query Processing
- Generate query embedding
- Vector similarity search
- Retrieve top-k chunks"]
    Vector_Database["Vector Database (Pinecone/Similar)
- Stores document chunks as vectors
- Enables semantic search"]
    Document_Processing --> Vector_Database
    Query_Processing --> Vector_Database
  end

  RAG_External -.-> RAG_External
```

## Two Main Flows

### 1. Document Ingestion Flow (Knowledge Base Setup)

This flow processes documents and makes them searchable:

```mermaid
sequenceDiagram
    participant User
    participant Platform
    participant S3
    participant RabbitMQ
    participant RAGService
    participant VectorDB

    User->>Platform: Upload Document (PDF, DOCX, TXT, etc.)
    Platform->>S3: Store document in ai-documents/{orgId}/{chatbotId}/{docId}/
    Platform->>Platform: Create AIChatbotDocument (status: UPLOADED)
    Platform->>RabbitMQ: Publish CHUNK_DOCUMENT message
    Platform->>User: "Document uploaded, processing..."

    RabbitMQ->>RAGService: CHUNK_DOCUMENT message
    RAGService->>S3: Download document
    RAGService->>RAGService: Extract text from document
    RAGService->>RAGService: Split into chunks (500-1000 chars, 50-100 overlap)
    RAGService->>RAGService: Generate embeddings for each chunk (OpenAI text-embedding-3-small)
    RAGService->>VectorDB: Store chunks as vectors with metadata
    RAGService->>RabbitMQ: Publish CHUNK_DOCUMENT response
    RabbitMQ->>Platform: Response received
    Platform->>Platform: Update document status to COMPLETED
    Platform->>User: "Document processed successfully (X chunks)"
```

**Steps in Detail:**

1. **Document Upload:**

   - User uploads document via Platform API
   - Document stored in S3: `ai-documents/{organizationId}/{chatbotId}/{documentId}/original/{filename}`
   - Platform creates `AIChatbotDocument` record with status `UPLOADED`

2. **Chunking Request:**

   - Platform publishes message to RabbitMQ queue `RAG.ChunkDocument`:
     ```typescript
     {
       type: "rag.chunk_document",
       requestId: "uuid",
       chatbotId: "chatbot-id",
       documentId: "doc-id",
       organizationId: "org-id",
       s3Key: "ai-documents/...",
       s3Url: "https://s3...",
       fileName: "document.pdf",
       mimeType: "application/pdf",
       metadata: {
         embeddingModel: "text-embedding-3-small",
         chunkSize: 1000,
         chunkOverlap: 100
       }
     }
     ```

3. **RAG Service Processing:**

   - Downloads document from S3
   - Extracts text (handles PDF, DOCX, TXT, HTML, etc.)
   - **Chunks the text:**
     - Splits into smaller pieces (typically 500-1000 characters)
     - Overlaps chunks by 50-100 characters for context preservation
     - Example: "This is a long document..." → ["This is a long...", "...long document about...", "...about RAG systems..."]
   - **Generates embeddings:**
     - Each chunk → embedding vector (1536 dimensions for text-embedding-3-small)
     - Embedding captures semantic meaning
   - **Stores in vector database:**
     - Each chunk stored as vector with metadata:
       - `chunkId`: Unique chunk identifier
       - `documentId`: Source document
       - `chatbotId`: Which chatbot owns this
       - `content`: Original text
       - `pageNumber`: Page number (if applicable)
       - `chunkIndex`: Position in document

4. **Response:**
   - RAG service publishes response to callback queue:
     ```typescript
     {
       requestId: "uuid",
       chatbotId: "chatbot-id",
       documentId: "doc-id",
       success: true,
       chunkCount: 42,
       metadata: {
         processingTime: 2500,
         embeddingModel: "text-embedding-3-small"
       }
     }
     ```
   - Platform updates document status to `COMPLETED`

### 2. Query Flow (Retrieval & Generation)

This flow retrieves relevant information and generates responses:

```mermaid
sequenceDiagram
    participant User
    participant Platform
    participant IntentClassifier
    participant RAGTool
    participant RabbitMQ
    participant RAGService
    participant VectorDB
    participant LLM

    User->>Platform: "What is RAG?"
    Platform->>IntentClassifier: Classify intent
    IntentClassifier->>IntentClassifier: LLM call (GPT-4o-mini)
    IntentClassifier->>Platform: Intent: KNOWLEDGE_QUERY, Tools: ["rag"]

    Platform->>RAGTool: Execute RAG query
    RAGTool->>RabbitMQ: Publish RAG_QUERY message
    RabbitMQ->>RAGService: RAG_QUERY message

    RAGService->>RAGService: Generate query embedding
    RAGService->>VectorDB: Vector similarity search
    VectorDB->>RAGService: Top 5 similar chunks (scores: 0.92, 0.87, 0.85, 0.82, 0.79)

    RAGService->>RAGService: Filter by similarity threshold (>= 0.7)
    RAGService->>RabbitMQ: Publish RAG_QUERY response
    RabbitMQ->>Platform: Response with chunks

    Platform->>LLM: Generate response with context
    Note over LLM: Prompt: "Based on this context:\n{chunks}\n\nUser question: {query}"
    LLM->>Platform: Generated response
    Platform->>User: "RAG (Retrieval-Augmented Generation) is..."
```

**Steps in Detail:**

1. **User Query:**

   - User asks question: "What is RAG?"
   - Message flows through workflow to AI node executor

2. **Intent Classification:**

   - Intent classifier analyzes message
   - Determines: `KNOWLEDGE_QUERY` intent
   - Detects required tool: `["rag"]`
   - Confidence: 0.95

3. **RAG Tool Execution:**

   - Tool router routes to RAG tool
   - RAG tool publishes query to RabbitMQ:
     ```typescript
     {
       type: "rag.query",
       requestId: "uuid",
       chatbotId: "chatbot-id",
       conversationId: "conv-id",
       query: "What is RAG?",
       maxResults: 5,
       similarityThreshold: 0.7,
       metadata: {
         organizationId: "org-id",
         customerId: "customer-id"
       }
     }
     ```

4. **RAG Service Query Processing:**

   - **Generate query embedding:**

     - Convert query "What is RAG?" → embedding vector (1536 dimensions)
     - Same embedding model as documents (text-embedding-3-small)

   - **Vector similarity search:**

     - Search vector database for chunks with similar embeddings
     - Uses cosine similarity (measures angle between vectors)
     - Returns top-k chunks (default: 5) sorted by similarity score
     - Example results:
       ```
       Chunk 1: "RAG (Retrieval-Augmented Generation) is a technique..." (score: 0.92)
       Chunk 2: "RAG combines retrieval and generation..." (score: 0.87)
       Chunk 3: "The retrieval step finds relevant documents..." (score: 0.85)
       Chunk 4: "Embeddings capture semantic meaning..." (score: 0.82)
       Chunk 5: "Vector databases enable fast similarity search..." (score: 0.79)
       ```

   - **Filter by threshold:**
     - Only return chunks with similarity >= 0.7
     - All 5 chunks pass threshold in this example

5. **Response Assembly:**

   - RAG service publishes response:
     ```typescript
     {
       requestId: "uuid",
       chatbotId: "chatbot-id",
       conversationId: "conv-id",
       results: [
         {
           content: "RAG (Retrieval-Augmented Generation) is a technique...",
           source: "document-id-1",
           score: 0.92,
           metadata: {
             chunkId: "chunk-123",
             documentId: "doc-1",
             pageNumber: 1
           }
         },
         // ... 4 more chunks
       ],
       queryTime: 150
     }
     ```

6. **LLM Response Generation:**

   - Platform receives RAG results
   - Constructs prompt for LLM:

     ```
     System: You are a helpful assistant. Answer questions based on the provided context.

     Context:
     [Chunk 1]: RAG (Retrieval-Augmented Generation) is a technique...
     [Chunk 2]: RAG combines retrieval and generation...
     [Chunk 3]: The retrieval step finds relevant documents...

     User Question: What is RAG?

     Answer:
     ```

   - LLM generates response using context
   - Response includes source citations if configured

7. **Final Response:**
   - Platform sends response to user
   - Response includes:
     - Natural language answer
     - Source references (optional)
     - Confidence indicators (optional)

## Key Concepts

### Embeddings

**What are embeddings?**

- Numerical representations of text that capture semantic meaning
- Similar concepts have similar vectors (close in vector space)
- Example: "dog" and "puppy" have similar embeddings

**How are they generated?**

- Using embedding models (OpenAI's `text-embedding-3-small`, `text-embedding-3-large`)
- Input: text chunk → Output: vector (array of numbers, e.g., 1536 dimensions)

**Why use embeddings?**

- Enables semantic search (finds meaning, not just keywords)
- "What is RAG?" finds chunks about "Retrieval-Augmented Generation" even if exact phrase isn't present

### Vector Similarity Search

**How it works:**

1. Query embedding compared to all chunk embeddings
2. Cosine similarity calculated (measures angle between vectors)
3. Higher similarity = more relevant
4. Returns top-k most similar chunks

**Example:**

```
Query: "How does RAG work?"
Chunk 1: "RAG retrieves relevant documents..." → Score: 0.95 (very relevant)
Chunk 2: "Machine learning models..." → Score: 0.45 (not relevant)
Chunk 3: "The retrieval step finds documents..." → Score: 0.88 (relevant)
```

### Chunking Strategy

**Why chunk documents?**

- LLMs have token limits (context windows)
- Large documents can't fit in one prompt
- Chunks allow retrieving only relevant parts

**Chunking parameters:**

- **Chunk size:** 500-1000 characters (balance between context and granularity)
- **Chunk overlap:** 50-100 characters (preserves context across boundaries)
- **Chunking method:**
  - Sentence-based (split on sentences)
  - Paragraph-based (split on paragraphs)
  - Sliding window (fixed size with overlap)

**Example:**

```
Document: "RAG is a technique. It combines retrieval and generation. The retrieval step finds relevant documents. The generation step creates responses."

Chunks (size: 50, overlap: 10):
- Chunk 1: "RAG is a technique. It combines retrieval and generation."
- Chunk 2: "retrieval and generation. The retrieval step finds relevant documents."
- Chunk 3: "finds relevant documents. The generation step creates responses."
```

## RabbitMQ Message Flow

### Queues

**Request Queues (Platform → RAG Service):**

- `RAG.Query` - Knowledge base queries
- `RAG.ChunkDocument` - Document processing
- `RAG.ChunkWebsite` - Website URL processing
- `RAG.DeleteDocument` - Document deletion
- `RAG.UpdateEmbeddings` - Re-generate embeddings

**Response Queues (RAG Service → Platform):**

- `rag.responses.{organizationId}` - Callback queue for responses

### Message Flow Pattern

````
```mermaid
flowchart TD
  subgraph BotbatPlatform["Botbat Platform"]
    AIAgent["AI Chatbot Service<br>(Intent Classification,<br>Tool Router)"]
    RAGTool["RAG Tool Service (MCP)<br>Publishes queries<br>Receives responses"]
  end

  subgraph RabbitMQCluster["RabbitMQ"]
    MQ["Message Broker"]
  end

  subgraph RAGService["RAG Service (Standalone/External)"]
    DocProc["Document Processing<br>- Chunk documents<br>- Generate embeddings<br>- Store in vector DB"]
    QueryProc["Query Processing<br>- Generate query embedding<br>- Vector similarity search<br>- Retrieve top-k chunks"]
    VectorDB["Vector Database<br>(Pinecone/Weaviate/Qdrant/Chroma)"]
  end

  %% Connections
  AIAgent -- "Sends/Routes Query" --> RAGTool
  RAGTool -- "Publishes Requests" --> MQ
  MQ -- "Delivers Requests" --> DocProc
  MQ -- "Delivers Requests" --> QueryProc
  DocProc -- "Stores vectors" --> VectorDB
  QueryProc -- "Reads vectors" --> VectorDB
  QueryProc -- "Publishes Responses" --> MQ
  MQ -- "Delivers Responses" --> RAGTool
  RAGTool -- "Returns to Platform" --> AIAgent
````

```

## Data Storage

### S3 Structure

```

ai-documents/
{organizationId}/
{chatbotId}/
{documentId}/
original/
{filename}.pdf
chunks/ # Optional: if RAG service stores chunks
{chunkId}.json

```

### Vector Database

**What is stored:**
- Vector embeddings (1536-dimensional arrays)
- Metadata (documentId, chunkId, content, pageNumber, etc.)
- Indexed for fast similarity search

**Vector Database Options:**
- Pinecone (managed service)
- Weaviate (self-hosted)
- Qdrant (self-hosted)
- Chroma (lightweight)

## Current Implementation Status

### ✅ Implemented

1. **Document Upload:**
   - Platform accepts document uploads
   - Stores in S3
   - Publishes chunking requests

2. **RAG Tool Integration:**
   - RAG tool service (MCP)
   - RabbitMQ message publishing
   - Intent-based routing

3. **Message Contracts:**
   - Request/response message formats
   - RabbitMQ topic definitions

4. **Mock RAG Service:**
   - Standalone service for testing
   - Consumes RabbitMQ messages
   - Generates mock responses

### 🚧 In Progress / TODO

1. **Real RAG Service:**
   - Actual document chunking
   - Embedding generation
   - Vector database integration
   - Similarity search implementation

2. **Response Handling:**
   - Request-response pattern (currently fire-and-forget)
   - Response correlation
   - Timeout handling

3. **LLM Integration:**
   - Actual LLM calls for response generation
   - Context injection
   - Source citation

4. **Website Chunking:**
   - Web crawling
   - HTML extraction
   - Content chunking

## Example: Complete RAG Flow

### Scenario: User asks about company policy

1. **Setup (One-time):**
   - Admin uploads "Company Policy.pdf" to chatbot
   - Document chunked into 50 chunks
   - Embeddings generated and stored

2. **Query:**
   - User: "What is the refund policy?"
   - Intent: `KNOWLEDGE_QUERY`
   - Tool: `rag_query`

3. **Retrieval:**
   - Query embedding generated
   - Vector search finds 3 relevant chunks:
     - Chunk 23: "Refund Policy: Customers can request refunds within 30 days..." (0.94)
     - Chunk 24: "Refund requests must include order number..." (0.87)
     - Chunk 25: "Refunds are processed within 5-7 business days..." (0.82)

4. **Generation:**
   - LLM receives chunks as context
   - Generates response: "According to our refund policy, customers can request refunds within 30 days of purchase. Refund requests must include the order number, and refunds are typically processed within 5-7 business days."

5. **Response:**
   - User receives answer with source reference

## Benefits of RAG

1. **Accuracy:** Responses based on actual documents, not training data
2. **Up-to-date:** Knowledge base can be updated without retraining
3. **Transparency:** Source citations show where information came from
4. **Customization:** Each chatbot has its own knowledge base
5. **Scalability:** Can handle large document collections

## Performance Considerations

- **Query latency:** Target < 500ms for retrieval
- **Chunking time:** Depends on document size (PDF parsing can be slow)
- **Embedding generation:** ~100-200ms per chunk
- **Vector search:** Optimized with proper indexing (Pinecone, etc.)

## Security & Privacy

- Documents scoped by `organizationId` and `chatbotId`
- Vector database filters by chatbot
- S3 access controlled via IAM
- No cross-organization data leakage

## Next Steps

1. Implement real RAG service with:
   - Document parsing (PDF, DOCX, etc.)
   - Text chunking
   - Embedding generation
   - Vector database (Pinecone/Weaviate)
   - Similarity search

2. Integrate LLM for response generation:
   - OpenAI/Anthropic API calls
   - Context injection
   - Source citation

3. Add website crawling:
   - Web scraping
   - Content extraction
   - Chunking and embedding

4. Implement request-response pattern:
   - Correlation IDs
   - Response waiting
   - Timeout handling

```











