# PEAD Research Chatbot

A full-stack Retrieval-Augmented Generation (RAG) chatbot application for querying academic research papers on Post-Earnings-Announcement Drift (PEAD). The system uses semantic search, embeddings, and conversational AI to provide contextually accurate answers with source citations.

---

## 📋 Table of Contents

- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Backend (pead_project)](#backend-pead_project)
- [Frontend](#frontend)
- [Key Features](#key-features)
- [UI Screenshots](#ui-screenshots)

---

## 🎯 Project Overview

This application enables researchers and students to interact with a curated collection of academic papers on PEAD through natural language queries. The system:

- **Retrieves** relevant document chunks using semantic similarity search (Pinecone vector database)
- **Augments** prompts with contextual chat history and retrieved documents
- **Generates** precise, citation-backed responses using OpenAI GPT models
- **Tracks** conversation history with semantic relevance scoring
- **Manages** documents dynamically (upload/delete PDFs)

---

## 🏗 Architecture

### Technology Stack

**Backend:**
- **Runtime:** Node.js with TypeScript
- **Vector DB:** Pinecone (cloud-hosted) with FAISS (local indexing)
- **Embeddings:** OpenAI `text-embedding-3-small` (1536 dimensions)
- **LLM:** OpenAI GPT-4.1-mini
- **Server:** Express.js

**Frontend:**
- **Framework:** Next.js 15 (App Router)
- **UI Library:** React 19 with TypeScript
- **Styling:** Tailwind CSS
- **State Management:** React hooks (useState, useEffect)

### Data Flow

```
User Query (Frontend)
    ↓
Next.js API Route (/api/query)
    ↓
Backend Server (localhost:8000)
    ↓
1. Create query embedding
2. Retrieve relevant chunks (Pinecone)
3. Retrieve relevant chat context (FAISS)
4. Build RAG prompt
5. Generate response (OpenAI)
6. Store chat history
    ↓
Return response + sources
    ↓
Display in UI with citations
```

---

## 🔧 Backend (pead_project)

### Core Files & Functionality

#### **1. `src/server.ts`**
**Main Express server handling API endpoints**

**Endpoints:**
- `GET /health` - Health check
- `POST /api/query` - Process user queries
- `POST /api/reset` - Clear chat history
- `POST /api/documents` - Upload new document
- `DELETE /api/documents/:id` - Delete document by paper_index
- `GET /api/documents` - List all documents

**Key Functions:**
- Initializes Express server with CORS
- Configures Multer for file uploads (stores in `./data/raw`)
- Manages document catalog (JSON-based)
- Assigns smallest available `paper_index` to new documents
- Delegates embedding/indexing to `index.ts`

---

#### **2. `src/index.ts`**
**Pinecone vector database operations**

**Core Functions:**

```typescript
retrieveRelevantChunks(query: number[], topK: number): Promise<RetrievedDocument[]>
```
- Searches Pinecone index for top-K semantically similar chunks
- Returns documents with metadata (title, authors, paper_index, text, score)

```typescript
populatePineconeIndex(chunks: ChunkData[]): Promise<void>
```
- Batch upserts document chunks to Pinecone
- Maintains local mappings:
  - `chunk_ids.json`: All chunk IDs
  - `doc_to_chunks.json`: Document → Chunk ID mapping
- Processes in batches of 16 (configurable)

```typescript
addDocument(filePath: string, paperIndex: number, metadata: MetaData): Promise<Object>
```
- Loads PDF/TXT file
- Chunks text (512 chars, 100 overlap)
- Creates embeddings and upserts to Pinecone
- Updates local mappings

```typescript
deleteDocument(paperIndex: number): Promise<Object>
```
- Retrieves chunk IDs for document
- Batch deletes from Pinecone
- Updates local mappings

**Helper:**
```typescript
createPineconeRecord(text, authors, title, paperIndex, summary, chunkId): Promise<PineconeRecord>
```
- Creates embedding for text
- Returns Pinecone record with metadata

---

#### **3. `src/openai/generate.ts`**
**Response generation orchestrator**

**Main Function:**
```typescript
generateResponse(query: string, context: string[]): Promise<string>
```

**Workflow:**
1. Create query embedding via `embed.ts`
2. Retrieve top-10 relevant chunks from Pinecone
3. Retrieve top-3 relevant chat exchanges from FAISS (via `chatRetriever`)
4. Build RAG prompt with `build_prompt.ts`
5. Call OpenAI Chat Completions API (GPT-4.1-mini, temperature 0.2)
6. Store Q&A pair in chat history (`chat_store.ts`)
7. Index exchange in FAISS (`chatRetriever`)

**System Prompt:**
- Enforces strict adherence to provided context
- Requires citation with paper indices `[1][2]`
- Rejects queries lacking sufficient context

---

#### **4. `src/openai/embed.ts`**
**Embedding creation**

```typescript
createEmbedding(text: string): Promise<number[]>
```
- Uses OpenAI `text-embedding-3-small` model
- Returns 1536-dimensional vector
- Used for both document chunks and queries

---

#### **5. `src/openai/sources.ts`**
**Citation extraction**

```typescript
getSources(responseText: string): Promise<Source[]>
```
- Parses response for `[N]` citations using regex
- Maps paper_index to document metadata from `document_catalog.json`
- Returns structured sources with title, link, excerpt, tag

**Output Format:**
```typescript
{
  name: "Paper Title",
  tag: "5",
  excerpt: "Summary...",
  chapter_name: "Paper Title",
  sourcelink: "https://..."
}
```

---

#### **6. `src/utils/build_prompt.ts`**
**RAG prompt construction**

```typescript
buildRagPrompt(question: string, retrievedDocs: RetrievedDocument[], chatContext?: RelevantChatContext[]): string
```

**Prompt Structure:**
```
1. System instructions (cite sources, reject ungrounded answers)

2. Previous chat history (if relevant, score > 0.4) which is labeled by recency: (Recent), (Moderately Recent), (Earlier)

3. Document context (top-10 chunks with paper_index, title, text, score)

4. User question
```

**Chat Context Filtering:**
- Filters exchanges with relevance score > 0.4
- Limits to 3 most relevant exchanges
- Includes recency weights (0-1 scale)

**Example Context Block:**
```
(Paper Index: 5)
Title: Post earnings announcement drift...
Content: This paper investigates...
Similarity Score: 0.8532
```

---

#### **7. `src/chat_retriever.ts`**
**Conversational context management**

**Class:** `ChatContextRetriever`

**Key Methods:**

```typescript
addChatExchange(userQuery: string, assistantResponse: string): Promise<void>
```
- Creates embedding for full exchange
- Stores in FAISS L2 index
- Tracks timestamp for recency weighting

```typescript
retrieveRelevantContext(queryEmbedding: number[], topK: number): Promise<RelevantChatContext[]>
```
- Searches FAISS index for similar past conversations
- Computes combined score:
  - **70% semantic similarity** (1 / (1 + L2_distance))
  - **30% recency weight** (exponential decay: e^(-age/1hour))
- Returns exchanges with scores and recency labels

```typescript
rebuildFromHistory(): Promise<void>
```
- Reconstructs FAISS index from `chatHistory` array
- Called on chat reset to clear index

**Singleton Instance:** `chatRetriever` - shared across application

---

#### **8. `src/chat_store.ts`**
**Simple chat history storage**

**Functions:**

```typescript
addToChatHistory(user: string, assistant: string): void
```
- Appends formatted exchange to in-memory array:
  ```
  User: <query>
  
  Assistant: <response>
  ```

```typescript
getChatContext(): string[]
```
- Returns full chat history array

```typescript
clearChatHistory(): void
```
- Clears history array
- Rebuilds FAISS index (via `chatRetriever`)

**Note:** History is **in-memory only** (resets on server restart)

---

#### **9. `src/faiss.ts`**
**Local FAISS indexing (unused in current flow)**

**Purpose:** Initially designed for local vector search alternative to Pinecone

**Class:** `LocalFaissIndex`
- Manages FAISS L2 index (1536 dimensions)
- `addDocuments()`: Adds chunk embeddings
- `search()`: Returns top-K similar documents

**Initialization:**
```typescript
initFaiss(): Promise<void>
```
- Fetches all chunk IDs from local storage
- Retrieves embeddings from Pinecone
- Populates FAISS index

**Current Status:** Code exists but not actively used (Pinecone handles retrieval)

---

#### **10. `src/config.ts`**
**Centralized configuration**

**Environment Variables:**
- `OPENAI_API_KEY`
- `PINECONE_API_KEY`

**Constants:**
- `INDEX_NAME`: "pead-small"
- `CHUNK_SIZE`: 1024 characters
- `CHUNK_OVERLAP`: 50 characters
- `TOP_K`: 10 (document retrieval)
- `TOP_K_CHAT`: 3 (chat history retrieval)
- `dimension`: 1536 (embedding size)

**Data Structures:**

```typescript
type MetaData = {
  title: string;
  authors: string[];
  summary: string;
  paper_index: number; // Unique document identifier
  text: string;        // Chunk content
  link: string;
  filename: string;
}

type ChunkData = {
  id: string;          // e.g., "doc_5_chunk_12"
  text: string;
  title: string;
  authors: string[];
  summary: string;
  paper_index: number;
}

type RetrievedDocument = {
  id: string;
  score: number;       // Cosine similarity
  metadata: MetaData;
}
```


---

#### **11. `src/utils/chunk.ts`**
**Text chunking utility**

```typescript
chunkText(text: string, chunkSize = CHUNK_SIZE, overlap = CHUNK_OVERLAP): string[]
```
- Splits text into overlapping chunks
- Default: 1024 chars per chunk, 50 char overlap
- Ensures no information loss at boundaries

**Example:**
```
Input: "Lorem ipsum dolor sit amet..." (3000 chars)
Output: [
  "Lorem ipsum... (0-1024)",
  "...dolor sit... (974-1998)",  // 50 char overlap
  "...amet... (1948-2972)",
  ...
]
```

---

#### **12. `src/utils/chunk_mapping.ts`**
**Local storage helpers**

**Functions:**

```typescript
ensureStore(): void
```
- Creates `./local_store/` directory
- Initializes `chunk_ids.json` → `[]`
- Initializes `doc_to_chunks.json` → `{}`

```typescript
loadJSON<T>(file: string): T
```
- Reads and parses JSON file

```typescript
saveJSON<T>(file: string, data: T): void
```
- Writes JSON with pretty-print formatting

**Storage Files:**
- `chunk_ids.json`: `["doc_1_chunk_0", "doc_1_chunk_1", ...]`
- `doc_to_chunks.json`: `{"1": ["doc_1_chunk_0", ...], "2": [...]}`

---

#### **13. `src/utils/doc_catalog.ts`**
**Document catalog management**

```typescript
loadCatalog(): MetaData[]
```
- Reads `./data/document_catalog.json`
- Returns array of document metadata

```typescript
saveCatalog(catalog: MetaData[]): void
```
- Writes updated catalog to disk
- Used after document upload/delete

---

#### **14. `src/loaders/pdfLoaders.ts`**
**PDF text extraction**

```typescript
loadPDF(path: string): Promise<string>
```
- Uses `pdf-parse` library
- Extracts raw text from PDF buffer
- Returns plain text string

---

#### **15. `src/pipeline.ts`**
**Batch document processing (initial setup)**

**Workflow:**
1. Reads all files from `./data/raw/`
2. Extracts text (PDF/TXT)
3. Chunks text (512 chars)
4. Maps chunks to document metadata from `document_catalog.json`
5. Calls `populatePineconeIndex()` to upsert all chunks

**Usage:** Run once to populate Pinecone with initial dataset

**Command:**
```bash
npm run pipeline  # Defined in package.json
```

---

#### **16. `src/main.ts`**
**Simple test script**

- Hardcoded test query: "When was PEAD first introduced?"
- Calls `generateResponse()` directly
- Logs response to console
- Used for local testing without frontend

---

## 🎨 Frontend

### Core Files

#### **1. `src/app/page.tsx`**
**Main chat interface**

**State Management:**
```typescript
const [prompt, setPrompt] = useState('');           // User input
const [messages, setMessages] = useState<Message[]>([]); // Chat history
const [error, setError] = useState<string | null>(null);
const [loading, setLoading] = useState(false);      // Loading spinner
```

**Message Type:**
```typescript
interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];  // Only for assistant messages
}
```

**Key Functions:**

**`handleSubmit(e: React.FormEvent)`**
1. Prevents default form submission
2. Appends user message to `messages` array
3. POSTs to `/api/query` with prompt
4. Appends assistant response + sources to `messages`
5. Handles errors gracefully

**UI Components:**

**Header:**
- Fixed navbar with logo
- User avatar placeholder

**Chat Messages:**
- Empty state: "What do you want to search today?"
- User messages: Large, bold text (3xl font)
- Assistant messages:
  - **Source pills** (hover for excerpt)
    - Blue tags for official sources (`[1]`, `[2]`)
    - Green tags for web sources (currently unused)
  - **Response text** with line breaks preserved
- Loading spinner: "Generating response..." (only on last message)

**Input Box:**
- Fixed bottom position
- Pill-shaped design (rounded-full)
- Auto-disabled during loading
- Submit button embedded in input

**Auto-Scroll:**
```typescript
useEffect(() => {
  messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
}, [messages]);
```
- Scrolls to latest message on update

**Reset on Load:**
```typescript
useEffect(() => {
  fetch("/api/reset", { method: "POST" }).catch(() => {});
}, []);
```
- Clears backend chat history on component mount

---

#### **2. `src/app/documents/page.tsx`**
**Document management interface**

**Features:**
- **Upload Form:**
  - File picker (PDF only)
  - Title input (optional, defaults to filename)
  - Link input (required)
  - Authors input (comma-separated)
  - Summary textarea
  - Validation: Disables upload if no file or link

- **Delete Form:**
  - Input for paper_index
  - Confirms deletion from catalog
  - Removes from Pinecone and filesystem

- **Document Grid:**
  - Displays all documents from catalog
  - Shows paper_index, title, authors, summary, link
  - 2-column responsive layout

**API Calls:**
```typescript
fetchDocs() // GET /api/documents
uploadDoc() // POST /api/documents (FormData)
deleteDocByIndex() // DELETE /api/documents/:id
```

**Styling:**
- Gradient background (blue-50 to indigo-100)
- Card-based layout with shadows
- Indigo accent colors
- Loading spinner during fetch

---

#### **3. `src/app/admin/page.tsx`**
**Admin dashboard (Supabase integration)**

**Two Tabs:**

**1. User Queries:**
- Fetches from Supabase `queries` table
- Displays:
  - User avatar (first letter)
  - User name
  - Query text
  - Timestamp (IST timezone, relative time)

**2. Knowledge Base:**
- **Upload Area:**
  - Drag-and-drop file upload
  - File picker fallback
  - Uploads to `/api/upload` (stores in `data/user_docs/`)
  - Inserts metadata to Supabase `uploaded_files` table

- **Document List:**
  - Fetches from Supabase `uploaded_files` table
  - Displays:
    - Filename
    - Upload time (formatted)
    - File size (MB)
    - Status badge (uploaded/processing/ready)
    - Delete button (trash icon)

---

### API Routes

#### **4. `src/app/api/query/route.ts`**
**Query proxy to backend**

```typescript
POST /api/query
Body: { prompt: string }
Response: { prompt, response, sources }
```

**Logic:**
1. Validates prompt (non-empty string)
2. Proxies to `http://localhost:8000/api/query`
3. Returns response JSON
4. Handles errors with 400/500 status codes

---

#### **5. `src/app/api/documents/route.ts`**
**Document CRUD proxy**

**GET `/api/documents`**
- Proxies to backend `GET /api/documents`
- Returns catalog array

**POST `/api/documents`**
- Receives FormData (pdf, title, authors, summary, link)
- Proxies to backend `POST /api/documents`
- Backend assigns paper_index and processes file

---

#### **6. `src/app/api/documents/[id]/route.ts`**
**Document deletion**

```typescript
DELETE /api/documents/:id
Response: { success: true }
```

**Logic:**
1. Extracts `id` from route params (async in Next.js 15)
2. Proxies to backend `DELETE /api/documents/:id`
3. Backend deletes from Pinecone and filesystem

---

#### **7. `src/app/api/reset/route.ts`**
**Chat history reset**

```typescript
POST /api/reset
Response: { status: "chat reset" }
```
- Proxies to backend `/api/reset`
- Clears backend chat history and FAISS index

---

#### **8. `src/app/api/upload/route.ts`**
**Admin file upload (separate from documents)**

```typescript
POST /api/upload
Body: FormData (file)
Response: { message: "File uploaded successfully" }
```

**Logic:**
1. Validates file type (PDF only)
2. Saves to `data/user_docs/` directory
3. Inserts metadata to Supabase `uploaded_files` table
4. Returns success/error

---

#### **9. `src/app/api/delete/route.ts`**
**Admin file deletion**

```typescript
POST /api/delete
Body: { id: string, filename: string }
Response: { success: true }
```

**Logic:**
1. Deletes file from `data/user_docs/`
2. Deletes row from Supabase `uploaded_files` table

---

## 🚀 Key Features

### 1. **Semantic Document Retrieval**
- Uses OpenAI embeddings (1536-dim) for vector similarity
- Pinecone cloud database for scalable search
- Top-10 chunk retrieval with similarity scores

### 2. **Conversational Context Awareness**
- FAISS local index for chat history
- Combines semantic similarity (70%) + recency (30%)
- Filters by relevance threshold (>0.4)

### 3. **Citation-Backed Responses**
- GPT model trained to cite paper indices `[1][2]`
- Automatic source extraction via regex
- Clickable source pills with hover details

### 4. **Dynamic Document Management**
- Upload PDFs with metadata
- Auto-assigns smallest available paper_index
- Chunks, embeds, and indexes automatically
- Delete documents with cleanup (Pinecone + filesystem)

### 5. **Responsive UI**
- Tailwind CSS for modern design
- Auto-scrolling chat
- Loading states and error handling
- Mobile-friendly layout

---

## 📦 Installation & Setup

### Prerequisites
- Node.js 18+
- npm or yarn
- Pinecone account (API key)
- OpenAI account (API key)
- Supabase account (optional, for admin features)

### Backend Setup
```bash
cd pead_project
npm install
cp .env.example .env
# Add your API keys to .env:
# OPENAI_API_KEY=sk-...
# PINECONE_API_KEY=...

# Run initial pipeline to populate database
npm run pipeline

# Start server
npm run dev  # Runs on http://localhost:8000
```

### Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev  # Runs on http://localhost:3000
```

---

---

## 👥 Contributors

Anagha Prajapati

---

## 🙏 Acknowledgments

- OpenAI for embeddings and language models
- Pinecone for vector database infrastructure
- PEAD research community for academic papers
