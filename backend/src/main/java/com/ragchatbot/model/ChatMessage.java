package com.ragchatbot.model;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;

@Data
@Builder
public class ChatMessage {
    private String id;
    private String role;         // "user" or "assistant"
    private String content;
    private Instant timestamp;
    private List<SourceDocument> sources;
}
