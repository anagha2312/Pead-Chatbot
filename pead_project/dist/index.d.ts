import { EmbeddedChunk, ChunkData } from "./config.js";
import { MetaData, RetrievedDocument } from "./config.js";
export declare function retrieveRelevantChunks(query: number[], topK: number): Promise<RetrievedDocument[]>;
export declare function retrieveRelevantChunksPipeline(query: number[], topK: number): Promise<RetrievedDocument[]>;
export declare function fetchFromPinecone(ids: string[]): Promise<EmbeddedChunk[]>;
export declare function populatePineconeIndex(chunks: ChunkData[]): Promise<void>;
export declare function addDocument(filePath: string, nextPaperIndex: number, metadata: Partial<MetaData>): Promise<{
    success: boolean;
    chunksAdded: number;
    error?: string;
}>;
export declare function deleteDocument(paperIndex: number): Promise<{
    success: boolean;
    chunksDeleted: number;
    error?: string;
}>;
//# sourceMappingURL=index.d.ts.map