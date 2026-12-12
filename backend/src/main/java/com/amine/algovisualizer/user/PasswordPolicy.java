package com.amine.algovisualizer.user;

import com.amine.algovisualizer.common.exception.InvalidRequestException;
import java.nio.charset.StandardCharsets;

/**
 * BCrypt ignores everything after 72 bytes (and recent Spring Security versions reject longer inputs).
 * A 72-character limit is not enough with multi-byte characters, so the byte length is checked too.
 */
public final class PasswordPolicy {

    private static final int BCRYPT_MAX_BYTES = 72;

    private PasswordPolicy() {
    }

    public static boolean isBcryptCompatible(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length <= BCRYPT_MAX_BYTES;
    }

    public static void requireBcryptCompatible(String field, String password) {
        if (!isBcryptCompatible(password)) {
            throw new InvalidRequestException(field, "must not exceed 72 bytes");
        }
    }
}
