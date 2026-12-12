package com.hired.model;

import java.util.ArrayList;
import java.util.List;

/**
 * What smart paste found in something the user pasted or dropped. Nothing is saved: the frontend shows it
 * and the user decides. kind is POSTING (drafts has one entry per job found), EMAIL (applicationId is the
 * user's application it is about, or null when no match; suggestion holds the changes) or OTHER.
 */
public class SmartPasteResult {

    public static final String POSTING = "POSTING";
    public static final String EMAIL = "EMAIL";
    public static final String OTHER = "OTHER";

    private String kind = OTHER;
    private List<ApplicationDraft> drafts = new ArrayList<>();
    private Long applicationId;
    private StatusSuggestion suggestion;

    public SmartPasteResult() {
    }

    public String getKind() {
        return kind;
    }

    public void setKind(String kind) {
        this.kind = kind;
    }

    public List<ApplicationDraft> getDrafts() {
        return drafts;
    }

    public void setDrafts(List<ApplicationDraft> drafts) {
        this.drafts = drafts;
    }

    public Long getApplicationId() {
        return applicationId;
    }

    public void setApplicationId(Long applicationId) {
        this.applicationId = applicationId;
    }

    public StatusSuggestion getSuggestion() {
        return suggestion;
    }

    public void setSuggestion(StatusSuggestion suggestion) {
        this.suggestion = suggestion;
    }
}
