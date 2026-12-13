package com.hired.service;

/**
 * A mailbox cannot be read: email sync is not set up on the server, the mail server cannot be reached, or it did
 * not accept the login (loginRejected). The message is meant for the user.
 */
public class MailUnavailableException extends RuntimeException {

    private final boolean loginRejected;

    public MailUnavailableException(String message, boolean loginRejected, Throwable cause) {
        super(message, cause);
        this.loginRejected = loginRejected;
    }

    public boolean isLoginRejected() {
        return loginRejected;
    }
}
