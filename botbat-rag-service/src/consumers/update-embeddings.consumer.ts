import { RabbitMQService } from '../services/rabbitmq.service';
import { MockDataService } from '../services/mock-data.service';
import {
  RAGUpdateEmbeddingsRequest,
  RAGUpdateEmbeddingsResponse,
} from '../types/messages';

/**
 * Consumer for Update Embeddings messages
 */
export class UpdateEmbeddingsConsumer {
  constructor(
    private readonly rabbitmq: RabbitMQService,
    private readonly mockData: MockDataService,
  ) {}

  /**
   * Start consuming Update Embeddings messages
   */
  async start(): Promise<void> {
    const queueName = 'RAG.UpdateEmbeddings';

    await this.rabbitmq.consumeFromQueue(
      queueName,
      async (message: RAGUpdateEmbeddingsRequest) => {
        await this.handleUpdateEmbeddings(message);
      },
    );
  }

  /**
   * Handle update embeddings request
   */
  private async handleUpdateEmbeddings(
    request: RAGUpdateEmbeddingsRequest,
  ): Promise<void> {
    try {
      console.log(`Processing update embeddings: ${request.requestId}`, {
        chatbotId: request.chatbotId,
        documentId: request.documentId,
        embeddingModel: request.embeddingModel,
      });

      // Validate request
      if (
        !request.requestId ||
        !request.chatbotId ||
        !request.documentId ||
        !request.organizationId ||
        !request.embeddingModel
      ) {
        console.error('Invalid update embeddings request:', request);
        return;
      }

      // Generate mock response
      const response: RAGUpdateEmbeddingsResponse =
        this.mockData.generateUpdateEmbeddingsResponse(request);

      // Publish response to callback queue
      await this.rabbitmq.publishResponse(request.organizationId, response);

      console.log(
        `Update embeddings processed successfully: ${request.requestId}`,
      );
    } catch (error) {
      console.error(
        `Error handling update embeddings ${request.requestId}:`,
        error,
      );
    }
  }
}

