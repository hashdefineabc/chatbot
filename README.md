# RAG Chatbot — Document Q&A with Claude AI

A full-stack AI chatbot that lets you upload PDF documents and ask questions about them. Answers are grounded exclusively in your documents using a **Retrieval-Augmented Generation (RAG)** pipeline — no hallucinations from general training data.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        React Frontend                        │
│  Upload PDF → Firebase Storage → POST /api/documents/ingest  │
│  Ask question → POST /api/chat/stream → SSE token stream     │
└───────────────────────┬─────────────────────────────────────┘
                        │ REST + SSE
┌───────────────────────▼─────────────────────────────────────┐
│                   Spring Boot Backend                        │
│                                                              │
│  Ingestion pipeline:                                         │
│  PdfDocumentReader → TokenTextSplitter (512 tok, 64 overlap) │
│  → OpenAI text-embedding-3-small → PineconeVectorStore       │
│                                                              │
│  Query pipeline:                                             │
│  Embed query → Pinecone similarity search (userId filter)    │
│  → Claude claude-sonnet-4-6 → Flux<ChatResponse> → SSE       │
└──────────┬───────────────────────┬──────────────────────────┘
           │                       │
  ┌────────▼────────┐    ┌─────────▼────────┐
  │    Pinecone     │    │     Firebase      │
  │  Vector Store   │    │  Auth + Firestore │
  │  (embeddings)   │    │  + Storage        │
  └─────────────────┘    └──────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| State management | Zustand |
| Backend | Java 17 + Spring Boot 3.3 + Spring AI 1.0 |
| LLM | Claude claude-sonnet-4-6 (Anthropic API) |
| Embeddings | OpenAI `text-embedding-3-small` (1536 dims) |
| Vector database | Pinecone (cosine similarity) |
| Auth | Firebase Auth (Google OAuth) + Spring Security 6 JWT filter |
| Storage | Firebase Storage (PDFs) + Firestore (chat history) |
| Deployment | Railway (backend) + Vercel (frontend) |

---

## Key Features

- **Semantic document search** — questions are answered from the most relevant passages in your PDFs, not from the model's training data
- **Streaming responses** — Claude's reply streams token-by-token via Server-Sent Events; no waiting for the full response
- **Multi-document support** — upload multiple PDFs; all are searchable simultaneously
- **Persistent chat history** — conversations are saved to Firestore and reload on page refresh
- **Multi-tenant isolation** — Pinecone metadata filtering ensures each user only retrieves their own documents' vectors
- **Google sign-in** — Firebase Auth with JWT validation on every backend request

---

## AI/ML Concepts Demonstrated

| Concept | Implementation |
|---|---|
| **RAG** | Retrieve relevant chunks via Pinecone, inject as context into Claude's prompt |
| **Vector embeddings** | `text-embedding-3-small` generates 1536-dim vectors capturing semantic meaning |
| **Semantic search** | Cosine similarity between query embedding and stored document embeddings |
| **Text chunking** | `TokenTextSplitter`: 512-token chunks with 64-token overlap to preserve context across chunk boundaries |
| **Streaming LLM** | `ChatClient.stream()` returns `Flux<ChatResponse>`; tokens pushed via SSE |
| **Prompt engineering** | System prompt constrains Claude to only answer from provided context |
| **Multi-turn memory** | `MessageChatMemoryAdvisor` + `MessageWindowChatMemory` maintain conversation context |

---

## Project Structure

```
├── backend/                          Java 17 + Spring Boot
│   └── src/main/java/com/ragchatbot/
│       ├── config/
│       │   ├── SpringAiConfig.java   ChatClient bean with system prompt
│       │   ├── FirebaseConfig.java   Firebase Admin SDK setup
│       │   └── SecurityConfig.java  JWT filter + Spring Security 6
│       ├── controller/
│       │   ├── ChatController.java   POST /api/chat/stream  (SSE)
│       │   └── DocumentController.java POST /api/documents/ingest
│       └── service/
│           ├── RagService.java       RAG pipeline + streaming
│           ├── DocumentIngestionService.java  PDF → chunks → Pinecone
│           └── FirestoreService.java Chat history persistence
│
└── frontend/                         React + TypeScript + Vite
    └── src/
        ├── components/
        │   ├── ChatWindow.tsx        Message list with live streaming cursor
        │   ├── MessageBubble.tsx     Markdown rendering + source citations
        │   ├── DocumentUpload.tsx    Drag-and-drop PDF uploader
        │   └── SessionSidebar.tsx   Firestore-backed chat history
        ├── hooks/
        │   ├── useChat.ts           SSE streaming with ReadableStream API
        │   ├── useDocuments.ts      Upload + Firestore document sync
        │   └── useAuth.ts           Firebase Google sign-in
        └── store/
            └── chatStore.ts         Zustand global state
```
