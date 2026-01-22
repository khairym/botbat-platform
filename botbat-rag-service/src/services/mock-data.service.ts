import { v4 as uuidv4 } from 'uuid';
import {
  RAGQueryRequest,
  RAGQueryResponse,
  RAGChunkDocumentRequest,
  RAGChunkDocumentResponse,
  RAGChunkWebsiteRequest,
  RAGChunkWebsiteResponse,
  RAGDeleteDocumentRequest,
  RAGDeleteDocumentResponse,
  RAGUpdateEmbeddingsRequest,
  RAGUpdateEmbeddingsResponse,
} from '../types/messages';

/**
 * Service to generate mock/static responses for RAG operations
 */
export class MockDataService {
  /**
   * Generate mock RAG query response
   */
  generateQueryResponse(request: RAGQueryRequest): RAGQueryResponse {
    const maxResults = request.maxResults || 5;
    const query = request.query || '';
    const startTime = Date.now();

    // Generate mock results
    const results = [];
    for (let i = 0; i < maxResults; i++) {
      const score = 0.7 + (Math.random() * 0.25); // Score between 0.7-0.95
      const docId = `doc-${String(i + 1).padStart(3, '0')}`;
      const chunkId = `chunk-${uuidv4().substring(0, 8)}`;

      results.push({
        content: this.generateMockContent(query, i),
        source: docId,
        score: Math.round(score * 100) / 100, // Round to 2 decimal places
        metadata: {
          chunkId,
          documentId: docId,
          pageNumber: i + 1,
        },
      });
    }

    const queryTime = Date.now() - startTime;

    return {
      requestId: request.requestId,
      chatbotId: request.chatbotId,
      conversationId: request.conversationId,
      results,
      queryTime,
    };
  }

  /**
   * Generate mock chunk document response
   */
  generateChunkDocumentResponse(
    request: RAGChunkDocumentRequest,
  ): RAGChunkDocumentResponse {
    const processingTime = 1500 + Math.random() * 1000; // 1.5-2.5 seconds
    const chunkCount = 8 + Math.floor(Math.random() * 12); // 8-20 chunks

    return {
      requestId: request.requestId,
      chatbotId: request.chatbotId,
      documentId: request.documentId,
      success: true,
      chunkCount,
      metadata: {
        processingTime: Math.round(processingTime),
        embeddingModel:
          request.metadata?.embeddingModel || 'text-embedding-ada-002',
      },
    };
  }

  /**
   * Generate mock chunk website response
   */
  generateChunkWebsiteResponse(
    request: RAGChunkWebsiteRequest,
  ): RAGChunkWebsiteResponse {
    const maxPages = request.metadata?.maxPages || 50;
    const pagesCrawled = Math.min(
      5 + Math.floor(Math.random() * 15),
      maxPages,
    ); // 5-20 pages (or maxPages)
    const chunkCount = pagesCrawled * (3 + Math.floor(Math.random() * 7)); // 3-10 chunks per page
    const processingTime = 2000 + Math.random() * 3000; // 2-5 seconds

    return {
      requestId: request.requestId,
      chatbotId: request.chatbotId,
      websiteId: request.websiteId,
      success: true,
      chunkCount,
      pagesCrawled,
      metadata: {
        processingTime: Math.round(processingTime),
        embeddingModel:
          request.metadata?.embeddingModel || 'text-embedding-ada-002',
      },
    };
  }

  /**
   * Generate mock delete document response
   */
  generateDeleteDocumentResponse(
    request: RAGDeleteDocumentRequest,
  ): RAGDeleteDocumentResponse {
    return {
      requestId: request.requestId,
      chatbotId: request.chatbotId,
      documentId: request.documentId,
      success: true,
    };
  }

  /**
   * Generate mock update embeddings response
   */
  generateUpdateEmbeddingsResponse(
    request: RAGUpdateEmbeddingsRequest,
  ): RAGUpdateEmbeddingsResponse {
    const chunkCount = 10 + Math.floor(Math.random() * 20); // 10-30 chunks
    const processingTime = 1000 + Math.random() * 2000; // 1-3 seconds

    return {
      requestId: request.requestId,
      chatbotId: request.chatbotId,
      documentId: request.documentId,
      success: true,
      metadata: {
        chunkCount,
        processingTime: Math.round(processingTime),
      },
    };
  }

  /**
   * Generate mock content based on query
   */
  private generateMockContent(query: string, index: number): string {
    const templates = [
      `Based on the knowledge base, here's relevant information about "${query}". This content provides detailed insights and answers related to your question. The information has been extracted from our documentation and knowledge base.`,
      `Regarding your question about "${query}", I found the following information in our knowledge base. This section covers important aspects and details that should help answer your inquiry.`,
      `In response to your query about "${query}", here's what I found: This section contains relevant information from our knowledge base that addresses your question. The content has been carefully selected to provide accurate and helpful information.`,
      `The knowledge base contains information related to "${query}". Here's what I discovered: This content provides context and details that should be helpful in answering your question.`,
      `I found relevant information about "${query}" in our knowledge base. This section includes important details and context that directly relates to your inquiry.`,
    ];

    const template = templates[index % templates.length];
    return template;
  }
}

