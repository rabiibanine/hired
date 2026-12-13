package com.hired.util;

import java.util.regex.Pattern;

/** Turns an HTML email into plain text for the AI, without a library: tags out, line breaks kept, entities decoded. */
public final class MailTextUtil {

    private static final Pattern HIDDEN = Pattern.compile("(?is)<(style|script|head)[^>]*>.*?</\\1>");
    private static final Pattern BREAKS = Pattern.compile("(?i)<\\s*(br|/p|/div|/li|/tr|/h[1-6])\\s*/?>");
    private static final Pattern TAGS = Pattern.compile("<[^>]+>");
    private static final Pattern BLANK_LINES = Pattern.compile("\\n\\s*\\n\\s*\\n+");

    private MailTextUtil() {
    }

    public static String htmlToText(String html) {
        String text = HIDDEN.matcher(html).replaceAll("");
        text = BREAKS.matcher(text).replaceAll("\n");
        text = TAGS.matcher(text).replaceAll("");
        text = text.replace("&nbsp;", " ").replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"")
            .replace("&#39;", "'").replace("&amp;", "&");
        return BLANK_LINES.matcher(text.replace("\r\n", "\n")).replaceAll("\n\n").trim();
    }
}
