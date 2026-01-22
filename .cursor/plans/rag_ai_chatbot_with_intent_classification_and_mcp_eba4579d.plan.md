---
name: RAG AI Chatbot with Intent Classification and MCP
overview: Build a RAG AI chatbot management module with LLM-based intent classification that routes user queries to appropriate tools (RAG/knowledge-base, Ecommerce/Botbat Cart) using MCP (Model Context Protocol). The platform embeds MCP servers for tool integration while keeping RAG service external. Botbat Cart is integrated as an external standalone service.
todos:
  - id: schema-rag-models
    content: Add RAG chatbot models to Prisma schema including RAGChatbotIntent for intent tracking, and create migration
    status: completed
  - id: intent-classifier
    content: Create IntentClassifierService with LLM-based intent classification (KNOWLEDGE_QUERY, ECOMMERCE_QUERY, GENERAL, MIXED)
    status: completed
  - id: mcp-interface
    content: Create MCP protocol interfaces (MCPTool, ToolContext, ToolResult) and base MCP server structure
    status: completed
  - id: mcp-server
    content: Implement MCPServerService with tool discovery, execution orchestration, and response formatting
    status: completed
    dependencies:
      - mcp-interface
  - id: tool-registry
    content: Create ToolRegistryService for tool registration, discovery, validation, and routing
    status: completed
    dependencies:
      - mcp-interface
  - id: rag-tool-mcp
    content: Implement RAGToolService as MCP tool that publishes to RabbitMQ and handles RAG responses
    status: completed
    dependencies:
      - mcp-interface
      - tool-registry
  - id: ecommerce-tool-mcp
    content: Implement EcommerceToolService as MCP tool with operations (search, get_product, add_to_cart, checkout, get_orders)
    status: completed
    dependencies:
      - mcp-interface
      - tool-registry
  - id: botbat-cart-client
    content: Create BotbatCartClient for HTTP integration with external Botbat Cart service (storeId, chatbotId context)
    status: completed
  - id: cdp-tool-mcp
    content: Implement CDPToolService as MCP tool for CDP integration (profile updates, event tracking)
    status: completed
    dependencies:
      - mcp-interface
      - tool-registry
  - id: tool-router
    content: Create ToolRouterService that receives intent results and orchestrates tool execution via MCP
    status: completed
    dependencies:
      - intent-classifier
      - mcp-server
      - tool-registry
  - id: chatbot-service-enhanced
    content: Enhance RAGChatbotService with intent classification flow and MCP tool integration
    status: completed
    dependencies:
      - intent-classifier
      - tool-router
  - id: rabbitmq-rag-integration
    content: Update RabbitMQ contracts and RAG queue service to work with MCP tool calls
    status: completed
    dependencies:
      - rag-tool-mcp
  - id: rag-controller-enhanced
    content: Update RAGChatbotController to support intent classification and MCP tool execution in chat endpoint
    status: completed
    dependencies:
      - chatbot-service-enhanced
  - id: integration-docs-mcp
    content: Update integration documentation with MCP protocol details, intent classification flow, and Botbat Cart integration
    status: completed
    dependencies:
      - mcp-server
      - botbat-cart-client
---

# RAG AI Chatbot with Intent Classification and MCP Integration

## Overview

This module enables AI chatbots with intelligent intent classification that automatically routes user queries to the appropriate tool (RAG knowledge-base or Ecommerce/Botbat Cart) using MCP (Model Context Protocol). The platform embeds MCP servers for tool management while keeping RAG service external.

## Architecture

### System Components

```javascript
┌─────────────────────────────────────────────────────────────┐
│                    Botbat Platform (NestJS)                  │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐   │
│  │     RAG Chatbot Management Module                     │   │
│  │  - Chatbot CRUD                                      │   │
│  │  - Intent Classification (LLM)                       │   │
│  │  - Tool Router                                       │   │
│  └──────────────────────────────────────────────────────┘   │
│                          │                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │     MCP Server Layer                                 │   │
│  │  - MCP Protocol Handler                              │   │
│  │  - Tool Registry                                     │   │
│  │  - Tool Execution Engine                             │   │
│  └──────────────────────────────────────────────────────┘   │
│         │              │              │                      │
│         ▼              ▼              ▼                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                 │
│  │ RAG Tool │  │Ecommerce │  │  CDP     │                 │
│  │ (MCP)    │  │  Tool    │  │  Tool    │                 │
│  └──────────┘  └──────────┘  └──────────┘                 │
│       │              │                                      │
│       │ RabbitMQ     │ HTTP/REST                            │
│       ▼              ▼                                      │
└─────────────────────────────────────────────────────────────┘
       │              │
       ▼              ▼
┌──────────────┐  ┌──────────────┐
│ RAG Service │  │ Botbat Cart  │
│  (External) │  │  (External)  │
└──────────────┘  └──────────────┘
```



