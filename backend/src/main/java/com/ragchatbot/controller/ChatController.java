package com.ragchatbot.controller;

import com.google.firebase.auth.FirebaseToken;
import com.ragchatbot.model.ChatRequest;
import com.ragchatbot.service.RagService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Slf4j
@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final RagService ragService;

    /**
     * Streams the RAG-augmented Claude response as Server-Sent Events.
     * The frontend consumes this via fetch() + ReadableStream.
     */
    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamChat(
            @Valid @RequestBody ChatRequest request,
            @AuthenticationPrincipal FirebaseToken firebaseToken) {

        // Use authenticated uid from Firebase JWT — never trust client-provided userId
        String userId = firebaseToken.getUid();
        log.info("Chat stream request from user {} for session {}", userId, request.getSessionId());

        return ragService.streamResponse(request.getMessage(), request.getSessionId(), userId);
    }
}
