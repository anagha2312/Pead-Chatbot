import { Pinecone } from "@pinecone-database/pinecone";
import { PINECONE_API_KEY, INDEX_NAME, CHUNK_IDS_PATH, DOC_MAP_PATH } from "./config.js";
import { batch_size } from "./config.js";
import { createEmbedding } from "./openai/embed.js";
import { ensureStore, loadJSON, saveJSON } from "./utils/chunk_mapping.js";
import { faissIndex } from "./faiss.js";
import fs from "fs";
import path from "path";
import { loadPDF } from "./loaders/pdfLoaders.js";
import { chunkText } from "./utils/chunk.js";
// import pdf from "pdf-parse";
const pinecone = new Pinecone({
    apiKey: PINECONE_API_KEY,
});
export async function retrieveRelevantChunks(query, topK) {
    const index = pinecone.index(INDEX_NAME);
    try {
        const queryResponse = await index.namespace('').query({
            vector: query,
            topK: topK,
            includeMetadata: true,
            includeValues: false
        });
        const results = queryResponse.matches.map(match => ({
            id: match.id,
            score: match.score || 0,
            metadata: {
                title: match.metadata?.title || '',
                authors: match.metadata?.authors || [],
                summary: match.metadata?.summary || '',
                paper_index: match.metadata?.paper_index || 0,
                text: match.metadata?.text || '',
                link: match.metadata?.link || '',
                filename: match.metadata?.filename || ''
            }
        }));
        return results;
    }
    catch (error) {
        console.error('Error retrieving documents with filter:', error);
        throw error;
    }
}
export async function retrieveRelevantChunksPipeline(query, topK) {
    try {
        console.log("Retrieving documents via FAISS...");
        return faissIndex.search(query, topK);
    }
    catch (error) {
        console.error("Error retrieving documents via FAISS:", error);
        throw error;
    }
}
async function createPineconeRecord(text, authors, title, paper_index, summary, chunkId, link) {
    const embedding = await createEmbedding(text);
    return {
        id: chunkId,
        values: embedding,
        metadata: {
            title: title,
            authors: authors,
            summary: summary,
            paper_index: paper_index,
            text: text,
            link: link,
        },
    };
}
export async function fetchFromPinecone(ids) {
    const index = pinecone.index(INDEX_NAME);
    const response = await index.fetch(ids);
    const docs = [];
    for (const [id, record] of Object.entries(response.records ?? {})) {
        if (!record.values)
            continue;
        docs.push({
            id: id,
            embedding: record.values,
            metadata: {
                title: record.metadata?.title || '',
                authors: record.metadata?.authors || [],
                summary: record.metadata?.summary || '',
                paper_index: record.metadata?.paper_index || 0,
                text: record.metadata?.text || '',
                link: record.metadata?.link || '',
                filename: record.metadata?.filename || ''
            }
        });
    }
    return docs;
}
export async function populatePineconeIndex(chunks) {
    try {
        ensureStore();
        const index = pinecone.Index(INDEX_NAME);
        const initialStats = await index.describeIndexStats();
        console.log(`Initial record count: ${initialStats.totalRecordCount}`);
        const allChunkIds = loadJSON(CHUNK_IDS_PATH);
        const docToChunks = loadJSON(DOC_MAP_PATH);
        const batchSize = batch_size;
        for (let i = 0; i < chunks.length; i += batchSize) {
            const batch = chunks.slice(i, i + batchSize);
            console.log(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(chunks.length / batchSize)}`);
            const records = await Promise.all(batch.map(chunk => {
                const chunkId = chunk.id;
                const docId = String(chunk.paper_index);
                allChunkIds.push(chunkId);
                if (!docToChunks[docId]) {
                    docToChunks[docId] = [];
                }
                docToChunks[docId].push(chunkId);
                return createPineconeRecord(chunk.text, chunk.authors, chunk.title, chunk.paper_index, chunk.summary, chunk.id);
            }));
            await index.namespace('').upsert(records);
            console.log(`Upserted ${records.length} records`);
        }
        saveJSON(CHUNK_IDS_PATH, Array.from(new Set(allChunkIds)));
        saveJSON(DOC_MAP_PATH, docToChunks);
        const finalStats = await index.describeIndexStats();
        console.log(`Final record count: ${finalStats.totalRecordCount}`);
    }
    catch (error) {
        console.error("An error occurred during Pinecone upsert:", error);
    }
}
export async function addDocument(filePath, nextPaperIndex, metadata) {
    try {
        ensureStore();
        const ext = path.extname(filePath);
        let text = "";
        if (ext === ".pdf") {
            text = await loadPDF(filePath);
        }
        else if (ext === ".txt") {
            text = fs.readFileSync(filePath, "utf8");
        }
        else {
            return { success: false, chunksAdded: 0, error: `Unsupported file type: ${ext}` };
        }
        const docToChunks = loadJSON(DOC_MAP_PATH);
        const chunks = chunkText(text);
        const chunkDataArray = [];
        for (let j = 0; j < chunks.length; j++) {
            const chunk = chunks[j];
            chunkDataArray.push({
                id: `doc_${nextPaperIndex}_chunk_${j}`,
                text: chunk,
                title: metadata.title || path.basename(filePath),
                authors: metadata.authors || [],
                summary: metadata.summary || '',
                paper_index: nextPaperIndex
            });
        }
        populatePineconeIndex(chunkDataArray).catch(err => {
            console.error("Error populating Pinecone index for new document:", err);
        });
        console.log(`Successfully added document with ${chunkDataArray.length} chunks (paper_index: ${nextPaperIndex})`);
        return {
            success: true,
            chunksAdded: chunkDataArray.length
        };
    }
    catch (error) {
        console.error("Error adding document to Pinecone:", error);
        return {
            success: false,
            chunksAdded: 0,
            error: error instanceof Error ? error.message : String(error)
        };
    }
}
export async function deleteDocument(paperIndex) {
    try {
        ensureStore();
        const index = pinecone.Index(INDEX_NAME);
        const docToChunks = loadJSON(DOC_MAP_PATH);
        const allChunkIds = loadJSON(CHUNK_IDS_PATH);
        const docId = String(paperIndex);
        const chunkIdsToDelete = docToChunks[docId];
        if (!chunkIdsToDelete || chunkIdsToDelete.length === 0) {
            return {
                success: false,
                chunksDeleted: 0,
                error: `No chunks found for paper_index: ${paperIndex}`
            };
        }
        const batchSize = batch_size;
        for (let i = 0; i < chunkIdsToDelete.length; i += batchSize) {
            const batch = chunkIdsToDelete.slice(i, i + batchSize);
            await index.namespace('').deleteMany(batch);
            console.log(`Deleted batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(chunkIdsToDelete.length / batchSize)}`);
        }
        const updatedAllChunkIds = allChunkIds.filter(id => !chunkIdsToDelete.includes(id));
        delete docToChunks[docId];
        saveJSON(CHUNK_IDS_PATH, updatedAllChunkIds);
        saveJSON(DOC_MAP_PATH, docToChunks);
        console.log(`Successfully deleted ${chunkIdsToDelete.length} chunks for paper_index: ${paperIndex}`);
        return {
            success: true,
            chunksDeleted: chunkIdsToDelete.length
        };
    }
    catch (error) {
        console.error("Error deleting document from Pinecone:", error);
        return {
            success: false,
            chunksDeleted: 0,
            error: error instanceof Error ? error.message : String(error)
        };
    }
}
//# sourceMappingURL=index.js.map