package com.hired.model;

import java.util.List;

/** One job on the Discover page: a role other users track, with its score and the reasons it is shown. */
public class DiscoverJob {

    private String company;
    private String position;
    private String jobUrl;
    private int trackers;
    private int daysSinceAdded;
    // 0 to 100: 0.6 x title similarity + 0.25 x company responsiveness + 0.15 x freshness.
    private int score;
    // 0 to 100: the share of the search words found in the company or position; 0 without a search.
    private int searchMatch;
    private List<String> reasons;

    public DiscoverJob() {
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

    public int getTrackers() {
        return trackers;
    }

    public void setTrackers(int trackers) {
        this.trackers = trackers;
    }

    public int getDaysSinceAdded() {
        return daysSinceAdded;
    }

    public void setDaysSinceAdded(int daysSinceAdded) {
        this.daysSinceAdded = daysSinceAdded;
    }

    public int getScore() {
        return score;
    }

    public void setScore(int score) {
        this.score = score;
    }

    public int getSearchMatch() {
        return searchMatch;
    }

    public void setSearchMatch(int searchMatch) {
        this.searchMatch = searchMatch;
    }

    public List<String> getReasons() {
        return reasons;
    }

    public void setReasons(List<String> reasons) {
        this.reasons = reasons;
    }
}
