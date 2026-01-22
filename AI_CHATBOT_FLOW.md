# AI Chatbot Flow Documentation

## Overview

The AI chatbot system in Botbat is integrated into the Omni Workflow Runtime and provides intelligent conversation handling with intent classification, tool routing, and MCP (Model Context Protocol) integration.

## Architecture Flow

```mermaid
sequenceDiagram
    participant User
    participant Channel
    participant WorkflowExecutor
    participant AINodeExecutor
    participant AIChatbotService
    participant IntentClassifier
    participant ToolRouter
    participant MCPServer
    participant Tools (RAG/Ecommerce)

    User->>Channel: Send Message
    Channel->>WorkflowExecutor: Route to Workflow
    WorkflowExecutor->>AINodeExecutor: Execute AI Node
    
    alt chatbotId provided
        AINodeExecutor->>AIChatbotService: processMessage(conversationId, chatbotId, message)
        AIChatbotService->>AIChatbotService: Validate chatbot & conversation
        
        alt Intent Classification Enabled
            AIChatbotService->>IntentClassifier: classifyIntent(message, history, tools)
            IntentClassifier->>IntentClassifier: Call LLM (GPT-4o-mini)
            IntentClassifier->>AIChatbotService: Intent Result (type, confidence, tools)
        end
        
        alt Tools Detected
            AIChatbotService->>ToolRouter: routeIntent(intent, context)
            ToolRouter->>MCPServer: executeToolCalls(toolRequests)
            MCPServer->>Tools: Execute RAG/Ecommerce Tools
            Tools->>MCPServer: Tool Results
            MCPServer->>ToolRouter: Tool Responses
            ToolRouter->>AIChatbotService: Tool Results
        end
        
        AIChatbotService->>AIChatbotService: Generate Response (with tool results)
        AIChatbotService->>AINodeExecutor: ChatResponse (response, intent, toolCalls)
    else No chatbotId
        AINodeExecutor->>AIService: generateResponse (fallback)
        AIService->>AINodeExecutor: AI Response
    end
    
    AINodeExecutor->>WorkflowExecutor: Return Response & Variables
    WorkflowExecutor->>Channel: Send Outbound Message
    Channel->>User: Display Response
```

## Detailed Flow Steps

### 1. Message Entry Point

**Location:** `omni-workflow-runtime/entrypoints/web-chat.gateway.ts` or channel adapters

- User sends message via channel (Web Chat, WhatsApp, SMS, etc.)
- Message is normalized to `UnifiedInboundMessage` format
- Routed to workflow execution service

### 2. Workflow Execution

**Location:** `omni-workflow-runtime/runtime/workflow-executor.service.ts`

- Workflow executor receives inbound message
- Determines current workflow node
- If node type is `ai`, routes to `AINodeExecutor`

### 3. AI Node Execution

**Location:** `omni-workflow-runtime/runtime/executors/ai-agent/ai.executor.ts`

#### Decision Point: chatbotId Check

```typescript
if (nodeData.chatbotId) {
  // Route to AI Chatbot Service (RAG-enabled)
  return await this.executeWithAIChatbot(...)
} else {
  // Fallback to basic AI Service
  return await this.aiService.generateResponse(...)
}
```

#### With chatbotId (RAG Chatbot Flow):

1. **Extract Context:**
   - Conversation ID
   - Customer ID
   - Workflow metadata
   - Channel type

2. **Call AI Chatbot Service:**
   ```typescript
   await this.aiChatbotService.processMessage({
     conversationId: context.conversationId,
     chatbotId: nodeData.chatbotId,
     message: prompt, // Interpolated prompt
     customerId: inboundMessage?.channelUserId,
     metadata: { workflowId, channelType, ...variables }
   })
   ```

3. **Map Response to Variables:**
   - `ai_reply`: Response text
   - `ai_intent`: Intent type
   - `ai_confidence`: Confidence score
   - `ai_tools_used`: Array of tool names
   - `ai_tool_results`: Tool execution results
   - `ai_messageId`: Message ID
   - `ai_conversationId`: Conversation ID

4. **Handle Loop/Reply Logic:**
   - If `waitForReply` or `loopUntilExit`: Suspend workflow
   - Check exit conditions (keywords, variables, max iterations)
   - Continue to next node or wait for user input

### 4. AI Chatbot Service Processing

**Location:** `ai-chatbot/services/ai-chatbot.service.ts`

#### Step 4.1: Validation & Conversation Setup

```typescript
// 1. Validate chatbot exists and is active
const chatbot = await prisma.aIChatbot.findUnique({ where: { id: chatbotId }})

// 2. Ensure main Conversation exists (unified model)
let mainConversation = await prisma.conversation.findUnique({ 
  where: { id: conversationId },
  include: { messages: { take: 10 } } // Last 10 for context
})

// 3. Create conversation if doesn't exist
if (!mainConversation) {
  mainConversation = await prisma.conversation.create({ ... })
}

// 4. Save user message
const userMessage = await prisma.message.create({
  senderType: 'customer',
  senderId: customerId,
  content: message,
  chatbotId: chatbotId
})
```

