import OpenAI from "openai";
import { OPENAI_API_KEY } from "./config.js";
const client = new OpenAI({
    apiKey: OPENAI_API_KEY,
});
export async function createEmbedding(text) {
    if (!process.env.OPENAI_API_KEY) {
        throw new Error("OPENAI_API_KEY not set in .env");
    }
    const response = await client.embeddings.create({
        model: "text-embedding-3-small",
        input: text,
    });
    console.log("Embedding response:", response);
    if (!response.data[0]) {
        throw new Error("No embedding returned from OpenAI");
    }
    return response.data[0].embedding;
}
(async () => {
    const embedding = await createEmbedding("Hello world");
    console.log("Sample embedding:", embedding);
})();
//# sourceMappingURL=embed.js.map