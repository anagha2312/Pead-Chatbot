import faiss from 'faiss-node';
import { dimension } from './config.js';
import { getChatContext } from './chat_store.js';
import { createEmbedding } from './openai/embed.js';
export class ChatContextRetriever {
    index;
    chatEntries;
    constructor() {
        this.index = new faiss.IndexFlatL2(dimension);
        this.chatEntries = [];
    }
    async addChatExchange(userQuery, assistantResponse) {
        try {
            const embedding = await createEmbedding(`User: ${userQuery}\n\nAssistant: ${assistantResponse}`);
            const entry = {
                exchange: `User: ${userQuery}\n\nAssistant: ${assistantResponse}`,
                embedding,
                userQuery,
                timestamp: Date.now()
            };
            this.index.add(embedding);
            this.chatEntries.push(entry);
        }
        catch (error) {
            console.error('Error adding chat exchange to index:', error);
        }
    }
    async retrieveRelevantContext(queryEmbedding, topK = 3) {
        if (this.chatEntries.length === 0) {
            return [];
        }
        const k = Math.min(topK, this.chatEntries.length);
        try {
            const { distances, labels } = this.index.search(queryEmbedding, k);
            if (!labels || !distances)
                return [];
            const now = Date.now();
            const maxAge = 3600000;
            return labels
                .map((idx, i) => {
                if (idx === -1 || idx >= this.chatEntries.length)
                    return null;
                const entry = this.chatEntries[idx];
                if (!entry)
                    return null;
                const distArray = Array.isArray(distances) ? distances : [distances];
                const dist = distArray[i];
                if (dist === undefined)
                    return null;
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
                .filter(Boolean);
        }
        catch (error) {
            console.error('Error retrieving chat context:', error);
            return [];
        }
    }
    async rebuildFromHistory() {
        const history = getChatContext();
        if (history.length === 0) {
            return;
        }
        this.index = new faiss.IndexFlatL2(dimension);
        this.chatEntries = [];
        for (const exchange of history) {
            try {
                const parts = exchange.split('\n\nAssistant:');
                const userQuery = (parts[0] || '').replace('User: ', '');
                const assistantResponse = (parts[1] || '');
                if (userQuery) {
                    await this.addChatExchange(userQuery, assistantResponse);
                }
            }
            catch (error) {
                console.error('Error rebuilding chat index:', error);
            }
        }
    }
    getIndexSize() {
        return this.chatEntries.length;
    }
}
export const chatRetriever = new ChatContextRetriever();
//# sourceMappingURL=chat_retriever.js.map