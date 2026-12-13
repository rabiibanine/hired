package com.hired.util;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class MailTextUtilTest {

    @Test
    void keepsTheTextAndItsLineBreaks() {
        String html = "<html><head><style>p { color: red; }</style></head><body>"
            + "<p>Hi Demo,</p><p>We would like to invite you to an interview on <b>Dec 18</b> at 11:00.<br>"
            + "Best &amp; regards,</p><div>Acme &lt;Recruiting&gt;</div></body></html>";
        assertEquals("Hi Demo,\nWe would like to invite you to an interview on Dec 18 at 11:00.\nBest & regards,\n"
            + "Acme <Recruiting>", MailTextUtil.htmlToText(html));
    }

    @Test
    void dropsScriptsAndCollapsesBlankLines() {
        assertEquals("One\n\nTwo", MailTextUtil.htmlToText("One<script>alert(1)</script><p></p><p></p><p></p>\n\n\nTwo"));
    }
}
