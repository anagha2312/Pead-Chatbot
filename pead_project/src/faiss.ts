import * as faiss from 'faiss-node' ;
import { CHUNK_IDS_PATH, dimension, EmbeddedChunk, RetrievedDocument } from './config.js';
import { fetchFromPinecone } from './index.js';
import { loadJSON } from './utils/chunk_mapping.js';

export class LocalFaissIndex {
    private index: faiss.IndexFlatL2;
    private documents: EmbeddedChunk[];

    constructor() {
        this.index = new faiss.IndexFlatL2(dimension);
        this.documents = [];
    }

    addDocuments(docs: EmbeddedChunk[]) {
        if (docs.length === 0) return;

        const flat: number[] = [];
        for (let i = 0; i < docs.length; i++) {
            const doc = docs[i];
            if (!doc || !doc.embedding) continue;
            flat.push(...doc.embedding);
        }
        this.index.add(flat);
        this.documents.push(...docs);
    }

    search(queryVector: number[], topK: number): RetrievedDocument[] {
        const { distances, labels } = this.index.search(queryVector, topK);

        if (!labels || !distances) return [];

        return labels
        .map((idx: number, i: number) => {
            if (idx === -1) return null;
            const distArray = Array.isArray(distances) ? distances : [distances];

            const dist = distArray[i];
            if (dist === undefined) return null;

            const doc = this.documents[idx];
            if (!doc) return null;

            return {
            id: doc.id,
            score: 1 / (1 + dist),
            metadata: doc.metadata
            };
        })
        .filter(Boolean) as RetrievedDocument[];
    }
}

let faissIndex: LocalFaissIndex;
export async function initFaiss() {
    const values = loadJSON(CHUNK_IDS_PATH);
    if (!values || !Array.isArray(values) || values.length === 0) {
        throw new Error("No chunk IDs found in local store.");
    }
    const chunks = await fetchFromPinecone(values);
    faissIndex = new LocalFaissIndex();
    faissIndex.addDocuments(chunks);
}

export { faissIndex };