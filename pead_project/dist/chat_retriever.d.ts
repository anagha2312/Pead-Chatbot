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
export declare class ChatContextRetriever {
    private index;
    private chatEntries;
    constructor();
    addChatExchange(userQuery: string, assistantResponse: string): Promise<void>;
    retrieveRelevantContext(queryEmbedding: number[], topK?: number): Promise<RelevantChatContext[]>;
    rebuildFromHistory(): Promise<void>;
    getIndexSize(): number;
}
export declare const chatRetriever: ChatContextRetriever;
//# sourceMappingURL=chat_retriever.d.ts.map