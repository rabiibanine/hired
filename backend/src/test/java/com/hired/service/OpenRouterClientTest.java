package com.hired.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class OpenRouterClientTest {

    @Test
    void convertsGeminiSchemaToStrictJsonSchema() {
        Map<String, Object> gemini = Map.of(
            "type", "OBJECT",
            "properties", Map.of(
                "company", Map.of("type", "STRING", "nullable", true, "description", "Company"),
                "status", Map.of("type", "STRING", "nullable", true, "enum", List.of("APPLIED", "OFFER")),
                "jobs", Map.of("type", "ARRAY", "items", Map.of(
                    "type", "OBJECT",
                    "properties", Map.of("position", Map.of("type", "STRING")),
                    "required", List.of("position")))),
            "required", List.of("company", "status", "jobs"));

        Map<String, Object> schema = OpenRouterClient.toJsonSchema(gemini);

        assertEquals("object", schema.get("type"));
        assertEquals(false, schema.get("additionalProperties"));
        Map<?, ?> properties = (Map<?, ?>) schema.get("properties");
        Map<?, ?> company = (Map<?, ?>) properties.get("company");
        assertEquals(List.of("string", "null"), company.get("type"));
        assertEquals("Company", company.get("description"));
        Map<?, ?> status = (Map<?, ?>) properties.get("status");
        assertEquals(Arrays.asList("APPLIED", "OFFER", null), status.get("enum"));
        Map<?, ?> items = (Map<?, ?>) ((Map<?, ?>) properties.get("jobs")).get("items");
        assertEquals("object", items.get("type"));
        assertEquals(false, items.get("additionalProperties"));
    }

    @Test
    void extractsContentAndRemovesCodeFence() {
        Map<String, Object> plain = Map.of("choices", List.of(Map.of("message", Map.of("content", "{\"a\":1}"))));
        assertEquals("{\"a\":1}", OpenRouterClient.extractContent(plain));

        Map<String, Object> fenced = Map.of("choices",
            List.of(Map.of("message", Map.of("content", "```json\n{\"a\":1}\n```"))));
        assertEquals("{\"a\":1}", OpenRouterClient.extractContent(fenced));
    }

    @Test
    void missingContentIsNull() {
        assertNull(OpenRouterClient.extractContent(Map.of()));
        assertNull(OpenRouterClient.extractContent(Map.of("choices", List.of())));
        assertNull(OpenRouterClient.extractContent(Map.of("choices", List.of(Map.of("message", Map.of())))));
    }
}
