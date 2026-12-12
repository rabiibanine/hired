package com.hired.service;

import java.util.Map;
import java.util.logging.Logger;

/**
 * Tries the main provider first and, when it cannot answer (usage limit, outage, no key), sends the same
 * request to the fallback provider. Not a CDI bean itself: AiClientProducer builds it when AI_FALLBACK is set.
 */
public class FallbackAiClient implements AiClient {

    private static final Logger LOGGER = Logger.getLogger(FallbackAiClient.class.getName());

    private final AiClient primary;
    private final AiClient fallback;

    public FallbackAiClient(AiClient primary, AiClient fallback) {
        this.primary = primary;
        this.fallback = fallback;
    }

    @Override
    public Map<String, Object> generateJson(String prompt, String imageBase64, String mimeType,
                                            Map<String, Object> schema) {
        try {
            return primary.generateJson(prompt, imageBase64, mimeType, schema);
        } catch (AiUnavailableException e) {
            // Only provider failures switch providers; invalid input was already rejected by AiService.
            LOGGER.info("Main AI provider unavailable (" + e.getMessage() + "), using the fallback");
            return fallback.generateJson(prompt, imageBase64, mimeType, schema);
        }
    }
}