#### Step 4.2: Intent Classification (if enabled)

**Location:** `ai-chatbot/services/intent-classifier.service.ts`

```typescript
if (chatbot.intentClassificationEnabled) {
  // Build conversation history
  const conversationHistory = messages.map(msg => ({
    role: mapSenderTypeToRole(msg.senderType),
    content: msg.content
  }))
  
  // Classify intent
  intentResult = await intentClassifier.classifyIntent({
    message: userMessage,
    conversationHistory,
    chatbotId,
    availableTools: Object.keys(chatbot.toolsEnabled).filter(k => chatbot.toolsEnabled[k])
  })
  
  // Save intent classification
  await prisma.aIChatbotIntent.create({
    conversationId,
    messageId: userMessage.id,
    intent: intentResult.intent,
    confidence: intentResult.confidence,
    detectedTools: intentResult.tools
  })
}
```

**Intent Types:**
- `KNOWLEDGE_QUERY`: Questions needing RAG/knowledge-base
- `PRODUCT_BROWSE`: Browsing/searching products
- `CART_MANAGEMENT`: Cart operations
- `CHECKOUT_PROCESS`: Checkout operations
- `PAYMENT_PROCESSING`: Payment operations
- `ORDER_TRACKING`: Order status/tracking
- `ECOMMERCE_QUERY`: General ecommerce questions
- `GENERAL`: General conversation (no tools)
- `MIXED`: Requires multiple tools

#### Step 4.3: Tool Routing (if tools detected)

**Location:** `ai-chatbot/services/tool-router.service.ts`

```typescript
if (intentResult && intentResult.tools.length > 0) {
  // Build tool context
  const toolContext = {
    chatbotId,
    conversationId,
    organizationId: chatbot.organizationId,
    customerId,
    storeId: chatbot.ecommerceStoreId,
    sessionData: {}
  }
  
  // Route to tools via MCP
  const toolResponses = await toolRouter.routeIntent(
    intentResult,
    toolContext,
    userMessage
  )
  
  // Save tool calls
  for (const response of toolResponses) {
    await prisma.aIChatbotToolCall.create({
      conversationId,
      chatbotId,
      messageId: userMessage.id,
      toolName: response.metadata.toolName,
      toolType: getToolType(response.metadata.toolName),
      responseData: response.result,
      success: response.success,
      errorMessage: response.error
    })
  }
}
```

**Available Tools:**
- **RAG Tool** (`rag_query`): Knowledge base queries
- **Ecommerce Tool** (`ecommerce_*`): Product search, cart operations, checkout

#### Step 4.4: Response Generation

**Location:** `ai-chatbot/services/ai-chatbot.service.ts` (generateResponse method)

```typescript
// Currently placeholder - should integrate with LLM
private generateResponse(
  userMessage: string,
  intent: IntentClassificationResult,
  toolResults: ToolCallResponse[],
  chatbot: AIChatbot
): string {
  // TODO: Integrate with actual LLM provider
  // Should use:
  // - chatbot.systemPrompt
  // - chatbot.instructions
  // - toolResults for context
  // - conversationHistory
  
  if (toolResults.length > 0) {
    return `I found: ${JSON.stringify(toolResults[0].result)}...`
  }
  
  return `I understand: "${userMessage}"...`
}
```

**Note:** This is currently a placeholder. In production, this should:
1. Call LLM (OpenAI, Anthropic, etc.) with:
   - System prompt from chatbot config
   - Conversation history
   - Tool results as context
   - User message
2. Generate natural language response
3. Format response appropriately

#### Step 4.5: Save Assistant Message

```typescript
const assistantMessage = await prisma.message.create({
  conversationId,
  senderType: 'ai_bot',
  senderId: chatbotId,
  content: responseText,
  source: MessageSource.AI_BOT,
  chatbotId: chatbotId,
  toolsUsed: intentResult?.tools || []
})
```

### 5. MCP Tool Execution

**Location:** `ai-chatbot/mcp/mcp-server.service.ts`

The MCP (Model Context Protocol) server executes tools:

1. **Tool Registry:** Tools are registered on module initialization
   - RAG Tool Service
   - Ecommerce Tool Service

2. **Tool Execution:**
   ```typescript
   await mcpServer.executeToolCalls(toolCalls: ToolCallRequest[])
   ```

3. **Tool Responses:**
   - Each tool returns `ToolCallResponse` with:
     - `success`: boolean
     - `result`: tool-specific data
     - `error`: error message if failed
     - `metadata`: execution metadata

### 6. Response Flow Back to Workflow

**Location:** `omni-workflow-runtime/runtime/executors/ai-agent/ai.executor.ts`

After AI Chatbot Service returns:

