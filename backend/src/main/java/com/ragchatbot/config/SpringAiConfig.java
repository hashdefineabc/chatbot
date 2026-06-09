package com.ragchatbot.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SpringAiConfig {

    @Bean
    public ChatClient chatClient(@Qualifier("anthropicChatModel") ChatModel chatModel) {
        return ChatClient.builder(chatModel)
                .defaultSystem("""
                        You are a helpful assistant that answers questions based strictly on the provided document context.

                        Rules:
                        - Answer ONLY using the information in the context provided.
                        - If the answer is not in the context, respond with: "I don't have enough information in the uploaded documents to answer that."
                        - Cite specific sections when possible.
                        - Be concise and accurate.
                        - Never make up or infer information not present in the context.
                        """)
                .build();
    }
}
