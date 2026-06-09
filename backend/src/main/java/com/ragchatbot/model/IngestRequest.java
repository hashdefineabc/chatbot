package com.ragchatbot.model;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class IngestRequest {

    @NotBlank
    private String storageUrl;

    @NotBlank
    private String documentName;

    @NotBlank
    private String userId;
}
