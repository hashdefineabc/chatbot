package com.ragchatbot.service;

import com.google.cloud.firestore.Firestore;
import com.ragchatbot.model.ChatMessage;
import com.ragchatbot.model.SourceDocument;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class FirestoreService {

    private final Firestore firestore;

    public void saveDocument(String documentId, String userId, String fileName,
                             String storageUrl, int chunkCount) {
        Map<String, Object> doc = new HashMap<>();
        doc.put("userId", userId);
        doc.put("fileName", fileName);
        doc.put("storageUrl", storageUrl);
        doc.put("chunkCount", chunkCount);
        doc.put("status", "ready");
        doc.put("uploadedAt", Instant.now().toString());

        firestore.collection("documents").document(documentId).set(doc)
                .addListener(() -> log.debug("Document {} saved to Firestore", documentId),
                        Runnable::run);
    }

    public void updateDocumentStatus(String documentId, String status) {
        firestore.collection("documents").document(documentId)
                .update("status", status)
                .addListener(() -> log.debug("Document {} status updated to {}", documentId, status),
                        Runnable::run);
    }

    public void saveMessages(String userId, String sessionId, List<ChatMessage> messages) {
        var messagesRef = firestore
                .collection("users").document(userId)
                .collection("sessions").document(sessionId)
                .collection("messages");

        messages.forEach(msg -> {
            Map<String, Object> data = new HashMap<>();
            data.put("role", msg.getRole());
            data.put("content", msg.getContent());
            data.put("timestamp", msg.getTimestamp().toString());
            if (msg.getSources() != null) {
                data.put("sources", msg.getSources().stream()
                        .map(this::sourceToMap)
                        .collect(Collectors.toList()));
            }
            messagesRef.document(msg.getId()).set(data)
                    .addListener(() -> {}, Runnable::run);
        });
    }

    public void ensureSessionExists(String userId, String sessionId, String firstMessage) {
        var sessionRef = firestore
                .collection("users").document(userId)
                .collection("sessions").document(sessionId);

        sessionRef.get().addListener(() -> {}, Runnable::run);

        Map<String, Object> sessionData = new HashMap<>();
        sessionData.put("title", firstMessage.length() > 50
                ? firstMessage.substring(0, 50) + "..."
                : firstMessage);
        sessionData.put("createdAt", Instant.now().toString());
        sessionData.put("updatedAt", Instant.now().toString());

        sessionRef.set(sessionData, com.google.cloud.firestore.SetOptions.merge())
                .addListener(() -> {}, Runnable::run);
    }

    private Map<String, Object> sourceToMap(SourceDocument source) {
        Map<String, Object> map = new HashMap<>();
        map.put("content", source.getContent());
        map.put("documentName", source.getDocumentName());
        if (source.getPage() != null) map.put("page", source.getPage());
        if (source.getScore() != null) map.put("score", source.getScore());
        return map;
    }
}
