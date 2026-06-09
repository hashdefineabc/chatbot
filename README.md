# RAG Chatbot — Document Q&A with Claude AI

A full-stack AI chatbot that lets you upload PDF documents and ask questions about them. Answers are grounded exclusively in your documents using a **Retrieval-Augmented Generation (RAG)** pipeline — no hallucinations from general training data.

## Live Demo

> Frontend: *[Vercel URL — add after deployment]*
> Backend API: *[Railway URL — add after deployment]*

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

---

## Local Setup

### Prerequisites

- Java 17+ (`brew install openjdk@17`)
- Node.js 18+ (`nvm use 18`)
- Maven (`brew install maven`)
- Accounts: [Firebase](https://console.firebase.google.com), [Pinecone](https://app.pinecone.io), [Anthropic](https://console.anthropic.com), [OpenAI](https://platform.openai.com)

### 1. Firebase

1. Create a project → enable **Authentication** (Google), **Firestore**, **Storage**
2. Project Settings → Service accounts → **Generate new private key** → save as `serviceAccountKey.json`
3. Firestore → Rules → paste:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /documents/{docId} {
      allow read, write: if request.auth != null
                        && request.auth.uid == resource.data.userId;
    }
  }
}
```

### 2. Pinecone

Create an index named `rag-chatbot-index` with **dimension: 1536**, **metric: cosine**.

### 3. Backend

```bash
cd backend
# Fill in your keys:
cp src/main/resources/application-local.yml application-local.yml.bak
# Edit src/main/resources/application-local.yml with your API keys and Firebase path

export JAVA_HOME=/opt/homebrew/opt/openjdk@17
mvn spring-boot:run
# Server starts at http://localhost:8080
```

### 4. Frontend

```bash
cd frontend
cp .env.example .env.local
# Edit .env.local with your Firebase web app config

npm install
npm run dev
# App opens at http://localhost:5173
```

---

## Deployment

**Backend → Railway**

1. New Project → Deploy from GitHub → set Root Directory to `backend`
2. Add environment variables:
   - `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `PINECONE_API_KEY`
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_CREDENTIALS_JSON` — paste the full contents of `serviceAccountKey.json`
   - `SPRING_PROFILES_ACTIVE=local`

**Frontend → Vercel**

1. New Project → import repo → set Root Directory to `frontend`
2. Add environment variables (same as `.env.local`) + set `VITE_BACKEND_URL` to your Railway URL
3. Add your Vercel domain to Firebase Console → Authentication → Authorized domains

---

## Environment Variables Reference

### Backend (`application-local.yml`)
```yaml
spring.ai.anthropic.api-key: sk-ant-...
spring.ai.openai.api-key: sk-...
spring.ai.vectorstore.pinecone.api-key: pcsk_...
firebase.credentials-path: /path/to/serviceAccountKey.json
firebase.project-id: your-project-id
```

### Frontend (`.env.local`)
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_BACKEND_URL=http://localhost:8080
```

---

## Resume Bullets

> Built end-to-end RAG pipeline using Spring AI 1.0, OpenAI embeddings (`text-embedding-3-small`), and Pinecone vector database, enabling semantic document retrieval at query time

> Implemented streaming LLM responses via Spring AI `ChatClient` with Claude claude-sonnet-4-6, delivering tokens progressively to React frontend over Server-Sent Events (SSE)

> Designed multi-tenant vector search with per-user Pinecone metadata filtering, secured by Firebase JWT authentication in a stateless Spring Security 6 filter chain

> Engineered document ingestion pipeline: PDF parsing → 512-token sliding-window chunking → batch OpenAI embeddings → Pinecone upsert

---

*Built with [Spring AI](https://spring.io/projects/spring-ai), [Claude](https://www.anthropic.com), [Pinecone](https://pinecone.io), [Firebase](https://firebase.google.com), and [React](https://react.dev)*
