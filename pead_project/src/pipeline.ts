import fs from "fs";
import path from "path";
import { loadPDF } from "./loaders/pdfLoaders.js";
import { chunkText } from "./utils/chunk.js";
import { sleep } from "./utils/utils.js";
import { populatePineconeIndex } from "./index.js";
import { RAW_DOCS_PATH, PROCESSED_TEXT_PATH, CHUNK_SIZE, CHUNK_OVERLAP, DOCUMENT_CATALOG, ChunkData } from "./config.js";

async function runPipeline() {
  const files = fs.readdirSync(PROCESSED_TEXT_PATH);

  let allChunks: ChunkData[] = [];

  console.log("Extracting text from documents...");
  let i = 0;
  for (const file of files) {
    const ext = path.extname(file);
    const fullPath = path.join(PROCESSED_TEXT_PATH, file);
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
    } else if (ext === ".txt") {
      text = fs.readFileSync(fullPath, "utf8");
    } else continue;
    const chunks = chunkText(text);
    i++;
    
    for (let j = 0; j < chunks.length; j++) {
      const chunk = chunks[j];
      allChunks.push({
          id: `doc_${i}_chunk_${j}`, // Unique ID for each chunk
          text: chunk,
          title: metadata.title || file,
          authors: metadata.authors || [],
          summary: metadata.summary || '',
          paper_index: i
      } as ChunkData);
    }
  }

  console.log(`Total chunks: ${allChunks.length}`);
  await populatePineconeIndex(allChunks);
  console.log("Pipeline completed successfully.");

}

runPipeline().catch(console.error);