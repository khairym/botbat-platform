/**
 * RabbitMQ message contracts for RAG service communication
 * Matching botbat-apis/src/modules/rag-chatbot/contracts/rag-message.contract.ts
 */

export enum RAGMessageType {
  QUERY = 'rag.query',
  CHUNK_DOCUMENT = 'rag.chunk_document',
  CHUNK_WEBSITE = 'rag.chunk_website',
  DELETE_DOCUMENT = 'rag.delete_document',
  UPDATE_EMBEDDINGS = 'rag.update_embeddings',
}

/**
 * RAG Query Request - Sent to RAG service for knowledge retrieval
 */
export interface RAGQueryRequest {
  type: RAGMessageType.QUERY;
  requestId: string;
  chatbotId: string;
  conversationId: string;
  query: string;
  maxResults?: number;
  similarityThreshold?: number;
  metadata?: {
    organizationId?: string;
    customerId?: string;
    [key: string]: any;
  };
}

/**
 * RAG Query Response - Response from RAG service
 */
export interface RAGQueryResponse {
  requestId: string;
  chatbotId: string;
  conversationId: string;
  results: Array<{
    content: string;
    source: string;
    score: number;
    metadata?: {
      chunkId?: string;
      documentId?: string;
      pageNumber?: number;
      [key: string]: any;
    };
  }>;
  queryTime?: number;
  error?: string;
}

/**
 * RAG Chunk Document Request
 */
export interface RAGChunkDocumentRequest {
  type: RAGMessageType.CHUNK_DOCUMENT;
  requestId: string;
  chatbotId: string;
  documentId: string;
  organizationId: string;
  s3Key: string;
  s3Url: string;
  fileName: string;
  mimeType: string;
  metadata?: {
    fileId?: string;
    embeddingModel?: string;
    chunkSize?: number;
    chunkOverlap?: number;
    [key: string]: any;
  };
}

/**
 * RAG Chunk Document Response
 */
export interface RAGChunkDocumentResponse {
  requestId: string;
  chatbotId: string;
  documentId: string;
  success: boolean;
  chunkCount?: number;
  error?: string;
  metadata?: {
    processingTime?: number;
    embeddingModel?: string;
    [key: string]: any;
  };
}

/**
 * RAG Delete Document Request
 */
export interface RAGDeleteDocumentRequest {
  type: RAGMessageType.DELETE_DOCUMENT;
  requestId: string;
  chatbotId: string;
  documentId: string;
  organizationId: string;
}

/**
 * RAG Delete Document Response
 */
export interface RAGDeleteDocumentResponse {
  requestId: string;
  chatbotId: string;
  documentId: string;
  success: boolean;
  error?: string;
}

/**
 * RAG Update Embeddings Request
 */
export interface RAGUpdateEmbeddingsRequest {
  type: RAGMessageType.UPDATE_EMBEDDINGS;
  requestId: string;
  chatbotId: string;
  documentId: string;
  organizationId: string;
  embeddingModel: string;
}

/**
 * RAG Update Embeddings Response
 */
export interface RAGUpdateEmbeddingsResponse {
  requestId: string;
  chatbotId: string;
  documentId: string;
  success: boolean;
  error?: string;
  metadata?: {
    chunkCount?: number;
    processingTime?: number;
  };
}

/**
 * RAG Chunk Website Request
 */
export interface RAGChunkWebsiteRequest {
  type: RAGMessageType.CHUNK_WEBSITE;
  requestId: string;
  chatbotId: string;
  websiteId: string;
  organizationId: string;
  websiteUrl: string;
  metadata?: {
    maxDepth?: number;
    maxPages?: number;
    allowedDomains?: string[];
    embeddingModel?: string;
    chunkSize?: number;
    chunkOverlap?: number;
    [key: string]: any;
  };
}

/**
 * RAG Chunk Website Response
 */
export interface RAGChunkWebsiteResponse {
  requestId: string;
  chatbotId: string;
  websiteId: string;
  success: boolean;
  chunkCount?: number;
  pagesCrawled?: number;
  error?: string;
  metadata?: {
    processingTime?: number;
    embeddingModel?: string;
    [key: string]: any;
  };
}

/**
 * Union type for all RAG requests
 */
export type RAGRequest =
  | RAGQueryRequest
  | RAGChunkDocumentRequest
  | RAGChunkWebsiteRequest
  | RAGDeleteDocumentRequest
  | RAGUpdateEmbeddingsRequest;

/**
 * Union type for all RAG responses
 */
export type RAGResponse =
  | RAGQueryResponse
  | RAGChunkDocumentResponse
  | RAGChunkWebsiteResponse
  | RAGDeleteDocumentResponse
  | RAGUpdateEmbeddingsResponse;