### Intent Classification Flow

```mermaid
sequenceDiagram
    participant User
    participant Platform
    participant IntentClassifier
    participant ToolRouter
    participant MCP
    participant RAGService
    participant BotbatCart

    User->>Platform: Send Message
    Platform->>IntentClassifier: Classify Intent
    IntentClassifier->>IntentClassifier: LLM Call
    IntentClassifier->>Platform: Intent + Confidence
    Platform->>ToolRouter: Route Based on Intent
    ToolRouter->>MCP: Execute Tool Call
    
    alt Intent: Knowledge Query
        MCP->>RAGService: RAG Query (RabbitMQ)
        RAGService->>RAGService: Process RAG
        RAGService->>MCP: RAG Response
    else Intent: Ecommerce Query
        MCP->>BotbatCart: Ecommerce API Call
        BotbatCart->>MCP: Ecommerce Response
    end
    
    MCP->>Platform: Tool Response
    Platform->>User: Final Response
```



### MCP Tool Integration Flow

```mermaid
sequenceDiagram
    participant Chatbot
    participant MCPHandler
    participant ToolRegistry
    participant RAGTool
    participant EcommerceTool
    participant ExternalServices

    Chatbot->>MCPHandler: Tool Call Request
    MCPHandler->>ToolRegistry: Resolve Tool
    ToolRegistry->>ToolRegistry: Validate & Route
    
    alt RAG Tool
        ToolRegistry->>RAGTool: Execute
        RAGTool->>ExternalServices: RabbitMQ Message
        ExternalServices->>RAGTool: Response
    else Ecommerce Tool
        ToolRegistry->>EcommerceTool: Execute
        EcommerceTool->>ExternalServices: HTTP Request
        ExternalServices->>EcommerceTool: Response
    end
    
    RAGTool/EcommerceTool->>MCPHandler: Tool Result
    MCPHandler->>Chatbot: Formatted Response
```



## Database Schema Updates

### New Models

1. **RAGChatbot** - Main chatbot configuration

- id, organizationId, name, description
- provider, model, temperature, maxTokens
- systemPrompt, instructions
- intentClassificationEnabled (boolean)
- toolsEnabled (JSON: { rag: boolean, ecommerce: boolean, cdp: boolean })
- ecommerceStoreId (string) - Links to Botbat Cart store
- status (ACTIVE, INACTIVE, TRAINING)
- createdAt, updatedAt

2. **RAGChatbotIntent** - Intent classification results

- id, conversationId, messageId
- intent (KNOWLEDGE_QUERY, ECOMMERCE_QUERY, GENERAL, MIXED)
- confidence (0-1)
- detectedTools (JSON array)
- classificationModel, classificationPrompt
- createdAt

3. **RAGChatbotToolCall** - Tool usage tracking

- id, messageId, conversationId, chatbotId
- toolName, toolType (RAG, ECOMMERCE, CDP)
- intentId (FK to RAGChatbotIntent)
- requestData, responseData
- executionTime, success, errorMessage
- createdAt

## Implementation Details

### 1. Intent Classification Service

#### 1.1 Intent Classifier Service

**New File:** `botbat-apis/src/modules/rag-chatbot/services/intent-classifier.service.ts`

- LLM-based intent classification
- Supports multiple providers (OpenAI, Anthropic)
- Returns intent with confidence score
- Detects which tools are needed
- Handles mixed intents (knowledge + ecommerce)

**Intent Types:**

- `KNOWLEDGE_QUERY` - Needs RAG/knowledge-base
- `ECOMMERCE_QUERY` - Needs ecommerce tools (product search, cart, orders)
- `GENERAL` - General conversation, no tools
- `MIXED` - Requires multiple tools

