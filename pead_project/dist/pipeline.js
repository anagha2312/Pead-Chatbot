import fs from "fs";
import path from "path";
import { loadPDF } from "./loaders/pdfLoaders.js";
import { chunkText } from "./utils/chunk.js";
import { populatePineconeIndex } from "./index.js";
import { PROCESSED_TEXT_PATH, DOCUMENT_CATALOG } from "./config.js";
async function runPipeline() {
    const files = fs.readdirSync("../data/v2");
    let allChunks = [];
    console.log("Extracting text from documents...");
    let i = 0;
    for (const file of files) {
        const ext = path.extname(file);
        const fullPath = path.join("../data/v2", file);
        const metadata = DOCUMENT_CATALOG[i];
        if (!metadata) {
            console.warn(`No metadata found for file: ${file}, skipping.`);
            continue;
        }
        let text = "";
        if (ext === ".pdf") {
            text = await loadPDF(fullPath);
            const baseName = path.basename(file, ext);
            const txtPath = path.join(PROCESSED_TEXT_PATH, `${baseName}.txt`);
            fs.writeFileSync(txtPath, text, "utf8");
        }
        else if (ext === ".txt") {
            text = fs.readFileSync(fullPath, "utf8");
        }
        else
            continue;
        const chunks = chunkText(text);
        i++;
        for (let j = 0; j < chunks.length; j++) {
            const chunk = chunks[j];
            allChunks.push({
                id: `doc_${i}_chunk_${j}`,
                text: chunk,
                title: metadata.title || file,
                authors: metadata.authors || [],
                summary: metadata.summary || '',
                paper_index: i
            });
        }
    }
    console.log(`Total chunks: ${allChunks.length}`);
    await populatePineconeIndex(allChunks);
    console.log("Pipeline completed successfully.");
}
runPipeline().catch(console.error);
//# sourceMappingURL=pipeline.js.map