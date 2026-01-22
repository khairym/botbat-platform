import { RabbitMQService } from './services/rabbitmq.service';
import { MockDataService } from './services/mock-data.service';
import { RAGQueryConsumer } from './consumers/rag-query.consumer';
import { ChunkDocumentConsumer } from './consumers/chunk-document.consumer';
import { ChunkWebsiteConsumer } from './consumers/chunk-website.consumer';
import { DeleteDocumentConsumer } from './consumers/delete-document.consumer';
import { UpdateEmbeddingsConsumer } from './consumers/update-embeddings.consumer';
import { config } from './config/config';

/**
 * Main entry point for the RAG service
 */
class RAGService {
  private rabbitmq: RabbitMQService;
  private mockData: MockDataService;
  private consumers: Array<{ start: () => Promise<void> }> = [];
  private isShuttingDown = false;

  constructor() {
    this.rabbitmq = new RabbitMQService();
    this.mockData = new MockDataService();

    // Initialize consumers
    this.consumers = [
      new RAGQueryConsumer(this.rabbitmq, this.mockData),
      new ChunkDocumentConsumer(this.rabbitmq, this.mockData),
      new ChunkWebsiteConsumer(this.rabbitmq, this.mockData),
      new DeleteDocumentConsumer(this.rabbitmq, this.mockData),
      new UpdateEmbeddingsConsumer(this.rabbitmq, this.mockData),
    ];
  }

  /**
   * Start the service
   */
  async start(): Promise<void> {
    console.log('Starting RAG Service...');
    console.log('Configuration:', {
      rabbitmq: config.rabbitmq.url,
      logLevel: config.logging.level,
    });

    try {
      // Connect to RabbitMQ
      await this.rabbitmq.connect();

      // Start all consumers
      console.log('Starting consumers...');
      for (const consumer of this.consumers) {
        await consumer.start();
      }

      console.log('RAG Service started successfully');
      console.log('Consuming from queues:');
      console.log('  - RAG.Query');
      console.log('  - RAG.ChunkDocument');
      console.log('  - RAG.ChunkWebsite');
      console.log('  - RAG.DeleteDocument');
      console.log('  - RAG.UpdateEmbeddings');
      console.log('');
      console.log('Publishing responses to callback queues: rag.responses.{organizationId}');
    } catch (error) {
      console.error('Failed to start RAG Service:', error);
      process.exit(1);
    }
  }

  /**
   * Stop the service gracefully
   */
  async stop(): Promise<void> {
    if (this.isShuttingDown) {
      return;
    }

    this.isShuttingDown = true;
    console.log('Stopping RAG Service...');

    try {
      await this.rabbitmq.close();
      console.log('RAG Service stopped');
    } catch (error) {
      console.error('Error stopping RAG Service:', error);
    }
  }
}

// Create and start service
const service = new RAGService();

// Handle graceful shutdown
const shutdown = async (signal: string) => {
  console.log(`\nReceived ${signal}, shutting down gracefully...`);
  await service.stop();
  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  service.stop().then(() => process.exit(1));
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
  service.stop().then(() => process.exit(1));
});

// Start the service
service.start().catch((error) => {
  console.error('Failed to start service:', error);
  process.exit(1);
});

