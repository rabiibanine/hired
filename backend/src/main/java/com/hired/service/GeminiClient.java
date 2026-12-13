package com.hired.service;

import com.hired.util.JsonUtil;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Typed;
import jakarta.json.bind.JsonbException;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.logging.Logger;

/**
 * Sends one request to the Google Gemini API and returns the model's answer as a JSON object.
 * Uses the JDK's own HttpClient, so no extra library is needed. The API key and model come from the
 * container environment (GEMINI_API_KEY, GEMINI_MODEL, set in .env) and never leave the server.
 * Pasted text and images are never logged.
 */
@ApplicationScoped
// Typed: this bean is only injectable as GeminiClient. The AiClient that AiService gets comes from
// AiClientProducer, which picks the provider; without this, CDI would find two AiClient beans.
@Typed(GeminiClient.class)
public class GeminiClient implements AiClient {

    private static final Logger LOGGER = Logger.getLogger(GeminiClient.class.getName());

    private static final String DEFAULT_MODEL = "gemini-3.8-flash";
    private static final String BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models/";

    // HttpClient is thread-safe and meant to be reused.
    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    @Override
    public Map<String, Object> generateJson(String prompt, String imageBase64, String mimeType,
                                            Map<String, Object> schema) {
        String apiKey = System.getenv("GEMINI_API_KEY");
        if (apiKey == null || apiKey.isBlank()) {
            throw new AiUnavailableException("AI import is not configured on this server", false);
        }
        String model = System.getenv("GEMINI_MODEL");
        if (model == null || model.isBlank()) {
            model = DEFAULT_MODEL;
        }

        List<Object> parts = new ArrayList<>();
        parts.add(Map.of("text", prompt));
        if (imageBase64 != null) {
            parts.add(Map.of("inlineData", Map.of("mimeType", mimeType, "data", imageBase64)));
        }
        Map<String, Object> body = Map.of(
            "contents", List.of(Map.of("role", "user", "parts", parts)),
            "generationConfig", Map.of(
                "responseMimeType", "application/json",
                "responseSchema", schema,
                // Low temperature: we want the facts from the text, not creative answers.
                "temperature", 0.1));

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(BASE_URL + model + ":generateContent"))
            .timeout(Duration.ofSeconds(60))
            .header("Content-Type", "application/json")
            // In a header, not in the URL, so the key never ends up in access logs.
            .header("x-goog-api-key", apiKey)
            .POST(HttpRequest.BodyPublishers.ofString(JsonUtil.toJson(body), StandardCharsets.UTF_8))
            .build();

        HttpResponse<String> response;
        try {
            response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (IOException e) {
            LOGGER.warning("Gemini request failed: " + e.getMessage());
            throw new AiUnavailableException("Could not reach the AI service. Please try again.", true);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AiUnavailableException("The AI request was interrupted. Please try again.", true);
        }

        int status = response.statusCode();
        if (status == 429) {
            LOGGER.warning("Gemini answered HTTP 429 (usage limit) for model " + model);
            throw new AiUnavailableException("The AI service is busy (free usage limit). Try again in a minute.", true);
        }
        if (status != 200) {
            // Only the status code is logged: Google's error body can repeat parts of the request.
            LOGGER.warning("Gemini answered HTTP " + status + " for model " + model);
            throw new AiUnavailableException("The AI service could not handle this request. Please try again.", true);
        }

        try {
            String answer = extractText(JsonUtil.fromJson(response.body(), Map.class));
            if (answer == null) {
                throw new AiUnavailableException("The AI service gave no answer. Please try again.", true);
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> result = JsonUtil.fromJson(answer, Map.class);
            return result;
        } catch (JsonbException | ClassCastException e) {
            LOGGER.warning("Gemini answer was not the expected JSON: " + e.getMessage());
            throw new AiUnavailableException("The AI service gave an unreadable answer. Please try again.", true);
        }
    }

    /**
     * Joins the text parts of the first candidate, skipping the model's "thought" parts.
     * Returns null when there is no text (for example when Google blocked the answer).
     * Response shape: {"candidates": [{"content": {"parts": [{"text": "..."}]}}]}
     */
    static String extractText(Map<?, ?> response) {
        if (!(response.get("candidates") instanceof List<?> candidates) || candidates.isEmpty()) {
            return null;
        }
        if (!(candidates.get(0) instanceof Map<?, ?> candidate)
                || !(candidate.get("content") instanceof Map<?, ?> content)
                || !(content.get("parts") instanceof List<?> parts)) {
            return null;
        }
        StringBuilder text = new StringBuilder();
        for (Object part : parts) {
            if (part instanceof Map<?, ?> map && map.get("text") instanceof String value
                    && !Boolean.TRUE.equals(map.get("thought"))) {
                text.append(value);
            }
        }
        return text.isEmpty() ? null : text.toString();
    }
}
