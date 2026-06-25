import OpenAI from "openai";
import { EmbeddedChunk, OPENAI_API_KEY, TOP_K, TOP_K_CHAT } from "../config.js";
import { buildRagPrompt } from "../utils/build_prompt.js";
import { createEmbedding } from "./embed.js";
import { retrieveRelevantChunks, retrieveRelevantChunksPipeline } from "../index.js";
import { chatRetriever } from "../chat_retriever.js";
import { addToChatHistory } from "../chat_store.js";

const client = new OpenAI({
  apiKey: OPENAI_API_KEY,
});

export async function generateResponse(
    query: string,
    context: string[]
): Promise<string>{
    const queryEmbedding = await createEmbedding(query);

    const relevantChunks = await retrieveRelevantChunks(
      queryEmbedding,
      TOP_K
    );
    const relevantChatContext = await chatRetriever.retrieveRelevantContext(
      queryEmbedding,
      TOP_K_CHAT
    );

    const prompt = await buildRagPrompt(query, relevantChunks, relevantChatContext);

    const response = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: prompt },
      ],
      temperature: 0.2,
    });
    
    if (!response.choices[0] || !response.choices[0].message) {
      throw new Error("No response returned from OpenAI");
    }
    
    const assistantResponse = response.choices[0].message.content ?? "";
    
    addToChatHistory(query, assistantResponse);
    await chatRetriever.addChatExchange(query, assistantResponse);
    
    return assistantResponse;
}
