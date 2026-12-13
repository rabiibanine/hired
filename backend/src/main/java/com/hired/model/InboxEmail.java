package com.hired.model;

import java.time.LocalDateTime;

/**
 * An email from the user's connected mailbox, as the dashboard shows it: its subject, the application it is about (company,
 * position and current status, read from job_applications) and the AI's suggested change. Never the email body.
 */
public class InboxEmail {

    public static final String PENDING = "PENDING";
    public static final String APPLIED = "APPLIED";
    public static final String DISMISSED = "DISMISSED";
    public static final String IGNORED = "IGNORED";

    private Long id;
    private String subject;
    private LocalDateTime receivedAt;
    private Long applicationId;
    private String company;
    private String position;
    private JobStatus currentStatus;
    private StatusSuggestion suggestion;
    private String state;

    public InboxEmail() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public LocalDateTime getReceivedAt() {
        return receivedAt;
    }

    public void setReceivedAt(LocalDateTime receivedAt) {
        this.receivedAt = receivedAt;
    }

    public Long getApplicationId() {
        return applicationId;
    }

    public void setApplicationId(Long applicationId) {
        this.applicationId = applicationId;
    }

    public String getCompany() {
        return company;
    }

    public void setCompany(String company) {
        this.company = company;
    }

    public String getPosition() {
        return position;
    }

    public void setPosition(String position) {
        this.position = position;
    }

    public JobStatus getCurrentStatus() {
        return currentStatus;
    }

    public void setCurrentStatus(JobStatus currentStatus) {
        this.currentStatus = currentStatus;
    }

    public StatusSuggestion getSuggestion() {
        return suggestion;
    }

    public void setSuggestion(StatusSuggestion suggestion) {
        this.suggestion = suggestion;
    }

    public String getState() {
        return state;
    }

    public void setState(String state) {
        this.state = state;
    }
}
