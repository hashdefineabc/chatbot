package com.ragchatbot.service;

import com.ragchatbot.model.IngestResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.ai.reader.pdf.PagePdfDocumentReader;
import org.springframework.ai.reader.pdf.config.PdfDocumentReaderConfig;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;

import java.net.MalformedURLException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class DocumentIngestionService {

    private final VectorStore vectorStore;
    private final FirestoreService firestoreService;

    // Sliding-window chunker: 512-token chunks with 64-token overlap
    private final TokenTextSplitter textSplitter = new TokenTextSplitter(512, 128, 64, 10000, true);

    public IngestResponse ingest(String storageUrl, String documentName, String userId) {
        String documentId = UUID.randomUUID().toString();
        log.info("Starting ingestion for document: {}, user: {}", documentName, userId);

        try {
            // 1. Parse PDF pages into Document objects
            UrlResource pdfResource = new UrlResource(storageUrl);
            PagePdfDocumentReader pdfReader = new PagePdfDocumentReader(
                    pdfResource,
                    PdfDocumentReaderConfig.builder()
                            .withPagesPerDocument(1)
                            .build()
            );
            List<Document> pages = pdfReader.get();
            log.debug("PDF parsed: {} pages from {}", pages.size(), documentName);

            // 2. Chunk pages into smaller segments with overlap
            List<Document> chunks = textSplitter.split(pages);
            log.debug("Split into {} chunks", chunks.size());

            // 3. Inject multi-tenant metadata into each chunk for Pinecone filtering
            chunks.forEach(chunk -> {
                Map<String, Object> meta = new HashMap<>(chunk.getMetadata());
                meta.put("documentId", documentId);
                meta.put("userId", userId);
                meta.put("documentName", documentName);
                chunk.getMetadata().putAll(meta);
            });

            // 4. Embed chunks and upsert to Pinecone (embedding happens inside VectorStore.add)
            vectorStore.add(chunks);
            log.info("Upserted {} vectors to Pinecone for document {}", chunks.size(), documentId);

            // 5. Persist document metadata to Firestore
            firestoreService.saveDocument(documentId, userId, documentName, storageUrl, chunks.size());

            return new IngestResponse(documentId, chunks.size(), "ready");

        } catch (MalformedURLException e) {
            log.error("Invalid storage URL: {}", storageUrl, e);
            throw new RuntimeException("Invalid document URL: " + storageUrl);
        } catch (Exception e) {
            log.error("Ingestion failed for document {}: {}", documentName, e.getMessage(), e);
            firestoreService.updateDocumentStatus(documentId, "error");
            throw new RuntimeException("Document ingestion failed: " + e.getMessage());
        }
    }
}
