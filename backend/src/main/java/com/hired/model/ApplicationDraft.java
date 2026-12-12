package com.hired.model;

import java.time.LocalDate;

/**
 * Fields read from a job posting by the AI import. Not saved: the frontend puts them in the form,
 * and the user checks them and saves through the normal create endpoint. Any field may be null.
 */
public class ApplicationDraft {

    private String company;
    private String position;
    private String jobUrl;
    private LocalDate appliedDate;
    private String notes;

    public ApplicationDraft() {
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

    public String getJobUrl() {
        return jobUrl;
    }

    public void setJobUrl(String jobUrl) {
        this.jobUrl = jobUrl;
    }

    public LocalDate getAppliedDate() {
        return appliedDate;
    }

    public void setAppliedDate(LocalDate appliedDate) {
        this.appliedDate = appliedDate;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
