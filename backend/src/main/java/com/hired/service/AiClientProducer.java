package com.hired.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Produces;
import jakarta.inject.Inject;
import java.util.Locale;
import java.util.logging.Logger;

/**
 * Decides which AiClient AiService gets (CDI producer method), from the container environment:
 * AI_PROVIDER = gemini (default) or openrouter, and optionally AI_FALLBACK = the other one.
 * Changing them in .env takes effect after restarting WildFly.
 */
@ApplicationScoped
public class AiClientProducer {

    private static final Logger LOGGER = Logger.getLogger(AiClientProducer.class.getName());

    @Inject
    private GeminiClient geminiClient;

    @Inject
    private OpenRouterClient openRouterClient;

    @Produces
    @ApplicationScoped
    public AiClient aiClient() {
        String provider = System.getenv("AI_PROVIDER");
        String fallback = System.getenv("AI_FALLBACK");
        LOGGER.info("AI provider: " + normalize(provider, "gemini")
            + (fallback == null || fallback.isBlank() ? "" : ", fallback: " + normalize(fallback, "")));
        return create(provider, fallback, geminiClient, openRouterClient);
    }

    // Static and free of CDI, so the choice can be unit tested with fake clients.
    static AiClient create(String provider, String fallback, AiClient gemini, AiClient openRouter) {
        AiClient primary = pick(normalize(provider, "gemini"), gemini, openRouter);
        String fallbackName = normalize(fallback, "");
        if (fallbackName.isEmpty() || fallbackName.equals(normalize(provider, "gemini"))) {
            return primary;
        }
        return new FallbackAiClient(primary, pick(fallbackName, gemini, openRouter));
    }

    private static AiClient pick(String name, AiClient gemini, AiClient openRouter) {
        return switch (name) {
            case "gemini" -> gemini;
            case "openrouter" -> openRouter;
            default -> throw new IllegalStateException(
                "Unknown AI provider \"" + name + "\" in .env: use gemini or openrouter");
        };
    }

    private static String normalize(String value, String defaultValue) {
        return value == null || value.isBlank() ? defaultValue : value.trim().toLowerCase(Locale.ROOT);
    }
}
