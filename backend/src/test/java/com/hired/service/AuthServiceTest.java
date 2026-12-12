package com.hired.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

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
}
