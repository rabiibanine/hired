package com.hired.model;

import jakarta.json.bind.annotation.JsonbTransient;
import java.time.LocalDateTime;
import java.util.List;

public class User {

    private Long id;
    private String email;
    private String fullName;
    // Path of a profile picture, or null (the frontend then shows the first letter of the name).
    private String avatarUrl;
    private String passwordHash;
    private boolean shareApplications;
    private List<String> jobInterests = List.of();
    // BOARD or LIST: how the applications page shows the applications.
    private String applicationsView = "BOARD";
    // LIST or CALENDAR: how the Upcoming page shows interviews and follow-ups.
    private String upcomingView = "LIST";
    // Whether a calendar feed link exists. The link itself is shown only once, when it is created.
    private boolean calendarFeedActive;
    private LocalDateTime createdAt;

    public User() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    // Transient so the hash can never end up in a JSON response.
    @JsonbTransient
    public String getPasswordHash() {
        return passwordHash;
    }

    @JsonbTransient
    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public boolean isShareApplications() {
        return shareApplications;
    }

    public void setShareApplications(boolean shareApplications) {
        this.shareApplications = shareApplications;
    }

    public String getApplicationsView() {
        return applicationsView;
    }

    public void setApplicationsView(String applicationsView) {
        this.applicationsView = applicationsView;
    }

    public String getUpcomingView() {
        return upcomingView;
    }

    public void setUpcomingView(String upcomingView) {
        this.upcomingView = upcomingView;
    }

    public List<String> getJobInterests() {
        return jobInterests;
    }

    public void setJobInterests(List<String> jobInterests) {
        this.jobInterests = jobInterests;
    }

    public boolean isCalendarFeedActive() {
        return calendarFeedActive;
    }

    public void setCalendarFeedActive(boolean calendarFeedActive) {
        this.calendarFeedActive = calendarFeedActive;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
