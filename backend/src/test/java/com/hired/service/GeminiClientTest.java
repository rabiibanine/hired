package com.hired.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class GeminiClientTest {

    @Test
    void extractsTextAndSkipsThoughts() {
        Map<String, Object> response = Map.of("candidates", List.of(Map.of("content", Map.of("parts", List.of(
            Map.of("text", "thinking...", "thought", true),
            Map.of("text", "{\"company\":"),
            Map.of("text", "\"Acme\"}"))))));

        assertEquals("{\"company\":\"Acme\"}", GeminiClient.extractText(response));
    }

    @Test
    void returnsNullWithoutCandidates() {
        assertNull(GeminiClient.extractText(Map.of()));
        assertNull(GeminiClient.extractText(Map.of("candidates", List.of())));
        assertNull(GeminiClient.extractText(Map.of("candidates", List.of(Map.of("finishReason", "SAFETY")))));
    }
}
