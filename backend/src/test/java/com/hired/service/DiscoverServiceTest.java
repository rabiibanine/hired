package com.hired.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.hired.dao.DiscoverDAO.CompanyAnswer;
import com.hired.dao.DiscoverDAO.SharedJob;
import com.hired.model.DiscoverJob;
import com.hired.service.DiscoverService.CompanyStats;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;

class DiscoverServiceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 12);

    @Test
    void wordsAreLowercaseWithoutStopWordsOrPunctuation() {
        assertEquals(List.of("junior", "java", "developer"),
            new ArrayList<>(DiscoverService.words("Junior Java Developer (m/f/d)")));
        assertEquals(List.of("c++", "engineer", "team"), new ArrayList<>(DiscoverService.words("C++ Engineer for the team")));
        assertTrue(DiscoverService.words(null).isEmpty());
    }

    @Test
    void similarityIsTheShareOfTitleWordsTheUserAlreadyAppliedFor() {
        Set<String> own = Set.of("backend", "developer", "java");
        assertEquals(1.0, DiscoverService.similarity(DiscoverService.words("Java Developer"), own));
        assertEquals(0.5, DiscoverService.similarity(DiscoverService.words("Frontend Developer"), own));
        assertEquals(0.0, DiscoverService.similarity(DiscoverService.words("Data Analyst"), own));
    }

    @Test
    void companyStatsNeedTwoUsersAndIgnoreCase() {
        Map<String, CompanyStats> stats = DiscoverService.companyStats(List.of(
            new CompanyAnswer("Stark", 1, 5),
            new CompanyAnswer("stark ", 2, 7),
            new CompanyAnswer("Stark", 3, null),
            // Two applications, but from one user: not enough to say anything about Wayne.
            new CompanyAnswer("Wayne", 4, 3),
            new CompanyAnswer("Wayne", 4, null)));
        CompanyStats stark = stats.get("stark");
        assertEquals(3, stark.applicants());
        assertEquals(2, stark.answered());
        assertEquals(6, stark.medianDays());
        assertNull(stats.get("wayne"));
    }

    @Test
    void medianTakesTheMiddleValue() {
        assertEquals(5, DiscoverService.median(List.of(9, 1, 5)));
        assertEquals(4, DiscoverService.median(List.of(3, 5)));
        assertNull(DiscoverService.median(List.of()));
    }

    @Test
    void responsivenessMixesAnswerRateAndSpeed() {
        assertEquals(1.0, DiscoverService.responsiveness(new CompanyStats("A", 2, 2, 5)));
        assertEquals(0.0, DiscoverService.responsiveness(new CompanyStats("A", 3, 0, null)));
        // Everyone answered (0.5) but at the slow limit (0).
        assertEquals(0.5, DiscoverService.responsiveness(new CompanyStats("A", 2, 2, 30)));
        // Unknown company: neutral.
        assertEquals(0.5, DiscoverService.responsiveness(null));
    }

    @Test
    void freshnessFallsToZeroAtTheEndOfTheWindow() {
        assertEquals(1.0, DiscoverService.freshness(0));
        assertEquals(0.5, DiscoverService.freshness(30));
        assertEquals(0.0, DiscoverService.freshness(90));
    }

    @Test
    void scoreAndReasonsExplainTheJob() {
        SharedJob job = new SharedJob("Stark", "Junior Java Developer", null, 3, TODAY.minusDays(6));
        CompanyStats stats = new CompanyStats("Stark", 3, 2, 5);
        DiscoverJob result = DiscoverService.toDiscoverJob(job, Set.of("java", "developer"), Set.of(), Set.of(), stats,
            TODAY);

        // 0.6 x 2/3 + 0.25 x (0.5 x 2/3 + 0.5 x 1) + 0.15 x 0.9 = 0.7433
        assertEquals(74, result.getScore());
        assertEquals(6, result.getDaysSinceAdded());
        assertEquals(List.of("Like the jobs you applied for: java, developer",
            "Stark answered 2 of 3 applicants, typically in 5 days"), result.getReasons());
        assertEquals(0, result.getSearchMatch());
    }

    @Test
    void interestsPersonalizeTheFeedOfANewAccount() {
        // No applications yet, only the interests chosen after registering: "Internship" and "Java".
        Set<String> interests = DiscoverService.words("Internship, Java");
        SharedJob job = new SharedJob("Wayne", "Java Developer Intern", null, 2, TODAY);
        CompanyStats stats = new CompanyStats("Wayne", 2, 2, 5);
        DiscoverJob result = DiscoverService.toDiscoverJob(job, Set.of(), interests, Set.of(), stats, TODAY);

        // 0.6 x 2/3 + 0.25 x 1 + 0.15 x 1
        assertEquals(80, result.getScore());
        assertEquals(List.of("Matches your interests: java, intern", "Wayne answered 2 of 2 applicants, typically in 5 days"),
            result.getReasons());
    }

    @Test
    void titleWordsAreNamedBeforeInterestsAndOnlyOnce() {
        SharedJob job = new SharedJob("Wayne", "Java Backend Intern", null, 2, TODAY);
        DiscoverJob result = DiscoverService.toDiscoverJob(job, Set.of("java"), Set.of("java", "backend"), Set.of(),
            null, TODAY);
        assertEquals(List.of("Like the jobs you applied for: java", "Matches your interests: backend"),
            result.getReasons());
    }

    @Test
    void sameWordsAreTreatedAsOne() {
        assertEquals(List.of("intern"), new ArrayList<>(DiscoverService.words("Internship")));
        assertEquals(List.of("full", "stack", "developer"), new ArrayList<>(DiscoverService.words("Fullstack Dev")));
    }

    @Test
    void searchMatchesWordStartsInCompanyAndPosition() {
        SharedJob job = new SharedJob("Stark Industries", "Junior Java Developer", null, 3, TODAY);
        assertEquals(List.of("stark", "jav"), DiscoverService.searchMatches(job, DiscoverService.words("stark jav")));
        assertEquals(List.of("developer"), DiscoverService.searchMatches(job, DiscoverService.words("dev")));
        assertTrue(DiscoverService.searchMatches(job, DiscoverService.words("python")).isEmpty());

        DiscoverJob result = DiscoverService.toDiscoverJob(job, Set.of(), Set.of(), DiscoverService.words("java python"),
            null, TODAY);
        assertEquals(50, result.getSearchMatch());
        assertEquals("Matches your search: java", result.getReasons().get(0));
    }

    @Test
    void aFullSearchMatchRanksAboveABetterProfileScore() {
        DiscoverJob partial = job("Partial", 90, 3);
        partial.setSearchMatch(50);
        DiscoverJob full = job("Full", 40, 2);
        full.setSearchMatch(100);
        assertEquals(List.of("Full", "Partial"),
            DiscoverService.rank(List.of(partial, full)).stream().map(DiscoverJob::getCompany).toList());
    }

    @Test
    void reasonsForNewUsersAndSilentCompanies() {
        SharedJob job = new SharedJob("Wayne", "Intern", null, 2, TODAY);
        assertEquals(List.of("Popular with other job seekers", "Wayne has not answered any of its 2 applicants yet"),
            DiscoverService.reasons(job, List.of(), List.of(), false, new CompanyStats("Wayne", 2, 0, null)));
        assertEquals(List.of(), DiscoverService.reasons(job, List.of(), List.of(), true, null));
    }

    @Test
    void rankPutsTheBestScoreFirstThenMoreTrackers() {
        DiscoverJob low = job("Low", 40, 5);
        DiscoverJob tiedFewer = job("TiedFewer", 80, 2);
        DiscoverJob tiedMore = job("TiedMore", 80, 4);
        List<DiscoverJob> ranked = DiscoverService.rank(List.of(low, tiedFewer, tiedMore));
        assertEquals(List.of("TiedMore", "TiedFewer", "Low"), ranked.stream().map(DiscoverJob::getCompany).toList());
    }

    private static DiscoverJob job(String company, int score, int trackers) {
        DiscoverJob job = new DiscoverJob();
        job.setCompany(company);
        job.setScore(score);
        job.setTrackers(trackers);
        return job;
    }
}
