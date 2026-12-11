package com.hired.util;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class PasswordUtilTest {

    // The demo user's hash from database/sample_data.sql, made outside Java. If this test fails,
    // PasswordUtil no longer matches the stored format and the demo login breaks.
    private static final String SAMPLE_HASH =
        "pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=";

    @Test
    void verifiesTheSampleDataHash() {
        assertTrue(PasswordUtil.verify("demo1234", SAMPLE_HASH));
        assertFalse(PasswordUtil.verify("demo12345", SAMPLE_HASH));
    }

    @Test
    void hashThenVerify() {
        String hash = PasswordUtil.hash("correct horse");
        assertTrue(hash.startsWith("pbkdf2_sha256$600000$"));
        assertTrue(PasswordUtil.verify("correct horse", hash));
        assertFalse(PasswordUtil.verify("wrong horse", hash));
    }

    @Test
    void samePasswordGetsADifferentSalt() {
        assertNotEquals(PasswordUtil.hash("same password"), PasswordUtil.hash("same password"));
    }
}
