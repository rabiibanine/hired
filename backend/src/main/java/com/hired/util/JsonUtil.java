package com.hired.util;

import jakarta.json.bind.Jsonb;
import jakarta.json.bind.JsonbBuilder;
import jakarta.json.bind.JsonbConfig;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;

public final class JsonUtil {

    // Jsonb is thread-safe and expensive to create, so one instance is shared.
    // Null fields are written as null (not left out), so the frontend always gets every field in docs/API.md.
    private static final Jsonb JSONB = JsonbBuilder.create(new JsonbConfig().withNullValues(true));

    private JsonUtil() {
    }

    /** Throws jakarta.json.bind.JsonbException when the body is not valid JSON for the given type. */
    public static <T> T read(HttpServletRequest request, Class<T> type) throws IOException {
        request.setCharacterEncoding("UTF-8");
        return JSONB.fromJson(request.getReader(), type);
    }

    public static void write(HttpServletResponse response, int status, Object body) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write(JSONB.toJson(body));
    }

    /** Object to a JSON string, for calls to other services. */
    public static String toJson(Object value) {
        return JSONB.toJson(value);
    }

    /** JSON string to an object. Throws jakarta.json.bind.JsonbException when the text is not valid JSON. */
    public static <T> T fromJson(String json, Class<T> type) {
        return JSONB.fromJson(json, type);
    }

    public static void writeError(HttpServletResponse response, int status, String message) throws IOException {
        write(response, status, Map.of("error", message));
    }
}
