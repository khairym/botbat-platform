import { RabbitMQService } from '../services/rabbitmq.service';
import { MockDataService } from '../services/mock-data.service';
import {
  RAGChunkWebsiteRequest,
  RAGChunkWebsiteResponse,
} from '../types/messages';

/**
 * Consumer for Chunk Website messages
 */
export class ChunkWebsiteConsumer {
  constructor(
    private readonly rabbitmq: RabbitMQService,
    private readonly mockData: MockDataService,
  ) {}

  /**
   * Start consuming Chunk Website messages
   */
  async start(): Promise<void> {
    const queueName = 'RAG.ChunkWebsite';

    await this.rabbitmq.consumeFromQueue(
      queueName,
      async (message: RAGChunkWebsiteRequest) => {
        await this.handleChunkWebsite(message);
      },
    );
  }

  /**
   * Handle chunk website request
   */
  private async handleChunkWebsite(
    request: RAGChunkWebsiteRequest,
  ): Promise<void> {
    try {
      console.log(`Processing chunk website: ${request.requestId}`, {
        chatbotId: request.chatbotId,
        websiteId: request.websiteId,
        websiteUrl: request.websiteUrl,
      });

      // Validate request
      if (
        !request.requestId ||
        !request.chatbotId ||
        !request.websiteId ||
        !request.organizationId ||
        !request.websiteUrl
      ) {
        console.error('Invalid chunk website request:', request);
        return;
      }

      // Generate mock response
      const response: RAGChunkWebsiteResponse =
        this.mockData.generateChunkWebsiteResponse(request);

      // Publish response to callback queue
      await this.rabbitmq.publishResponse(request.organizationId, response);

      console.log(`Chunk website processed successfully: ${request.requestId}`);
    } catch (error) {
      console.error(`Error handling chunk website ${request.requestId}:`, error);
    }
  }
}

