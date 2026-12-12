package com.hired.model;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * What the AI suggests changing after reading an email about an application. Nothing is applied:
 * the user decides in the edit form. A null field means "no change suggested".
 */
public class StatusSuggestion {

    private JobStatus status;
    private LocalDateTime interviewAt;
    private LocalDate followUpDate;
    private String reason;

    public StatusSuggestion() {
    }

    public JobStatus getStatus() {
        return status;
    }

    public void setStatus(JobStatus status) {
        this.status = status;
    }

    public LocalDateTime getInterviewAt() {
        return interviewAt;
    }

    public void setInterviewAt(LocalDateTime interviewAt) {
        this.interviewAt = interviewAt;
    }

    public LocalDate getFollowUpDate() {
        return followUpDate;
    }

    public void setFollowUpDate(LocalDate followUpDate) {
        this.followUpDate = followUpDate;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
