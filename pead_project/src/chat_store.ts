import { chatRetriever } from "./chat_retriever.js";

let chatHistory: string[] = [];

export function addToChatHistory(user: string, assistant: string) {
  chatHistory.push(`User: ${user}\n\nAssistant: ${assistant}`);
}

export function getChatContext(): string[] {
  return chatHistory;
}

export function clearChatHistory() {
  chatHistory = [];
  chatRetriever.rebuildFromHistory();
}