#### 1.2 Intent Classification Prompt

```typescript
const INTENT_CLASSIFICATION_PROMPT = `
Analyze the user's message and determine:
1. Primary intent (KNOWLEDGE_QUERY, ECOMMERCE_QUERY, GENERAL, MIXED)
2. Confidence score (0-1)
3. Required tools (rag, ecommerce, cdp)

User message: {message}
Conversation context: {context}

Respond in JSON format:
{
  "intent": "KNOWLEDGE_QUERY" | "ECOMMERCE_QUERY" | "GENERAL" | "MIXED",
  "confidence": 0.95,
  "tools": ["rag"],
  "reasoning": "User is asking about product information..."
}
`;
```



### 2. MCP (Model Context Protocol) Implementation

#### 2.1 MCP Server

**New File:** `botbat-apis/src/modules/rag-chatbot/mcp/mcp-server.service.ts`

- Implements MCP protocol for tool communication
- Tool discovery and registration
- Tool execution orchestration
- Response formatting

#### 2.2 MCP Tool Interface

**New File:** `botbat-apis/src/modules/rag-chatbot/mcp/interfaces/mcp-tool.interface.ts`

```typescript
interface MCPTool {
  name: string;
  description: string;
  inputSchema: JSONSchema;
  execute(params: any, context: ToolContext): Promise<ToolResult>;
}
```



#### 2.3 Tool Registry

**New File:** `botbat-apis/src/modules/rag-chatbot/mcp/tool-registry.service.ts`

- Registers available tools
- Tool discovery
- Tool validation
- Tool routing based on intent

### 3. Tool Implementations

#### 3.1 RAG Tool (MCP)

**New File:** `botbat-apis/src/modules/rag-chatbot/mcp/tools/rag-tool.service.ts`

- Implements MCPTool interface
- Publishes queries to RAG service via RabbitMQ
- Handles RAG responses
- Formats results for chatbot

**Tool Schema:**

```typescript
{
  name: "rag_query",
  description: "Query knowledge base using RAG",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string" },
      chatbotId: { type: "string" },
      conversationId: { type: "string" },
      maxResults: { type: "number", default: 5 }
    },
    required: ["query", "chatbotId"]
  }
}
```



#### 3.2 Ecommerce Tool (MCP)

**New File:** `botbat-apis/src/modules/rag-chatbot/mcp/tools/ecommerce-tool.service.ts`

- Implements MCPTool interface
- Integrates with Botbat Cart API
- Supports operations: search_products, get_product, add_to_cart, get_cart, checkout
- Uses storeId and chatbotId for context

**Tool Schema:**

```typescript
{
  name: "ecommerce_search_products",
  description: "Search products in the store",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string" },
      storeId: { type: "string" },
      chatbotId: { type: "string" },
      filters: { type: "object" },
      limit: { type: "number", default: 10 }
    },
    required: ["query", "storeId", "chatbotId"]
  }
}
```

**Ecommerce Operations:**

- `ecommerce_search_products` - Search products
- `ecommerce_get_product` - Get product details
- `ecommerce_add_to_cart` - Add item to cart
- `ecommerce_get_cart` - Get cart contents
- `ecommerce_checkout` - Initiate checkout
- `ecommerce_get_orders` - Get customer orders

#### 3.3 CDP Tool (MCP)

**New File:** `botbat-apis/src/modules/rag-chatbot/mcp/tools/cdp-tool.service.ts`

- Implements MCPTool interface
- Integrates with existing CDP service
- Customer profile updates
- Event tracking

### 4. Tool Router Service

#### 4.1 Tool Router

**New File:** `botbat-apis/src/modules/rag-chatbot/services/tool-router.service.ts`

- Receives intent classification result
- Determines which tools to call
- Orchestrates parallel/sequential tool execution
- Merges results from multiple tools
- Handles tool failures gracefully

### 5. Enhanced Chatbot Service

#### 5.1 Chatbot Message Handler

**File:** `botbat-apis/src/modules/rag-chatbot/services/rag-chatbot.service.ts`

- Enhanced message handling flow:

1. Receive user message
2. Classify intent (if enabled)
3. Route to appropriate tools via MCP
4. Format and return response
5. Store conversation and tool calls

### 6. Botbat Cart Integration

