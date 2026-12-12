package com.hired.service;

import com.hired.dao.DiscoverDAO;
import com.hired.dao.DiscoverDAO.CompanyAnswer;
import com.hired.dao.DiscoverDAO.SharedJob;
import com.hired.dao.UserDAO;
import com.hired.model.DiscoverJob;
import com.hired.model.User;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Discover: ranks jobs other users track for the logged-in user. Each job gets a score from three signals,
 * and the reasons behind it are shown, so the ranking can be explained:
 * score = 0.6 x title similarity + 0.25 x company responsiveness + 0.15 x freshness (each between 0 and 1).
 * Title similarity compares the job title with the user's profile: the titles of their own applications plus the
 * job interests they chose after registering. With a search, only matching jobs are kept, best match first.
 */
@ApplicationScoped
public class DiscoverService {

    // Anonymity: a job or a company statistic is only shown once at least this many different users are behind it,
    // so nobody can point at one person's application.
    static final int MIN_USERS = 2;
    // Postings go stale: only jobs added in this many days count, and newer ones rank higher.
    static final int FRESH_DAYS = 60;
    static final int MAX_RESULTS = 20;
    static final int MAX_QUERY_LENGTH = 100;

    static final double SIMILARITY_WEIGHT = 0.6;
    static final double RESPONSIVENESS_WEIGHT = 0.25;
    static final double FRESHNESS_WEIGHT = 0.15;

    // A company answering within this many days counts as fast (1); at the slow limit or later it counts as 0.
    static final int FAST_ANSWER_DAYS = 7;
    static final int SLOW_ANSWER_DAYS = 30;

    // Words that say nothing about the kind of job.
    private static final Set<String> STOP_WORDS = Set.of("a", "an", "and", "at", "for", "in", "of", "on", "or",
        "the", "to", "with", "m", "f", "d", "w");

    // Different words for the same thing, so "Internship" (an interest) matches "Intern" (a job title).
    private static final Map<String, List<String>> SAME_AS = Map.of(
        "internship", List.of("intern"),
        "internships", List.of("intern"),
        "interns", List.of("intern"),
        "dev", List.of("developer"),
        "devs", List.of("developer"),
        "developers", List.of("developer"),
        "engineers", List.of("engineer"),
        "engineering", List.of("engineer"),
        "fullstack", List.of("full", "stack"));

    /** What other users' applications say about one company. medianDays is null when nobody got an answer. */
    record CompanyStats(String company, int applicants, int answered, Integer medianDays) {
    }

    @Inject
    private DiscoverDAO dao;

    @Inject
    private UserDAO userDAO;

    /** The feed, or with a search ({@code query} not blank) the jobs matching it. */
    public List<DiscoverJob> feed(long userId, LocalDate today, String query) throws SQLException {
        String cleanQuery = query == null ? "" : query.trim();
        if (cleanQuery.length() > MAX_QUERY_LENGTH) {
            throw new ValidationException("Search must be at most " + MAX_QUERY_LENGTH + " characters");
        }
        List<SharedJob> jobs = dao.findSharedJobs(userId, today.minusDays(FRESH_DAYS), MIN_USERS);
        Map<String, CompanyStats> stats = companyStats(dao.findCompanyAnswers(userId));
        Set<String> titleWords = new HashSet<>();
        for (String position : dao.findOwnPositions(userId)) {
            titleWords.addAll(words(position));
        }
        Set<String> interestWords = new HashSet<>();
        User user = userDAO.findById(userId);
        if (user != null) {
            for (String interest : user.getJobInterests()) {
                interestWords.addAll(words(interest));
            }
        }
        Set<String> queryWords = words(cleanQuery);

        List<DiscoverJob> result = new ArrayList<>();
        for (SharedJob job : jobs) {
            // With a search, a job must match at least one of its words (in the company or the position).
            if (queryWords.isEmpty() || !searchMatches(job, queryWords).isEmpty()) {
                result.add(toDiscoverJob(job, titleWords, interestWords, queryWords,
                    stats.get(companyKey(job.company())), today));
            }
        }
        return rank(result);
    }

