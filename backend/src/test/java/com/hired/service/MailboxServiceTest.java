package com.hired.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class MailboxServiceTest {

    @Test
    void realMailServersNeedSslOnPort993() {
        assertTrue(MailboxService.checkServer("imap.gmail.com", 993, "mail:3143"));
        assertThrows(ValidationException.class, () -> MailboxService.checkServer("imap.gmail.com", 143, "mail:3143"));
        // Other services inside the network cannot be reached by entering their address.
        assertThrows(ValidationException.class, () -> MailboxService.checkServer("mysql", 3306, "mail:3143"));
    }

    @Test
    void onlyTheConfiguredTestServerGoesWithoutSsl() {
        assertFalse(MailboxService.checkServer("mail", 3143, "mail:3143"));
        assertThrows(ValidationException.class, () -> MailboxService.checkServer("mail", 3143, null));
    }

    @Test
    void hostMustLookLikeAHostName() {
        assertThrows(ValidationException.class, () -> MailboxService.checkServer("", 993, null));
        assertThrows(ValidationException.class, () -> MailboxService.checkServer("imap.gmail.com/x", 993, null));
        assertThrows(ValidationException.class, () -> MailboxService.checkServer("imap.gmail.com", null, null));
    }
}
