import * as amqp from 'amqplib';
import { config, getCallbackQueueName } from '../config/config';

/**
 * RabbitMQ Service for connection management and message publishing
 */
export class RabbitMQService {
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;
  private isConnecting = false;

  /**
   * Connect to RabbitMQ
   */
  async connect(): Promise<void> {
    if (this.connection && this.channel) {
      return;
    }

    if (this.isConnecting) {
      // Wait for existing connection attempt
      while (this.isConnecting) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return;
    }

    this.isConnecting = true;

    try {
      const connectionOptions: amqp.Options.Connect = {
        heartbeat: 60,
      };

      if (config.rabbitmq.username && config.rabbitmq.password) {
        connectionOptions.username = config.rabbitmq.username;
        connectionOptions.password = config.rabbitmq.password;
      }

      this.connection = await amqp.connect(config.rabbitmq.url, connectionOptions);
      this.channel = await this.connection.createChannel();

      this.connection.on('error', (err) => {
        console.error('RabbitMQ connection error:', err);
        this.connection = null;
        this.channel = null;
      });

      this.connection.on('close', () => {
        console.log('RabbitMQ connection closed');
        this.connection = null;
        this.channel = null;
      });

      console.log('Connected to RabbitMQ');
    } catch (error) {
      console.error('Failed to connect to RabbitMQ:', error);
      this.connection = null;
      this.channel = null;
      throw error;
    } finally {
      this.isConnecting = false;
    }
  }

  /**
   * Ensure connection is active, reconnect if needed
   */
  private async ensureConnection(): Promise<void> {
    if (!this.connection || !this.channel) {
      await this.connect();
    }
  }

  /**
   * Publish message to a queue
   */
  async publishToQueue(queueName: string, message: any): Promise<boolean> {
    await this.ensureConnection();

    if (!this.channel) {
      throw new Error('RabbitMQ channel not available');
    }

    // Ensure queue exists
    await this.channel.assertQueue(queueName, { durable: true });

    return this.channel.sendToQueue(
      queueName,
      Buffer.from(JSON.stringify(message)),
      { persistent: true },
    );
  }

  /**
   * Consume messages from a queue
   */
  async consumeFromQueue(
    queueName: string,
    onMessage: (message: any) => Promise<void>,
    options?: { noAck?: boolean },
  ): Promise<void> {
    await this.ensureConnection();

    if (!this.channel) {
      throw new Error('RabbitMQ channel not available');
    }

    // Ensure queue exists
    await this.channel.assertQueue(queueName, { durable: true });

    const noAck = options?.noAck || false;

    await this.channel.consume(
      queueName,
      async (msg) => {
        if (!msg) {
          return;
        }

        try {
          const content = JSON.parse(msg.content.toString());
          await onMessage(content);

          if (!noAck) {
            this.channel?.ack(msg);
          }
        } catch (error) {
          console.error(`Error processing message from ${queueName}:`, error);
          if (!noAck) {
            this.channel?.nack(msg, false, false); // Don't requeue on error
          }
        }
      },
      { noAck },
    );

    console.log(`Started consuming from queue: ${queueName}`);
  }

  /**
   * Publish response to callback queue
   */
  async publishResponse(organizationId: string, response: any): Promise<void> {
    const callbackQueue = getCallbackQueueName(organizationId);
    await this.publishToQueue(callbackQueue, response);
    console.log(`Published response to callback queue: ${callbackQueue}`);
  }

  /**
   * Close connection
   */
  async close(): Promise<void> {
    if (this.channel) {
      await this.channel.close();
      this.channel = null;
    }
    if (this.connection) {
      await this.connection.close();
      this.connection = null;
    }
    console.log('RabbitMQ connection closed');
  }
}

