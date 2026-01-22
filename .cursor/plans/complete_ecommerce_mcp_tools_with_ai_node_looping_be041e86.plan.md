---
name: Complete Ecommerce MCP Tools with AI Node Looping
overview: Create comprehensive MCP tools for conversational ecommerce from search to checkout, add cart API endpoints in botbat-cart, enhance ecommerce tool operations, and implement AI node looping with configurable exit signals.
todos:
  - id: create-cart-endpoints
    content: Create cart API endpoints in botbat-cart (route.ts files for carts and cart items)
    status: completed
  - id: create-cart-service
    content: Create cart.service.ts helper service in botbat-cart for cart operations
    status: completed
  - id: update-cart-client
    content: Update BotbatCartClient with cart, payment, and enhanced product methods
    status: completed
    dependencies:
      - create-cart-endpoints
  - id: enhance-ecommerce-tool
    content: Enhance ecommerce MCP tool with all operations (products, cart, checkout, payment, orders)
    status: completed
    dependencies:
      - update-cart-client
  - id: add-ai-loop-config
    content: Add loop configuration fields to AINodeData interface (exitKeywords, exitVariable, loopUntilExit, maxIterations)
    status: completed
  - id: implement-ai-loop-logic
    content: Implement AI node loop exit detection logic in ai.executor.ts
    status: completed
    dependencies:
      - add-ai-loop-config
  - id: enhance-intent-classifier
    content: Add ecommerce-specific intent types to intent classifier
    status: completed
  - id: improve-tool-router
    content: Improve tool router operation detection and parameter extraction
    status: completed
    dependencies:
      - enhance-ecommerce-tool
  - id: test-e2e-flow
    content: Test complete ecommerce flow from search to payment and AI node looping
    status: completed
    dependencies:
      - implement-ai-loop-logic
      - improve-tool-router
---

# Complete Ecommerce MCP Tools with AI Node Looping

## Overview

Build a complete conversational ecommerce flow using MCP tools that integrate with botbat-cart. The system will support product search, cart management, checkout, payment, and order tracking. Additionally, implement AI node looping where AI nodes stay active until receiving an exit signal.

## Architecture Flow

```mermaid
sequenceDiagram
    participant User
    participant WorkflowExecutor
    participant AINode
    participant IntentClassifier
    participant ToolRouter
    participant MCPServer
    participant EcommerceTool
    participant BotbatCartClient
    participant BotbatCartAPI

    User->>WorkflowExecutor: Send message
    WorkflowExecutor->>AINode: Execute AI node
    AINode->>IntentClassifier: Classify intent
    IntentClassifier->>ToolRouter: Intent + tools
    ToolRouter->>MCPServer: Execute tool call
    MCPServer->>EcommerceTool: Execute operation
    EcommerceTool->>BotbatCartClient: API call
    BotbatCartClient->>BotbatCartAPI: HTTP request
    BotbatCartAPI-->>BotbatCartClient: Response
    BotbatCartClient-->>EcommerceTool: Result
    EcommerceTool-->>MCPServer: Tool result
    MCPServer-->>ToolRouter: Tool response
    ToolRouter-->>AINode: Formatted result
    AINode->>AINode: Check exit keywords
    alt Exit keyword detected
        AINode->>WorkflowExecutor: Exit loop, continue workflow
    else No exit keyword
        AINode->>WorkflowExecutor: Suspend, wait for user input
    end
```



## Implementation Plan

### Phase 1: Cart API Endpoints in Botbat-Cart

Botbat-cart currently uses orders with status "CART" to represent carts. We'll create clean cart API endpoints that map to this underlying structure.**New Files:**

- `botbat-cart/src/app/api/stores/[storeId]/carts/route.ts` - List/create carts
- `botbat-cart/src/app/api/stores/[storeId]/carts/[cartId]/route.ts` - Get/update/delete cart
- `botbat-cart/src/app/api/stores/[storeId]/carts/[cartId]/items/route.ts` - Add items to cart
- `botbat-cart/src/app/api/stores/[storeId]/carts/[cartId]/items/[itemId]/route.ts` - Update/remove cart items

**Key Changes:**

- Cart endpoints will map to orders with status "CART"
- GET `/api/stores/:storeId/carts` - Get or create cart for customer
- POST `/api/stores/:storeId/carts/:cartId/items` - Add item to cart
- PATCH `/api/stores/:storeId/carts/:cartId/items/:itemId` - Update item quantity
- DELETE `/api/stores/:storeId/carts/:cartId/items/:itemId` - Remove item
- GET `/api/stores/:storeId/carts/:cartId` - Get cart details

### Phase 2: Enhanced Ecommerce MCP Tool

**File:** `botbat-apis/src/modules/rag-chatbot/mcp/tools/ecommerce-tool.service.ts`**Enhancements:**

1. **Product Operations:**

- `search_products` - Search with filters (category, price range, in stock)
- `get_product` - Get product details
- `get_product_variants` - Get product variants
- `list_categories` - List product categories
- `get_category_products` - Get products in category

2. **Cart Operations:**

- `get_cart` - Get or create cart (with auto-creation logic)
- `add_to_cart` - Add product to cart
- `update_cart_item` - Update item quantity
- `remove_from_cart` - Remove item from cart
- `clear_cart` - Clear all cart items
- `get_cart_summary` - Get cart totals and item count

