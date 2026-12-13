package com.hired.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.security.GeneralSecurityException;
import java.util.Base64;
import javax.crypto.SecretKey;
import org.junit.jupiter.api.Test;

class CryptoUtilTest {

    private static final SecretKey KEY = CryptoUtil.key(Base64.getEncoder().encodeToString(new byte[32]));

    @Test
    void decryptsWhatItEncrypted() throws GeneralSecurityException {
        String stored = CryptoUtil.encrypt("app password", KEY, "mail-account:7");
        assertEquals("app password", CryptoUtil.decrypt(stored, KEY, "mail-account:7"));
        // A new random IV each time: the same password never gives the same stored value.
        assertNotEquals(stored, CryptoUtil.encrypt("app password", KEY, "mail-account:7"));
    }

    @Test
    void failsWithAnotherUserOrKeyOrAChangedValue() {
        String stored = CryptoUtil.encrypt("app password", KEY, "mail-account:7");
        assertThrows(GeneralSecurityException.class, () -> CryptoUtil.decrypt(stored, KEY, "mail-account:8"));
        byte[] other = new byte[32];
        other[0] = 1;
        SecretKey otherKey = CryptoUtil.key(Base64.getEncoder().encodeToString(other));
        assertThrows(GeneralSecurityException.class, () -> CryptoUtil.decrypt(stored, otherKey, "mail-account:7"));
        byte[] changed = Base64.getDecoder().decode(stored);
        changed[changed.length - 1] ^= 1;
        assertThrows(GeneralSecurityException.class,
            () -> CryptoUtil.decrypt(Base64.getEncoder().encodeToString(changed), KEY, "mail-account:7"));
    }

    @Test
    void rejectsKeysThatAreNot32Bytes() {
        assertThrows(IllegalArgumentException.class, () -> CryptoUtil.key(null));
        assertThrows(IllegalArgumentException.class, () -> CryptoUtil.key("not base64!"));
        assertThrows(IllegalArgumentException.class,
            () -> CryptoUtil.key(Base64.getEncoder().encodeToString(new byte[16])));
    }
}
