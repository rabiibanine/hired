package com.hired.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class TokenUtilTest {

    @Test
    void newTokensAreUrlSafeAndDifferent() {
        String first = TokenUtil.newToken();
        String second = TokenUtil.newToken();
        assertEquals(43, first.length());
        assertTrue(TokenUtil.looksLikeToken(first));
        assertNotEquals(first, second);
    }

    @Test
    void onlyTokenShapedTextIsAccepted() {
        assertFalse(TokenUtil.looksLikeToken(null));
        assertFalse(TokenUtil.looksLikeToken("short"));
        assertFalse(TokenUtil.looksLikeToken("a".repeat(42) + "/"));
        assertFalse(TokenUtil.looksLikeToken("a".repeat(44)));
    }

    @Test
    void hashIsSha256InHex() {
        // Known SHA-256 of "abc" (FIPS 180-2 test vector).
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", TokenUtil.hash("abc"));
        assertEquals(64, TokenUtil.hash(TokenUtil.newToken()).length());
    }
}