1. **Extract Variables:**
   ```typescript
   const variables = {
     ai_reply: aiResponse.response,
     ai_intent: aiResponse.intent?.type,
     ai_confidence: aiResponse.intent?.confidence,
     ai_tools_used: aiResponse.intent?.tools,
     ai_tool_results: aiResponse.toolCalls,
     ai_messageId: aiResponse.messageId,
     ai_conversationId: aiResponse.conversationId
   }
   ```

2. **Create Outbound Message:**
   ```typescript
   const outboundMessage = this.createTextMessage(context, aiResponse.response)
   ```

3. **Handle Suspension/Continuation:**
   - If `waitForReply` or `loopUntilExit`: Suspend workflow
   - Check exit conditions
   - Continue to next node or wait

4. **Return Execution Result:**
   ```typescript
   return {
     outboundMessages: [outboundMessage],
     nextNodeId: node.next?.[0] || '',
     suspended: shouldSuspend,
     ended: false,
     variables
   }
   ```

### 7. Message Delivery

**Location:** `omni-workflow-runtime/runtime/channel-adapters/*`

- Outbound message sent via channel adapter
- Message delivered to user through appropriate channel
- Message saved in database with `senderType: 'ai_bot'`

## Data Models

### Conversation (Unified Model)
- Single source of truth for all conversations
- Links to organization, channel, workflow
- Contains messages from all sources (customer, agent, ai_bot, flow)

### Message (Unified Model)
- `senderType`: `'customer' | 'agent' | 'ai_bot' | 'flow'`
- `senderId`: Explicit actor ID
- `source`: `MessageSource` enum
- `chatbotId`: Optional link to AI chatbot
- `toolsUsed`: Array of tool names (for AI messages)

### AI Chatbot Intent
- Links to conversation and message
- Stores intent classification result
- Includes confidence and detected tools

### AI Chatbot Tool Call
- Links to conversation, message, and intent
- Stores tool execution results
- Includes success status and error messages

## Configuration

### AI Chatbot Configuration
- `intentClassificationEnabled`: Enable/disable intent classification
- `toolsEnabled`: Object mapping tool names to enabled status
  ```typescript
  {
    rag: true,
    ecommerce: true
  }
  ```
- `systemPrompt`: System prompt for LLM
- `instructions`: Additional instructions
- `ecommerceStoreId`: Linked ecommerce store ID

### AI Node Configuration
- `chatbotId`: Optional AI chatbot ID (routes to RAG chatbot)
- `prompt`: User message/prompt (with variable interpolation)
- `systemPrompt`: Optional system prompt
- `waitForReply`: Suspend workflow after response
- `loopUntilExit`: Loop until exit condition met
- `exitKeywords`: Keywords that trigger loop exit
- `exitVariable`: Variable name that triggers exit
- `maxIterations`: Maximum loop iterations

## Error Handling

### Fallback Flow

If AI Chatbot Service fails:

1. **Log Error:**
   ```typescript
   logger.error(`RAG chatbot execution failed: ${error.message}`)
   ```

2. **Fallback to AIService:**
   ```typescript
   const response = await this.aiService.generateResponse({
     prompt,
     systemPrompt,
     context: aiContext
   })
   ```

3. **Set Fallback Flag:**
   ```typescript
   variables.ai_rag_fallback = true
   variables.ai_rag_error = error.message
   ```

### Error States

- `aiError`: Error message
- `aiFailed`: Boolean flag
- `ai_rag_fallback`: Indicates fallback was used
- `ai_rag_fallback_failed`: Both RAG and fallback failed

## Current Limitations

1. **Response Generation:** Currently uses placeholder logic. Needs LLM integration:
   - Should call OpenAI/Anthropic/etc. API
   - Should use chatbot system prompt
   - Should incorporate tool results into context
   - Should generate natural language responses

2. **Tool Integration:** Currently supports:
   - RAG queries (knowledge base)
   - Ecommerce operations (product search, cart, checkout)
   - More tools can be added via MCP

3. **Intent Classification:** Uses GPT-4o-mini for classification. Could be enhanced with:
   - Fine-tuned models
   - Custom classification rules
   - Multi-language support

## Future Enhancements

1. **LLM Integration:** Replace placeholder response generation with actual LLM calls
2. **More Tools:** Add more MCP tools (CDP, CRM, etc.)
3. **Streaming Responses:** Support streaming responses for better UX
4. **Multi-turn Conversations:** Enhanced context management
5. **Analytics:** Track intent accuracy, tool usage, response quality
6. **A/B Testing:** Test different prompts and configurations

## Key Files

- **AI Chatbot Service:** `src/modules/ai-chatbot/services/ai-chatbot.service.ts`
- **Intent Classifier:** `src/modules/ai-chatbot/services/intent-classifier.service.ts`
- **Tool Router:** `src/modules/ai-chatbot/services/tool-router.service.ts`
- **MCP Server:** `src/modules/ai-chatbot/mcp/mcp-server.service.ts`
- **AI Node Executor:** `src/modules/omni-workflow-runtime/runtime/executors/ai-agent/ai.executor.ts`
- **Workflow Executor:** `src/modules/omni-workflow-runtime/runtime/workflow-executor.service.ts`










