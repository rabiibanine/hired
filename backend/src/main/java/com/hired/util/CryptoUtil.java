package com.hired.util;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Encrypts secrets Hired must be able to read back (a connected mailbox's password: Hired logs in with it on its
 * own), unlike account passwords, which are only ever compared and therefore hashed. AES-256-GCM from the JDK:
 * GCM both hides the text and detects any change to the stored value. The key comes from .env, never the database.
 */
public final class CryptoUtil {

    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;
    private static final SecureRandom RANDOM = new SecureRandom();

    private CryptoUtil() {
    }

    /** The key from its Base64 form (32 bytes = AES-256), or an IllegalArgumentException when it is not one. */
    public static SecretKey key(String base64) {
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(base64 == null ? "" : base64.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("The key is not valid Base64", e);
        }
        if (bytes.length != 32) {
            throw new IllegalArgumentException("The key must be 32 bytes (openssl rand -base64 32)");
        }
        return new SecretKeySpec(bytes, "AES");
    }

    /**
     * Base64 of a new random IV followed by the ciphertext. context (for example "user:7") is bound to the result:
     * decrypting with another context fails, so a stored value copied to another user's row is useless there.
     */
    public static String encrypt(String plainText, SecretKey key, String context) {
        try {
            byte[] iv = new byte[IV_BYTES];
            RANDOM.nextBytes(iv);
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, iv));
            cipher.updateAAD(context.getBytes(StandardCharsets.UTF_8));
            byte[] cipherText = cipher.doFinal(plainText.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(ByteBuffer.allocate(iv.length + cipherText.length)
                .put(iv).put(cipherText).array());
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Encryption failed", e);
        }
    }

    /** The plain text, or a GeneralSecurityException when the key or context is wrong or the value was changed. */
    public static String decrypt(String stored, SecretKey key, String context) throws GeneralSecurityException {
        byte[] bytes = Base64.getDecoder().decode(stored);
        Cipher cipher = Cipher.getInstance(ALGORITHM);
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, bytes, 0, IV_BYTES));
        cipher.updateAAD(context.getBytes(StandardCharsets.UTF_8));
        return new String(cipher.doFinal(bytes, IV_BYTES, bytes.length - IV_BYTES), StandardCharsets.UTF_8);
    }
}
