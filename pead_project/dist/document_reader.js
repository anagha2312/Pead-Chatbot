import fs from "fs";
import path from "path";
import { loadPDF } from "./loaders/pdfLoaders.js";
import { chunkText } from "./utils/chunk.js";
import { RAW_DOCS_PATH, PROCESSED_TEXT_PATH } from "./config.js";
async function runPipeline() {
    const files = fs.readdirSync(RAW_DOCS_PATH);
    let allChunks = [];
    console.log("Extracting text from documents...");
    for (const file of files) {
        const ext = path.extname(file);
        const fullPath = path.join(RAW_DOCS_PATH, file);
        let text = "";
        if (ext === ".pdf") {
            text = await loadPDF(fullPath);
        }
        else if (ext === ".txt") {
            text = fs.readFileSync(fullPath, "utf8");
        }
        else
            continue;
        // Save cleaned text
        const outPath = path.join(PROCESSED_TEXT_PATH, file.replace(ext, ".txt"));
        fs.writeFileSync(outPath, text);
        console.log("Saved processed:", outPath);
        const chunks = chunkText(text);
        allChunks.push(...chunks);
    }
    console.log(`Total chunks: ${allChunks.length}`);
    // Generate embeddings
    //   console.log("Generating embeddings...");
    //   const embeddings = await embedText(allChunks);
    //   // Create & save vector index
    //   const dim = embeddings[0].length;
    //   const store = new FaissStore(dim);
    //   store.add(embeddings);
    //   store.save();
    console.log("Pipeline completed successfully.");
    runPipeline().catch(console.error);
}
//# sourceMappingURL=document_reader.js.map