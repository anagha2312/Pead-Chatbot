import express from "express";
import cors from "cors";
import fs from "fs";
import { generateResponse } from "./openai/generate.js";
// import { initFaiss } from "./faiss.js";
import { getSources } from "./openai/sources.js";
import { clearChatHistory, getChatContext } from "./chat_store.js";
import { loadCatalog, saveCatalog } from "./utils/doc_catalog.js";
import multer from "multer";
import { RAW_DOCS_PATH } from "./config.js";
import path from "path";
import { addDocument, deleteDocument } from "./index.js";
const app = express();
const PORT = process.env.PORT || 8000;
app.use(cors());
app.use(express.json());
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, RAW_DOCS_PATH);
    },
    filename: (req, file, cb) => {
        cb(null, file.originalname);
    }
});
const upload = multer({ storage });
app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
});
app.post("/api/reset", (_req, res) => {
    clearChatHistory();
    return res.json({ status: "chat reset" });
});
app.post("/api/query", async (req, res) => {
    try {
        const { prompt } = req.body;
        console.log(prompt);
        console.log("Type of prompt:", typeof prompt);
        if (!prompt || typeof prompt !== "string") {
            return res.status(400).json({ error: "prompt must be a string" });
        }
        const context = getChatContext();
        const response = await generateResponse(prompt, context);
        const sources = await getSources(response);
        let y = res.json({
            prompt,
            response,
            sources
        });
        console.log(y);
        // addToChatHistory(prompt, response);
        console.log(getChatContext().length);
        return y;
    }
    catch (error) {
        console.error("Error generating response:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
});
app.post("/api/documents", upload.single("pdf"), async (req, res) => {
    try {
        const { title, authors, summary, link } = req.body;
        const file = req.file;
        if (!file) {
            return res.status(400).json({ error: "No file uploaded" });
        }
        const catalog = loadCatalog();
        // Find the smallest available paper_index
        const usedIndices = new Set(catalog.map(doc => doc.paper_index));
        let nextIndex = 1;
        while (usedIndices.has(nextIndex)) {
            nextIndex++;
        }
        const metadata = {
            paper_index: nextIndex,
            title,
            authors: authors ? JSON.parse(authors) : [],
            summary,
            link,
            text: '',
            filename: file.originalname
        };
        catalog.push(metadata);
        saveCatalog(catalog);
        const check = await addDocument(path.join(RAW_DOCS_PATH, file.originalname), nextIndex, metadata);
        console.log("Delete status:", check);
        res.status(201).json(metadata);
    }
    catch (err) {
        console.error("Upload error:", err);
        res.status(500).json({ error: "Upload failed" });
    }
});
app.delete("/api/documents/:id", async (req, res) => {
    const docId = req.params.id;
    let catalog = loadCatalog();
    const doc = catalog.find(d => d.paper_index.toString() === docId);
    if (!doc)
        return res.status(404).json({ error: "Not found" });
    catalog = catalog.filter(d => d.paper_index.toString() !== docId);
    saveCatalog(catalog);
    const check = await deleteDocument(Number(docId));
    console.log("Delete status:", check);
    fs.unlinkSync(path.join(RAW_DOCS_PATH, doc.filename));
    res.json({ success: true });
});
app.get("/api/documents", (_, res) => {
    res.json(loadCatalog());
});
async function startServer() {
    // await initFaiss(); 
    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
}
startServer().catch(err => {
    console.error("Failed to start server:", err);
    process.exit(1);
});
//# sourceMappingURL=server.js.map