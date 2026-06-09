package com.ragchatbot.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ragchatbot.model.ChatMessage;
import com.ragchatbot.model.SourceDocument;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.InMemoryChatMemoryRepository;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class RagService {

    private final ChatClient chatClient;
    private final VectorStore vectorStore;
    private final FirestoreService firestoreService;
    private final ObjectMapper objectMapper;

    // Per-session chat memory backed by InMemoryChatMemoryRepository
    private final ConcurrentHashMap<String, ChatMemory> sessionMemory = new ConcurrentHashMap<>();

    public SseEmitter streamResponse(String message, String sessionId, String userId) {
        SseEmitter emitter = new SseEmitter(120_000L);

        new Thread(() -> {
            StringBuilder fullResponse = new StringBuilder();
            List<SourceDocument> retrievedSources = new ArrayList<>();

            try {
                // 1. Retrieve top-K semantically relevant chunks from Pinecone
                //    with per-user metadata filter for multi-tenant isolation
                List<Document> context = vectorStore.similaritySearch(
                        SearchRequest.builder()
                                .query(message)
                                .topK(5)
                                .filterExpression("userId == '" + userId + "'")
                                .similarityThresholdAll()   // accept all scores while testing
                                .build()
                );
                log.debug("Retrieved {} chunks from Pinecone for query: {}", context.size(), message);

                // 2. Build source citations from retrieved chunks
                context.forEach(doc -> retrievedSources.add(SourceDocument.builder()
                        .content(doc.getText())
                        .documentName((String) doc.getMetadata().getOrDefault("documentName", "Unknown"))
                        .page(parsePageNumber(doc.getMetadata().get("page")))
                        .score(parseScore(doc.getMetadata().get("distance")))
                        .build()));

                // 3. Format retrieved chunks into a context block for the prompt
                String contextText = buildContextText(context);

                // 4. Get or create per-session ChatMemory (MessageWindowChatMemory keeps last 10 turns)
                ChatMemory memory = sessionMemory.computeIfAbsent(sessionId, k ->
                        MessageWindowChatMemory.builder()
                                .chatMemoryRepository(new InMemoryChatMemoryRepository())
                                .maxMessages(20)
                                .build()
                );

                // 5. Stream response via ChatClient with memory advisor for multi-turn context
                chatClient.prompt()
                        .user(u -> u.text("""
                                Context from uploaded documents:
                                -----
                                {context}
                                -----
                                User question: {question}
                                """)
                                .param("context", contextText)
                                .param("question", message))
                        .advisors(MessageChatMemoryAdvisor.builder(memory)
                                .conversationId(sessionId)
                                .build())
                        .stream()
                        .chatResponse()
                        .doOnNext(response -> {
                            if (response.getResult() == null) return;
                            String token = response.getResult().getOutput().getText();
                            if (token != null && !token.isEmpty()) {
                                fullResponse.append(token);
                                try {
                                    emitter.send(SseEmitter.event().data(token));
                                } catch (IOException e) {
                                    log.warn("SSE send failed for session {}: {}", sessionId, e.getMessage());
                                }
                            }
                        })
                        .doOnComplete(() -> {
                            try {
                                String sourcesJson = objectMapper.writeValueAsString(retrievedSources);
                                emitter.send(SseEmitter.event().name("sources").data(sourcesJson));
                                emitter.send(SseEmitter.event().name("done").data("[DONE]"));
                                emitter.complete();
                                persistMessages(sessionId, userId, message, fullResponse.toString(), retrievedSources);
                            } catch (IOException e) {
                                log.error("Failed to send completion event", e);
                                emitter.completeWithError(e);
                            }
                        })
                        .doOnError(e -> {
                            log.error("Streaming error for session {}: {}", sessionId, e.getMessage(), e);
                            emitter.completeWithError(e);
                        })
                        .subscribe();

            } catch (Exception e) {
                log.error("RAG pipeline failed: {}", e.getMessage(), e);
                emitter.completeWithError(e);
            }
        }).start();

        return emitter;
    }

    private String buildContextText(List<Document> docs) {
        if (docs.isEmpty()) {
            return "No relevant documents found.";
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < docs.size(); i++) {
            Document doc = docs.get(i);
            sb.append("[Source ").append(i + 1).append("] ");
            sb.append("(").append(doc.getMetadata().getOrDefault("documentName", "Unknown")).append(", ");
            sb.append("page ").append(doc.getMetadata().getOrDefault("page", "?")).append(")\n");
            sb.append(doc.getText()).append("\n\n");
        }
        return sb.toString();
    }

    private void persistMessages(String sessionId, String userId, String userMsg,
                                 String assistantMsg, List<SourceDocument> sources) {
        try {
            ChatMessage userMessage = ChatMessage.builder()
                    .id(UUID.randomUUID().toString())
                    .role("user")
                    .content(userMsg)
                    .timestamp(Instant.now())
                    .build();
            ChatMessage assistantMessage = ChatMessage.builder()
                    .id(UUID.randomUUID().toString())
                    .role("assistant")
                    .content(assistantMsg)
                    .timestamp(Instant.now())
                    .sources(sources)
                    .build();
            firestoreService.ensureSessionExists(userId, sessionId, userMsg);
            firestoreService.saveMessages(userId, sessionId, List.of(userMessage, assistantMessage));
        } catch (Exception e) {
            log.error("Failed to persist messages to Firestore", e);
        }
    }

    private Integer parsePageNumber(Object page) {
        if (page == null) return null;
        try { return Integer.parseInt(page.toString()); } catch (NumberFormatException e) { return null; }
    }

    private Double parseScore(Object score) {
        if (score == null) return null;
        try { return Double.parseDouble(score.toString()); } catch (NumberFormatException e) { return null; }
    }
}
