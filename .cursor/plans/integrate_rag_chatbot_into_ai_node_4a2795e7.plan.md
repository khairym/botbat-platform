---
name: Integrate RAG Chatbot into AI Node
overview: Modify the AI node executor in the omni-workflow module to allow selecting a RAG chatbot. When selected, route conversations to the RAG chatbot service for intent classification and tool routing, reusing the workflow conversationId.
todos:
  - id: update-ainode-data
    content: Add chatbotId field to AINodeData interface in workflow.types.ts
    status: completed
  - id: modify-ai-executor
    content: Modify AINodeExecutor to route to RAGChatbotService when chatbotId is provided
    status: completed
    dependencies:
      - update-ainode-data
  - id: update-rag-service
    content: Update RAGChatbotService.processMessage() to handle workflow conversationIds and create RAG conversations as needed
    status: completed
  - id: register-rag-module
    content: Import RAGChatbotModule in OmniWorkflowRuntimeModule for dependency injection
    status: completed
  - id: map-variables
    content: Map RAG chatbot response (intent, tools, results) to workflow variables in AINodeExecutor
    status: completed
    dependencies:
      - modify-ai-executor
  - id: handle-errors
    content: Add error handling for missing/inactive chatbots with fallback to AIService
    status: completed
    dependencies:
      - modify-ai-executor
---

# Integrate RAG Chatbot into AI Node Executor

## Overview

Enable the AI node in workflow execution to optionally route to a RAG chatbot. When a chatbot is selected, the conversation flows through the RAG chatbot's intent classification and MCP tool system, then returns to the workflow.

## Architecture Flow

```mermaid
sequenceDiagram
    participant User
    participant WorkflowExecutor
    participant AINodeExecutor
    participant RAGChatbotService
    participant IntentClassifier
    participant ToolRouter
    participant MCPTools

    User->>WorkflowExecutor: Send Message
    WorkflowExecutor->>AINodeExecutor: Execute AI Node
    AINodeExecutor->>AINodeExecutor: Check chatbotId
    
    alt chatbotId provided
        AINodeExecutor->>RAGChatbotService: processMessage(conversationId, chatbotId, message)
        RAGChatbotService->>IntentClassifier: Classify Intent
        IntentClassifier->>RAGChatbotService: Intent Result
        RAGChatbotService->>ToolRouter: Route to Tools
        ToolRouter->>MCPTools: Execute Tools
        MCPTools->>ToolRouter: Tool Results
        ToolRouter->>RAGChatbotService: Merged Results
        RAGChatbotService->>AINodeExecutor: Chat Response
    else No chatbotId
        AINodeExecutor->>AIService: generateResponse (existing flow)
        AIService->>AINodeExecutor: AI Response
    end
    
    AINodeExecutor->>WorkflowExecutor: Return Response
    WorkflowExecutor->>User: Send Message
```



## Implementation Steps

### 1. Update AINodeData Interface

**File:** `botbat-apis/src/modules/omni-workflow-runtime/domain/types/workflow.types.ts`Add optional `chatbotId` field to `AINodeData`:

```typescript
export interface AINodeData {
  prompt: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  variables?: string[];
  waitForReply?: boolean;
  chatbotId?: string; // NEW: Optional RAG chatbot ID
}
```



### 2. Modify AINodeExecutor

**File:** `botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/ai-agent/ai.executor.ts`

- Import `RAGChatbotService` and inject it
- Check if `nodeData.chatbotId` is provided
- If provided:
- Call `RAGChatbotService.processMessage()` with workflow conversationId
- Extract response and intent/tool data
- Store in workflow variables
- Return response as outbound message
- If not provided:
- Use existing `AIService` flow (backward compatible)

### 3. Update RAGChatbotService for Workflow Integration

**File:** `botbat-apis/src/modules/rag-chatbot/services/rag-chatbot.service.ts`

- Ensure `processMessage()` can handle workflow conversationIds
- Create or get RAG conversation using workflow conversationId
- Map workflow conversation to RAG conversation if needed
- Return response compatible with workflow execution

### 4. Register RAGChatbotModule in OmniWorkflowRuntimeModule

**File:** `botbat-apis/src/modules/omni-workflow-runtime/omni-workflow-runtime.module.ts`

- Import `RAGChatbotModule` to make `RAGChatbotService` available
- Ensure proper dependency injection

### 5. Handle Conversation Mapping

**File:** `botbat-apis/src/modules/rag-chatbot/services/rag-chatbot.service.ts`

- In `processMessage()`, check if RAG conversation exists for the conversationId
- If not, create RAG conversation linked to workflow conversation
- Use workflow conversationId as the RAG conversationId for consistency
- Store workflow metadata in RAG conversation

### 6. Variable Mapping

**File:** `botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/ai-agent/ai.executor.ts`Map RAG chatbot response to workflow variables:

- `ai_reply` - Response text
- `ai_intent` - Detected intent type
- `ai_confidence` - Intent confidence
- `ai_tools_used` - Array of tool names used
- `ai_tool_results` - Tool execution results

## Key Considerations

1. **Conversation Reuse**: Use the same conversationId from workflow execution context
2. **Backward Compatibility**: Existing AI nodes without chatbotId continue using AIService
3. **Error Handling**: If chatbot not found or inactive, fallback to AIService or return error
4. **Variable Interpolation**: Support variable interpolation in prompts even when using RAG chatbot
5. **Suspension**: If `waitForReply` is true, suspend workflow after RAG response

## Files to Modify

1. `botbat-apis/src/modules/omni-workflow-runtime/domain/types/workflow.types.ts` - Add chatbotId field
2. `botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/ai-agent/ai.executor.ts` - Add RAG routing logic
3. `botbat-apis/src/modules/rag-chatbot/services/rag-chatbot.service.ts` - Ensure workflow compatibility
4. `botbat-apis/src/modules/omni-workflow-runtime/omni-workflow-runtime.module.ts` - Import RAGChatbotModule

## Testing Considerations

- Test AI node with chatbotId selected