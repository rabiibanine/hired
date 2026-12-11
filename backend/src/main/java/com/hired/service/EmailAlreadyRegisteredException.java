package com.hired.service;

/** Registration with an email that is already used. Servlets turn it into a 409. */
public class EmailAlreadyRegisteredException extends RuntimeException {

    public EmailAlreadyRegisteredException() {
        super("An account with this email already exists");
    }
}
