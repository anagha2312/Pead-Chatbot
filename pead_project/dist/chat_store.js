import { chatRetriever } from "./chat_retriever.js";
let chatHistory = [];
export function addToChatHistory(user, assistant) {
    chatHistory.push(`User: ${user}\n\nAssistant: ${assistant}`);
}
export function getChatContext() {
    return chatHistory;
}
export function clearChatHistory() {
    chatHistory = [];
    chatRetriever.rebuildFromHistory();
}
//# sourceMappingURL=chat_store.js.map