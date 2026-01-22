import * as dotenv from 'dotenv';

dotenv.config();

export interface Config {
  rabbitmq: {
    url: string;
    username?: string;
    password?: string;
  };
  logging: {
    level: string;
  };
}

export const config: Config = {
  rabbitmq: {
    url: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
    username: process.env.RABBITMQ_USERNAME,
    password: process.env.RABBITMQ_PASSWORD,
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};

/**
 * Get callback queue name for organization
 */
export function getCallbackQueueName(organizationId: string): string {
  return `rag.responses.${organizationId}`;
}

