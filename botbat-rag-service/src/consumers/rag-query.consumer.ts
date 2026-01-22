import { RabbitMQService } from '../services/rabbitmq.service';
import { MockDataService } from '../services/mock-data.service';
import { RAGQueryRequest, RAGQueryResponse } from '../types/messages';

/**
 * Consumer for RAG Query messages
 */
export class RAGQueryConsumer {
  constructor(
    private readonly rabbitmq: RabbitMQService,
    private readonly mockData: MockDataService,
  ) {}

  /**
   * Start consuming RAG Query messages
   */
  async start(): Promise<void> {
    const queueName = 'RAG.Query';

    await this.rabbitmq.consumeFromQueue(
      queueName,
      async (message: RAGQueryRequest) => {
        await this.handleQuery(message);
      },
    );
  }

  /**
   * Handle RAG query request
   */
  private async handleQuery(request: RAGQueryRequest): Promise<void> {
    try {
      console.log(`Processing RAG query: ${request.requestId}`, {
        chatbotId: request.chatbotId,
        conversationId: request.conversationId,
        query: request.query,
      });

      // Validate request
      if (!request.requestId || !request.chatbotId || !request.conversationId || !request.query) {
        console.error('Invalid RAG query request:', request);
        return;
      }

      // Generate mock response
      const response: RAGQueryResponse = this.mockData.generateQueryResponse(request);

      // Get organizationId from metadata
      const organizationId = request.metadata?.organizationId;
      if (!organizationId) {
        console.error('OrganizationId not found in request metadata:', request);
        return;
      }

      // Publish response to callback queue
      await this.rabbitmq.publishResponse(organizationId, response);

      console.log(`RAG query processed successfully: ${request.requestId}`);
    } catch (error) {
      console.error(`Error handling RAG query ${request.requestId}:`, error);
    }
  }
}

