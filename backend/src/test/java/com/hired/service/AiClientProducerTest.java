package com.hired.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.Map;
import org.junit.jupiter.api.Test;

class AiClientProducerTest {

    // A fake provider that answers with its own name, or fails like a provider at its usage limit.
    private static AiClient fake(String name, boolean fails) {
        return (prompt, image, mimeType, schema) -> {
            if (fails) {
                throw new AiUnavailableException("busy", true);
            }
            return Map.of("from", name);
        };
    }

    private final AiClient gemini = fake("gemini", false);
    private final AiClient openRouter = fake("openrouter", false);

    @Test
    void geminiIsTheDefault() {
        assertSame(gemini, AiClientProducer.create(null, null, gemini, openRouter));
        assertSame(openRouter, AiClientProducer.create(" OpenRouter ", "", gemini, openRouter));
    }

    @Test
    void fallbackToTheSameProviderIsIgnored() {
        assertSame(gemini, AiClientProducer.create("gemini", "gemini", gemini, openRouter));
    }

    @Test
    void unknownProviderIsRefused() {
        assertThrows(IllegalStateException.class, () -> AiClientProducer.create("chatgpt", null, gemini, openRouter));
    }

    @Test
    void fallbackAnswersWhenTheMainProviderFails() {
        AiClient client = AiClientProducer.create("gemini", "openrouter", fake("gemini", true), openRouter);
        assertEquals("openrouter", client.generateJson("p", null, null, Map.of()).get("from"));
    }

    @Test
    void mainProviderIsUsedWhenItWorks() {
        AiClient client = AiClientProducer.create("gemini", "openrouter", gemini, openRouter);
        assertEquals("gemini", client.generateJson("p", null, null, Map.of()).get("from"));
    }
}
