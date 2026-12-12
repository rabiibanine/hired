package com.hired.model;

/** A follow-up email written by the AI for one application. Nothing is sent: the user copies or edits it. */
public class FollowUpDraft {

    private String subject;
    private String body;

    public FollowUpDraft() {
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getBody() {
        return body;
    }

    public void setBody(String body) {
        this.body = body;
    }
}
