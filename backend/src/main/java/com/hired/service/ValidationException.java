package com.hired.service;

/** Invalid input. Servlets turn it into a 400 with the message. */
public class ValidationException extends RuntimeException {

    public ValidationException(String message) {
        super(message);
    }
}
