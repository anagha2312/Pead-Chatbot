import { EmbeddedChunk, RetrievedDocument } from './config.js';
export declare class LocalFaissIndex {
    private index;
    private documents;
    constructor();
    addDocuments(docs: EmbeddedChunk[]): void;
    search(queryVector: number[], topK: number): RetrievedDocument[];
}
declare let faissIndex: LocalFaissIndex;
export declare function initFaiss(): Promise<void>;
export { faissIndex };
//# sourceMappingURL=faiss.d.ts.map