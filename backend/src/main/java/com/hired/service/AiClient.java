package com.hired.service;

import java.util.Map;

/**
 * One request to an AI model that must answer with a JSON object matching a schema. AiService only talks to
 * this interface, so the provider (Gemini, OpenRouter) is a configuration choice; see AiClientProducer.
 */
public interface AiClient {

    /**
     * The schema uses Gemini's OpenAPI-style format (uppercase types, "nullable"); other clients convert it.
     * The image is optional: pass null for both imageBase64 and mimeType to send only text.
     * Throws AiUnavailableException when the provider cannot answer; its message is safe to show to the user.
     */
    Map<String, Object> generateJson(String prompt, String imageBase64, String mimeType, Map<String, Object> schema);
}
