import faiss from 'faiss-node';
import { dimension } from './config.js';
import { getChatContext } from './chat_store.js';
import { createEmbedding } from './openai/embed.js';

export interface ChatEntry {
  exchange: string;
  embedding: number[];
  userQuery: string;
  timestamp: number;
}

export interface RelevantChatContext {
  exchange: string;
  score: number;
  recencyWeight: number;
}

export class ChatContextRetriever {
  private index: faiss.IndexFlatL2;
  private chatEntries: ChatEntry[];

  constructor() {
    this.index = new faiss.IndexFlatL2(dimension);
    this.chatEntries = [];
  }

  async addChatExchange(userQuery: string, assistantResponse: string) {
    try {
      const embedding = await createEmbedding(`User: ${userQuery}\n\nAssistant: ${assistantResponse}`);
      
      const entry: ChatEntry = {
        exchange: `User: ${userQuery}\n\nAssistant: ${assistantResponse}`,
        embedding,
        userQuery,
        timestamp: Date.now()
      };
      this.index.add(embedding);
      this.chatEntries.push(entry);
    } catch (error) {
      console.error('Error adding chat exchange to index:', error);
    }
  }

  async retrieveRelevantContext(
    queryEmbedding: number[],
    topK: number = 3
  ): Promise<RelevantChatContext[]> {
    if (this.chatEntries.length === 0) {
      return [];
    }
    const k = Math.min(topK, this.chatEntries.length);
    
    try {
      const { distances, labels } = this.index.search(queryEmbedding, k);

      if (!labels || !distances) return [];

      const now = Date.now();
      const maxAge = 3600000;

      return labels
        .map((idx: number, i: number) => {
          if (idx === -1 || idx >= this.chatEntries.length) return null;

          const entry = this.chatEntries[idx];
          if (!entry) return null;

          const distArray = Array.isArray(distances) ? distances : [distances];
          const dist = distArray[i];
          if (dist === undefined) return null;

          const semanticScore = 1 / (1 + dist);
          const age = now - entry.timestamp;
          const recencyWeight = Math.exp(-age / maxAge);

          const combinedScore = semanticScore * 0.7 + 0.3 * recencyWeight;

          return {
            exchange: entry.exchange,
            score: combinedScore,
            recencyWeight
          };
        })
        .filter(Boolean) as RelevantChatContext[];
    } catch (error) {
      console.error('Error retrieving chat context:', error);
      return [];
    }
  }


async rebuildFromHistory() {
    const history = getChatContext();

    // Always reinitialize the index and clear entries, even if history is empty
    this.index = new faiss.IndexFlatL2(dimension);
    this.chatEntries = [];

    if (history.length === 0) {
      return;
    }

    for (const exchange of history) {
        try {
        const parts = exchange.split('\n\nAssistant:');
        const userQuery = (parts[0] || '').replace('User: ', '');
        const assistantResponse = (parts[1] || '');
        
        if (userQuery) {
          await this.addChatExchange(userQuery, assistantResponse);
        }
        } catch (error) {
        console.error('Error rebuilding chat index:', error);
        }
    }
}

    getIndexSize(): number {
    return this.chatEntries.length;
  }
}

export const chatRetriever = new ChatContextRetriever();
