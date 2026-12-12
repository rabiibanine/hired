package com.hired.service;

/**
 * The AI service cannot answer right now. "configured" is false when no API key is set (the servlet answers 503)
 * and true when Google failed or refused the request (the servlet answers 502). The message is safe to show.
 */
public class AiUnavailableException extends RuntimeException {

    private final boolean configured;

    public AiUnavailableException(String message, boolean configured) {
        super(message);
        this.configured = configured;
    }

    public boolean isConfigured() {
        return configured;
    }
}