#### 6.1 Botbat Cart Client

**New File:** `botbat-apis/src/modules/rag-chatbot/integrations/botbat-cart.client.ts`

- HTTP client for Botbat Cart API
- Authentication handling
- Store-specific operations
- Error handling and retries

**Configuration:**

- Botbat Cart API base URL
- API key/authentication
- Store ID mapping (organizationId → storeId)

### 7. RabbitMQ Updates

#### 7.1 RAG Query via MCP

The RAG tool will publish to RabbitMQ using the existing RAG protocol, but triggered through MCP.

#### 7.2 Message Flow

```javascript
User Message → Intent Classification → Tool Router → MCP → RAG Tool → RabbitMQ → RAG Service
```



## Updated Message Contracts

### Intent Classification Request (Internal)

```typescript
{
  message: string;
  conversationHistory: Array<{role: string, content: string}>;
  chatbotId: string;
  availableTools: string[];
}
```



### Intent Classification Response (Internal)

```typescript
{
  intent: 'KNOWLEDGE_QUERY' | 'ECOMMERCE_QUERY' | 'GENERAL' | 'MIXED';
  confidence: number;
  tools: string[];
  reasoning: string;
}
```



### MCP Tool Call Request

```typescript
{
  tool: string;
  parameters: Record<string, any>;
  context: {
    chatbotId: string;
    conversationId: string;
    customerId?: string;
    storeId?: string;
  };
}
```



### MCP Tool Call Response

```typescript
{
  success: boolean;
  result?: any;
  error?: string;
  metadata: {
    executionTime: number;
    toolName: string;
  };
}
```



## Files to Create/Modify

### Backend

1. `botbat-apis/prisma/schema.prisma` - Add RAG models (including RAGChatbotIntent)
2. `botbat-apis/src/modules/rag-chatbot/services/intent-classifier.service.ts` - New
3. `botbat-apis/src/modules/rag-chatbot/services/tool-router.service.ts` - New
4. `botbat-apis/src/modules/rag-chatbot/mcp/mcp-server.service.ts` - New
5. `botbat-apis/src/modules/rag-chatbot/mcp/interfaces/mcp-tool.interface.ts` - New
6. `botbat-apis/src/modules/rag-chatbot/mcp/tool-registry.service.ts` - New
7. `botbat-apis/src/modules/rag-chatbot/mcp/tools/rag-tool.service.ts` - New
8. `botbat-apis/src/modules/rag-chatbot/mcp/tools/ecommerce-tool.service.ts` - New
9. `botbat-apis/src/modules/rag-chatbot/mcp/tools/cdp-tool.service.ts` - New
10. `botbat-apis/src/modules/rag-chatbot/integrations/botbat-cart.client.ts` - New
11. `botbat-apis/src/modules/rag-chatbot/services/rag-chatbot.service.ts` - Enhanced with intent + MCP
12. `botbat-apis/src/modules/rag-chatbot/contracts/rag-message.contract.ts` - Update with MCP tool calls

### Configuration

1. Environment variables for Botbat Cart API
2. MCP tool configuration
3. Intent classification model configuration

## MCP Protocol Implementation

The platform will implement MCP servers for each tool type:

### MCP Server Features

- Tool discovery (list available tools)
- Tool schema (input/output schemas)
- Tool execution (with context)
- Error handling
- Result formatting

### Tool Context

```typescript
interface ToolContext {
  chatbotId: string;
  conversationId: string;
  organizationId: string;
  customerId?: string;
  storeId?: string;
  sessionData: Record<string, any>;
}
```



## Integration Flow Example

1. **User sends message**: "What are your best-selling products and how do I add them to cart?"
2. **Intent Classification**:
   ```json
         {
           "intent": "MIXED",
           "confidence": 0.92,
           "tools": ["rag", "ecommerce"],
           "reasoning": "User asking about products (ecommerce) and wants to know how to add to cart (ecommerce), but may need product knowledge (rag)"
         }
   ```




3. **Tool Router** determines:

- First: RAG query for "best-selling products" knowledge
- Then: Ecommerce search for actual products
- Finally: Ecommerce add_to_cart operation

4. **MCP Execution**:

- RAG tool → RabbitMQ → RAG Service → Response
- Ecommerce tool → Botbat Cart API → Response