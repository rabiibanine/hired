package com.hired.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;

class AuthServiceTest {

    @Test
    void newPasswordMustBeLongEnough() {
        assertThrows(ValidationException.class, () -> AuthService.checkNewPassword("oldpassword", "short"));
        assertThrows(ValidationException.class, () -> AuthService.checkNewPassword("oldpassword", null));
    }

    @Test
    void newPasswordMustDifferFromCurrent() {
        assertThrows(ValidationException.class, () -> AuthService.checkNewPassword("samepassword", "samepassword"));
    }

    @Test
    void validNewPasswordPasses() {
        assertDoesNotThrow(() -> AuthService.checkNewPassword("oldpassword", "newpassword1"));
    }

    @Test
    void changeAndDeleteNeedThePassword() {
        AuthService service = new AuthService();
        assertThrows(ValidationException.class, () -> service.changePassword(1, "", "newpassword1"));
        assertThrows(ValidationException.class, () -> service.deleteAccount(1, null));
    }

    @Test
    void jobInterestsAreTrimmedSplitAndDeduplicated() {
        assertEquals(List.of("Backend", "Java", "internship"),
            AuthService.cleanInterests(List.of("  Backend ", "Java, internship", "java", "", "BACKEND")));
        assertEquals(List.of(), AuthService.cleanInterests(List.of()));
    }

    @Test
    void jobInterestsAreLimited() {
        assertThrows(ValidationException.class, () -> AuthService.cleanInterests(null));
        assertThrows(ValidationException.class, () -> AuthService.cleanInterests(Arrays.asList("Java", 3)));
        assertThrows(ValidationException.class, () -> AuthService.cleanInterests(List.of("x".repeat(51))));
        assertThrows(ValidationException.class, () -> AuthService.cleanInterests(
            List.of("a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k")));
        assertDoesNotThrow(() -> AuthService.cleanInterests(Collections.nCopies(20, "Same")));
    }
}
