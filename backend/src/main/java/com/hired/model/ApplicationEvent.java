package com.hired.model;

import java.time.LocalDateTime;

/** One entry in an application's status history: it got this status at this time. */
public class ApplicationEvent {

    private Long applicationId;
    private JobStatus status;
    private LocalDateTime changedAt;

    public ApplicationEvent() {
    }

    public Long getApplicationId() {
        return applicationId;
    }

    public void setApplicationId(Long applicationId) {
        this.applicationId = applicationId;
    }

    public JobStatus getStatus() {
        return status;
    }

    public void setStatus(JobStatus status) {
        this.status = status;
    }

    public LocalDateTime getChangedAt() {
        return changedAt;
    }

    public void setChangedAt(LocalDateTime changedAt) {
        this.changedAt = changedAt;
    }
}
