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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.logging.Logger;

/**
 * Sends one request in the OpenAI "chat completions" format, which OpenRouter uses (and OpenAI, Groq, Ollama and
 * others: OPENROUTER_BASE_URL can point to any of them). Key, model and URL come from the container environment
 * (OPENROUTER_API_KEY, OPENROUTER_MODEL, OPENROUTER_BASE_URL in .env). Pasted text and images are never logged.
 */
@ApplicationScoped
@Typed(OpenRouterClient.class)
public class OpenRouterClient implements AiClient {

    private static final Logger LOGGER = Logger.getLogger(OpenRouterClient.class.getName());

    private static final String DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";

    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    @Override
    public Map<String, Object> generateJson(String prompt, String imageBase64, String mimeType,
                                            Map<String, Object> schema) {
        String apiKey = System.getenv("OPENROUTER_API_KEY");
        String model = System.getenv("OPENROUTER_MODEL");
        if (apiKey == null || apiKey.isBlank() || model == null || model.isBlank()) {
            throw new AiUnavailableException("AI import is not configured on this server", false);
        }
        String baseUrl = System.getenv("OPENROUTER_BASE_URL");
        if (baseUrl == null || baseUrl.isBlank()) {
            baseUrl = DEFAULT_BASE_URL;
        }

        List<Object> content = new ArrayList<>();
        content.add(Map.of("type", "text", "text", prompt));
        if (imageBase64 != null) {
            // Images travel as a data URL inside the message.
            content.add(Map.of("type", "image_url",
                "image_url", Map.of("url", "data:" + mimeType + ";base64," + imageBase64)));
        }
        Map<String, Object> body = Map.of(
            "model", model,
            "messages", List.of(Map.of("role", "user", "content", content)),
            // Structured output: the model must answer with JSON matching the schema.
            "response_format", Map.of("type", "json_schema",
                "json_schema", Map.of("name", "answer", "strict", true, "schema", toJsonSchema(schema))),
            "temperature", 0.1);

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(baseUrl + "/chat/completions"))
            .timeout(Duration.ofSeconds(60))
            .header("Content-Type", "application/json")
            .header("Authorization", "Bearer " + apiKey)
            .POST(HttpRequest.BodyPublishers.ofString(JsonUtil.toJson(body), StandardCharsets.UTF_8))
            .build();

        HttpResponse<String> response;
        try {
            response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (IOException e) {
            LOGGER.warning("OpenRouter request failed: " + e.getMessage());
            throw new AiUnavailableException("Could not reach the AI service. Please try again.", true);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AiUnavailableException("The AI request was interrupted. Please try again.", true);
        }

        int status = response.statusCode();
        if (status == 429) {
            LOGGER.warning("OpenRouter answered HTTP 429 (usage limit) for model " + model);
            throw new AiUnavailableException("The AI service is busy (free usage limit). Try again in a minute.", true);
        }
        if (status != 200) {
            // Only the status code is logged: the error body can repeat parts of the request.
            // A 400 or 404 usually means the model does not support structured output or images.
            LOGGER.warning("OpenRouter answered HTTP " + status + " for model " + model
                + " (check that the model supports structured outputs, and images for screenshots)");
            throw new AiUnavailableException("The AI service could not handle this request. Please try again.", true);
        }

        try {
            String answer = extractContent(JsonUtil.fromJson(response.body(), Map.class));
            if (answer == null) {
                throw new AiUnavailableException("The AI service gave no answer. Please try again.", true);
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> result = JsonUtil.fromJson(answer, Map.class);
            return result;
        } catch (JsonbException | ClassCastException e) {
            LOGGER.warning("OpenRouter answer was not the expected JSON: " + e.getMessage());
            throw new AiUnavailableException("The AI service gave an unreadable answer. Please try again.", true);
        }
    }

    /**
     * The text of the first choice, without a Markdown code fence that some models add around JSON.
     * Response shape: {"choices": [{"message": {"content": "..."}}]}
     */
    static String extractContent(Map<?, ?> response) {
        if (!(response.get("choices") instanceof List<?> choices) || choices.isEmpty()
                || !(choices.get(0) instanceof Map<?, ?> choice)
                || !(choice.get("message") instanceof Map<?, ?> message)
                || !(message.get("content") instanceof String content) || content.isBlank()) {
            return null;
        }
        String text = content.trim();
        if (text.startsWith("```")) {
            text = text.substring(text.indexOf('\n') + 1);
            if (text.endsWith("```")) {
                text = text.substring(0, text.length() - 3);
            }
        }
        return text.trim();
    }

    /**
     * Converts AiService's Gemini-style schema to standard JSON Schema in OpenAI's strict form:
     * lowercase types, "nullable" becomes a ["string", "null"] type (and null joins an enum),
     * and every object forbids extra properties.
     */
    @SuppressWarnings("unchecked")
    static Map<String, Object> toJsonSchema(Map<String, Object> schema) {
        Map<String, Object> result = new LinkedHashMap<>();
        boolean nullable = Boolean.TRUE.equals(schema.get("nullable"));
        String type = ((String) schema.get("type")).toLowerCase(Locale.ROOT);
        result.put("type", nullable ? List.of(type, "null") : type);
        if (schema.get("description") != null) {
            result.put("description", schema.get("description"));
        }
        if (schema.get("enum") instanceof List<?> values) {
            List<Object> allowed = new ArrayList<>(values);
            if (nullable) {
                allowed.add(null);
            }
            result.put("enum", allowed);
        }
        if (schema.get("properties") instanceof Map<?, ?> properties) {
            Map<String, Object> converted = new LinkedHashMap<>();
            properties.forEach((name, property) ->
                converted.put((String) name, toJsonSchema((Map<String, Object>) property)));
            result.put("properties", converted);
            result.put("required", schema.get("required"));
            result.put("additionalProperties", false);
        }
        if (schema.get("items") instanceof Map<?, ?> items) {
            result.put("items", toJsonSchema((Map<String, Object>) items));
        }
        return result;
    }
}
