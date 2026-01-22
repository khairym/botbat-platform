import { RabbitMQService } from '../services/rabbitmq.service';
import { MockDataService } from '../services/mock-data.service';
import {
  RAGChunkDocumentRequest,
  RAGChunkDocumentResponse,
} from '../types/messages';

/**
 * Consumer for Chunk Document messages
 */
export class ChunkDocumentConsumer {
  constructor(
    private readonly rabbitmq: RabbitMQService,
    private readonly mockData: MockDataService,
  ) {}

  /**
   * Start consuming Chunk Document messages
   */
  async start(): Promise<void> {
    const queueName = 'RAG.ChunkDocument';

    await this.rabbitmq.consumeFromQueue(
      queueName,
      async (message: RAGChunkDocumentRequest) => {
        await this.handleChunkDocument(message);
      },
    );
  }

  /**
   * Handle chunk document request
   */
  private async handleChunkDocument(
    request: RAGChunkDocumentRequest,
  ): Promise<void> {
    try {
      console.log(`Processing chunk document: ${request.requestId}`, {
        chatbotId: request.chatbotId,
        documentId: request.documentId,
        fileName: request.fileName,
      });

      // Validate request
      if (
        !request.requestId ||
        !request.chatbotId ||
        !request.documentId ||
        !request.organizationId
      ) {
        console.error('Invalid chunk document request:', request);
        return;
      }

      // Generate mock response
      const response: RAGChunkDocumentResponse =
        this.mockData.generateChunkDocumentResponse(request);

      // Publish response to callback queue
      await this.rabbitmq.publishResponse(request.organizationId, response);

      console.log(
        `Chunk document processed successfully: ${request.requestId}`,
      );
    } catch (error) {
      console.error(
        `Error handling chunk document ${request.requestId}:`,
        error,
      );
    }
  }
}

