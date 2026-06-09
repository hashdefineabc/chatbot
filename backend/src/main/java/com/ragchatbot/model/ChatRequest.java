package com.ragchatbot.model;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.List;

@Data
public class ChatRequest {

    @NotBlank
    private String message;

    @NotBlank
    private String sessionId;

    private String userId;

    private List<String> documentIds;
}
