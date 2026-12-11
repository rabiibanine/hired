package com.hired.util;

import jakarta.json.bind.Jsonb;
import jakarta.json.bind.JsonbBuilder;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;

public final class JsonUtil {

    // Jsonb is thread-safe and expensive to create, so one instance is shared.
    private static final Jsonb JSONB = JsonbBuilder.create();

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

    public static void writeError(HttpServletResponse response, int status, String message) throws IOException {
        write(response, status, Map.of("error", message));
    }
}
