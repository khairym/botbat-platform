import { RabbitMQService } from '../services/rabbitmq.service';
import { MockDataService } from '../services/mock-data.service';
import {
  RAGDeleteDocumentRequest,
  RAGDeleteDocumentResponse,
} from '../types/messages';

/**
 * Consumer for Delete Document messages
 */
export class DeleteDocumentConsumer {
  constructor(
    private readonly rabbitmq: RabbitMQService,
    private readonly mockData: MockDataService,
  ) {}

  /**
   * Start consuming Delete Document messages
   */
  async start(): Promise<void> {
    const queueName = 'RAG.DeleteDocument';

    await this.rabbitmq.consumeFromQueue(
      queueName,
      async (message: RAGDeleteDocumentRequest) => {
        await this.handleDeleteDocument(message);
      },
    );
  }

  /**
   * Handle delete document request
   */
  private async handleDeleteDocument(
    request: RAGDeleteDocumentRequest,
  ): Promise<void> {
    try {
      console.log(`Processing delete document: ${request.requestId}`, {
        chatbotId: request.chatbotId,
        documentId: request.documentId,
      });

      // Validate request
      if (
        !request.requestId ||
        !request.chatbotId ||
        !request.documentId ||
        !request.organizationId
      ) {
        console.error('Invalid delete document request:', request);
        return;
      }

      // Generate mock response
      const response: RAGDeleteDocumentResponse =
        this.mockData.generateDeleteDocumentResponse(request);

      // Publish response to callback queue
      await this.rabbitmq.publishResponse(request.organizationId, response);

      console.log(
        `Delete document processed successfully: ${request.requestId}`,
      );
    } catch (error) {
      console.error(
        `Error handling delete document ${request.requestId}:`,
        error,
      );
    }
  }
}