    /** The meaningful words of a job title, lowercase, in order: "Junior Java Developer (m/f)" -> junior, java, developer. */
    static Set<String> words(String title) {
        Set<String> words = new LinkedHashSet<>();
        if (title == null) {
            return words;
        }
        for (String word : title.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}+#]+")) {
            if (!word.isEmpty() && !STOP_WORDS.contains(word)) {
                words.addAll(SAME_AS.getOrDefault(word, List.of(word)));
            }
        }
        return words;
    }

    /**
     * The search words found in the job's company or position. A search word also matches the start of a word,
     * so "dev" finds "Developer" and "stark" finds "Stark Industries".
     */
    static List<String> searchMatches(SharedJob job, Set<String> queryWords) {
        Set<String> jobWords = words(job.company() + " " + job.position());
        List<String> matched = new ArrayList<>();
        for (String queryWord : queryWords) {
            for (String jobWord : jobWords) {
                if (jobWord.startsWith(queryWord)) {
                    matched.add(queryWord);
                    break;
                }
            }
        }
        return matched;
    }

    /** The share of the job title's words that also appear in the user's own job titles, from 0 to 1. */
    static double similarity(Set<String> jobWords, Set<String> ownWords) {
        if (jobWords.isEmpty()) {
            return 0;
        }
        return (double) matchedWords(jobWords, ownWords).size() / jobWords.size();
    }

    static List<String> matchedWords(Set<String> jobWords, Set<String> ownWords) {
        List<String> matched = new ArrayList<>();
        for (String word : jobWords) {
            if (ownWords.contains(word)) {
                matched.add(word);
            }
        }
        return matched;
    }

    /** Per company (case-insensitive): applicants, how many got an answer and the median days to it. */
    static Map<String, CompanyStats> companyStats(List<CompanyAnswer> answers) {
        Map<String, List<CompanyAnswer>> byCompany = new HashMap<>();
        for (CompanyAnswer answer : answers) {
            byCompany.computeIfAbsent(companyKey(answer.company()), key -> new ArrayList<>()).add(answer);
        }
        Map<String, CompanyStats> stats = new HashMap<>();
        for (Map.Entry<String, List<CompanyAnswer>> entry : byCompany.entrySet()) {
            List<CompanyAnswer> list = entry.getValue();
            Set<Long> users = new HashSet<>();
            List<Integer> days = new ArrayList<>();
            for (CompanyAnswer answer : list) {
                users.add(answer.userId());
                if (answer.daysToAnswer() != null) {
                    days.add(answer.daysToAnswer());
                }
            }
            if (users.size() >= MIN_USERS) {
                stats.put(entry.getKey(), new CompanyStats(list.get(0).company(), list.size(), days.size(), median(days)));
            }
        }
        return stats;
    }

    // The median, not the average, so one very slow answer does not distort the number (same as Insights).
    static Integer median(Collection<Integer> numbers) {
        if (numbers.isEmpty()) {
            return null;
        }
        List<Integer> sorted = new ArrayList<>(numbers);
        sorted.sort(null);
        int middle = sorted.size() / 2;
        return sorted.size() % 2 == 1 ? sorted.get(middle)
            : (int) Math.round((sorted.get(middle - 1) + sorted.get(middle)) / 2.0);
    }

    /**
     * Half how often the company answers, half how fast. Unknown (too few applicants to say) is a neutral 0.5,
     * so a company new to Hired is neither pushed up nor down.
     */
    static double responsiveness(CompanyStats stats) {
        if (stats == null) {
            return 0.5;
        }
        double answerRate = (double) stats.answered() / stats.applicants();
        double speed = 0;
        if (stats.medianDays() != null) {
            speed = clamp((double) (SLOW_ANSWER_DAYS - stats.medianDays()) / (SLOW_ANSWER_DAYS - FAST_ANSWER_DAYS));
        }
        return 0.5 * answerRate + 0.5 * speed;
    }

    /** 1 for a job added today, falling to 0 at the end of the fresh window. */
    static double freshness(int daysSinceAdded) {
        return clamp(1 - (double) daysSinceAdded / FRESH_DAYS);
    }

    static DiscoverJob toDiscoverJob(SharedJob job, Set<String> titleWords, Set<String> interestWords,
                                     Set<String> queryWords, CompanyStats stats, LocalDate today) {
        Set<String> jobWords = words(job.position());
        Set<String> profileWords = new HashSet<>(titleWords);
        profileWords.addAll(interestWords);
        int daysSinceAdded = (int) Math.max(0, ChronoUnit.DAYS.between(job.lastAdded(), today));
        double score = SIMILARITY_WEIGHT * similarity(jobWords, profileWords)
            + RESPONSIVENESS_WEIGHT * responsiveness(stats)
            + FRESHNESS_WEIGHT * freshness(daysSinceAdded);

        DiscoverJob result = new DiscoverJob();
        result.setCompany(job.company());
        result.setPosition(job.position());
        result.setJobUrl(job.jobUrl());
        result.setTrackers(job.trackers());
        result.setDaysSinceAdded(daysSinceAdded);
        result.setScore((int) Math.round(score * 100));
        result.setSearchMatch(queryWords.isEmpty() ? 0
            : (int) Math.round(100.0 * searchMatches(job, queryWords).size() / queryWords.size()));

        List<String> reasons = new ArrayList<>();
        if (!queryWords.isEmpty()) {
            reasons.add("Matches your search: " + String.join(", ", searchMatches(job, queryWords)));
        }
        // A word from the user's own job titles is the stronger signal, so it is named first and only once.
        List<String> fromTitles = matchedWords(jobWords, titleWords);
        List<String> fromInterests = new ArrayList<>(matchedWords(jobWords, interestWords));
        fromInterests.removeAll(fromTitles);
        reasons.addAll(reasons(job, fromTitles, fromInterests, !profileWords.isEmpty(), stats));
        result.setReasons(reasons);
        return result;
    }

    static List<String> reasons(SharedJob job, List<String> fromTitles, List<String> fromInterests, boolean hasProfile,
                                CompanyStats stats) {
        List<String> reasons = new ArrayList<>();
        if (!fromTitles.isEmpty()) {
            reasons.add("Like the jobs you applied for: " + String.join(", ", fromTitles));
        }
        if (!fromInterests.isEmpty()) {
            reasons.add("Matches your interests: " + String.join(", ", fromInterests));
        }
        if (!hasProfile) {
            reasons.add("Popular with other job seekers");
        }
        if (stats != null) {
            if (stats.answered() == 0) {
                reasons.add(job.company() + " has not answered any of its " + stats.applicants() + " applicants yet");
            } else {
                reasons.add(job.company() + " answered " + stats.answered() + " of " + stats.applicants()
                    + " applicants, typically in " + days(stats.medianDays()));
            }
        }
        return reasons;
    }

    /**
     * Best search match first (all search words found before some), then the best score; on a tie, the job more
     * people track, then the newer one. Without a search every searchMatch is 0, so the score decides.
     */
    static List<DiscoverJob> rank(List<DiscoverJob> jobs) {
        List<DiscoverJob> sorted = new ArrayList<>(jobs);
        sorted.sort(Comparator.comparingInt(DiscoverJob::getSearchMatch).reversed()
            .thenComparing(Comparator.comparingInt(DiscoverJob::getScore).reversed())
            .thenComparing(Comparator.comparingInt(DiscoverJob::getTrackers).reversed())
            .thenComparingInt(DiscoverJob::getDaysSinceAdded));
        return sorted.size() > MAX_RESULTS ? sorted.subList(0, MAX_RESULTS) : sorted;
    }

    private static String days(int days) {
        return days == 1 ? "1 day" : days + " days";
    }

    private static String companyKey(String company) {
        return company.trim().toLowerCase(Locale.ROOT);
    }

    private static double clamp(double value) {
        return Math.max(0, Math.min(1, value));
    }
}
