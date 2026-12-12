package com.hired.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.regex.Pattern;

/**
 * Secrets that stand in for a login where no session can exist, like the calendar feed URL: a calendar app fetches
 * it on its own, without cookies. Whoever has the secret can read that one thing, so it must be impossible to guess.
 */
public final class TokenUtil {

    // 32 random bytes = 256 bits: guessing one is not realistically possible.
    private static final int TOKEN_BYTES = 32;
    private static final SecureRandom RANDOM = new SecureRandom();
    // URL-safe Base64 without padding: 32 bytes always give 43 characters from A-Z a-z 0-9 - _.
    private static final Pattern TOKEN_PATTERN = Pattern.compile("^[A-Za-z0-9_-]{43}$");

    private TokenUtil() {
    }

    /** A new random secret, safe to put in a URL. */
    public static String newToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** True when the text has the shape of a token, so anything else is rejected before touching the database. */
    public static boolean looksLikeToken(String text) {
        return text != null && TOKEN_PATTERN.matcher(text).matches();
    }

    /**
     * SHA-256 of the token, as 64 hex characters: what the database stores instead of the token. A plain hash is
     * enough here (unlike passwords, which need PBKDF2): the token is fully random, so there is nothing to guess.
     */
    public static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.US_ASCII));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            // Every JDK must provide SHA-256.
            throw new IllegalStateException(e);
        }
    }
}