3. **Checkout Operations:**

- `initiate_checkout` - Start checkout process
- `update_shipping_address` - Update shipping details
- `update_billing_address` - Update billing details
- `apply_discount` - Apply discount code
- `calculate_shipping` - Calculate shipping costs
- `complete_checkout` - Complete checkout and create order

4. **Payment Operations:**

- `create_payment` - Create payment intent
- `process_payment` - Process payment
- `get_payment_status` - Check payment status
- `refund_payment` - Process refund

5. **Order Operations:**

- `get_orders` - List customer orders
- `get_order` - Get order details
- `track_order` - Track order status
- `cancel_order` - Cancel order

**Improvements:**

- Better error handling with user-friendly messages
- Automatic cart creation if not exists
- Support for product variants
- Integration with payment gateway endpoints
- Cart persistence across sessions using customerId

### Phase 3: BotbatCartClient Updates

**File:** `botbat-apis/src/modules/rag-chatbot/integrations/botbat-cart.client.ts`**Updates:**

- Add methods for all new cart operations
- Add payment gateway methods
- Improve error handling
- Add cart auto-creation logic
- Support for product variants
- Support for discount codes

### Phase 4: AI Node Loop Implementation

**Files:**

- `botbat-apis/src/modules/omni-workflow-runtime/domain/types/workflow.types.ts`
- `botbat-apis/src/modules/omni-workflow-runtime/runtime/executors/ai-agent/ai.executor.ts`

**Changes:**

1. **Extend AINodeData interface:**
```typescript
export interface AINodeData {
  // ... existing fields
  waitForReply?: boolean;
  exitKeywords?: string[]; // Keywords that exit the loop (e.g., ["done", "exit", "finished"])
  exitVariable?: string; // Variable name that AI can set to signal exit (e.g., "conversation_complete")
  loopUntilExit?: boolean; // If true, keep looping until exit keyword/signal
  maxIterations?: number; // Maximum iterations before auto-exit
}
```




2. **Update AI Executor:**

- After processing RAG chatbot response, check for exit conditions:
    - User message contains exit keywords
    - AI sets exit variable (e.g., `ai_exit_signal: true`)
    - Maximum iterations reached
- If exit condition met, return `suspended: false` to continue workflow
- If no exit condition, return `suspended: true` to wait for next user input

3. **Exit Detection Logic:**

- Check user message against `exitKeywords` (case-insensitive)
- Check RAG chatbot response metadata for exit signal
- Track iteration count per conversation
- Log exit reason for debugging

### Phase 5: Enhanced Intent Classification

**File:** `botbat-apis/src/modules/rag-chatbot/services/intent-classifier.service.ts`**Updates:**

- Add more ecommerce intent types:
- `PRODUCT_BROWSE` - Browsing products
- `CART_MANAGEMENT` - Managing cart
- `CHECKOUT_PROCESS` - Checkout flow
- `PAYMENT_PROCESSING` - Payment operations
- `ORDER_TRACKING` - Order status/inquiry

### Phase 6: Tool Router Enhancements

**File:** `botbat-apis/src/modules/rag-chatbot/services/tool-router.service.ts`**Updates:**

- Improve operation detection from user messages
- Better parameter extraction (product IDs, quantities, etc.)
- Support for multi-step operations (e.g., checkout flow)
- Handle conversational context for cart operations

### Phase 7: Integration Testing

Create end-to-end test scenarios:

1. Product search → Add to cart → Checkout → Payment
2. Cart management (add, update, remove items)
3. Order tracking and status checks
4. AI node loop exit conditions
5. Multi-turn conversations for checkout completion

## File Changes Summary

### Botbat-Cart (New Files)

- `src/app/api/stores/[storeId]/carts/route.ts`
- `src/app/api/stores/[storeId]/carts/[cartId]/route.ts`
- `src/app/api/stores/[storeId]/carts/[cartId]/items/route.ts`
- `src/app/api/stores/[storeId]/carts/[cartId]/items/[itemId]/route.ts`
- `src/lib/cart.service.ts` (helper service for cart operations)

### Botbat-APIs (Modified Files)

- `src/modules/rag-chatbot/mcp/tools/ecommerce-tool.service.ts` - Enhance with all operations
- `src/modules/rag-chatbot/integrations/botbat-cart.client.ts` - Add cart and payment methods
- `src/modules/omni-workflow-runtime/domain/types/workflow.types.ts` - Add loop configuration
- `src/modules/omni-workflow-runtime/runtime/executors/ai-agent/ai.executor.ts` - Implement loop logic
- `src/modules/rag-chatbot/services/intent-classifier.service.ts` - Add ecommerce intents
- `src/modules/rag-chatbot/services/tool-router.service.ts` - Improve operation detection

## Implementation Order

1. Create cart API endpoints in botbat-cart
2. Update BotbatCartClient with new methods
3. Enhance ecommerce MCP tool with all operations
4. Implement AI node loop functionality
5. Update intent classifier and tool router
6. Test end-to-end flow

## Success Criteria

- Users can search products through conversation
- Users can add/remove/update cart items conversationally
- Users can complete checkout flow via chat
- Users can track orders and check payment status