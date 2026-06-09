package com.ragchatbot.model;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class IngestResponse {
    private String documentId;
    private int chunkCount;
    private String status;
}
