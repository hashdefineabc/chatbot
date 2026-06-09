package com.ragchatbot.model;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class SourceDocument {
    private String content;
    private String documentName;
    private Integer page;
    private Double score;
}
