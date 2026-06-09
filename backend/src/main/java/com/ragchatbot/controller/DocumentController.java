package com.ragchatbot.controller;

import com.google.firebase.auth.FirebaseToken;
import com.ragchatbot.model.IngestRequest;
import com.ragchatbot.model.IngestResponse;
import com.ragchatbot.service.DocumentIngestionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentIngestionService ingestionService;

    /**
     * Receives a Firebase Storage URL, downloads the PDF, chunks and embeds it,
     * then upserts vectors to Pinecone. Returns the documentId and chunk count.
     */
    @PostMapping("/ingest")
    public ResponseEntity<IngestResponse> ingestDocument(
            @Valid @RequestBody IngestRequest request,
            @AuthenticationPrincipal FirebaseToken firebaseToken) {

        String userId = firebaseToken.getUid();
        log.info("Ingestion request: {} from user {}", request.getDocumentName(), userId);

        IngestResponse response = ingestionService.ingest(
                request.getStorageUrl(),
                request.getDocumentName(),
                userId
        );
        return ResponseEntity.ok(response);
    }
}
