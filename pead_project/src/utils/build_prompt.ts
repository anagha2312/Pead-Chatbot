import { RetrievedDocument } from "../config.js";
import { RelevantChatContext } from "../chat_retriever.js";

export function buildRagPrompt(
    question: string, 
    retrievedDocs: RetrievedDocument[],
    chatContext?: RelevantChatContext[]
): string {

    const context = retrievedDocs.map((doc, index) => {
            return `(Paper Index: ${doc.metadata.paper_index})
    Title: ${doc.metadata.title}
    Content: ${doc.metadata.text}
    Similarity Score: ${doc.score.toFixed(4)}`;
        })
        .join('\n\n---\n\n');

    let chatHistorySection = '';
    if (chatContext && chatContext.length > 0) {
        const relevantChats = chatContext
            .filter(chat => chat.score > 0.4)
            .slice(0, 3) 
            .map((chat, idx) => {
                const recencyLabel = chat.recencyWeight > 0.7 ? '(Recent)' : 
                                   chat.recencyWeight > 0.4 ? '(Moderately Recent)' : '(Earlier)';
                return `${recencyLabel}\n${chat.exchange}\n[Relevance: ${chat.score.toFixed(3)}]`;
            })
            .join('\n\n---\n\n');
        
        if (relevantChats) {
            chatHistorySection = `\n\nPrevious Relevant Conversation History (retrieved via semantic similarity):\n${relevantChats}\n\n---\n`;
        }
    }

    const prompt = `
You are a precise and truthful research assistant.

**Instructions:**
1. Use ONLY the context provided below to answer the question
2. If the answer is not contained in the context, respond with: "I do not have enough information to answer that."
3. When answering, cite the source by including the paper index in square brackets, (e.g., [5] or [4][6] in case of multiple sources) at all relevant locations itself (not directly at the end).
4. If multiple documents support your answer, cite all relevant paper indices.
5. Do not use external knowledge or make assumptions beyond what is explicitly stated in the context
6. You may reference previous conversation history if it helps provide continuity

${chatHistorySection}

Prioritize the most relevant and recent information from the document context to ensure accuracy and Answer the query in about 5-6 lines.

Document Context:
${context}

Question:
${question}

Answer:`.trim();

    return prompt;
}