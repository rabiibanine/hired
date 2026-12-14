package com.hired.dao;

import jakarta.annotation.Resource;
import jakarta.enterprise.context.ApplicationScoped;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import javax.sql.DataSource;

/**
 * The only queries that read other users' applications. They read only rows of users who opted in
 * (users.share_applications), never the logged-in user's own rows, and never notes, dates of interviews
 * or who applied: only company, position, job link and counts leave this class.
 */
@ApplicationScoped
public class DiscoverDAO {

    /** One job (same company and position) tracked by other users who share their applications. */
    public record SharedJob(String company, String position, String jobUrl, int trackers, LocalDate lastAdded) {
    }

    /** One shared application at a company: who tracks it and how many days it took to get an answer (null = none yet). */
    public record CompanyAnswer(String company, long userId, Integer daysToAnswer) {
    }

    @Resource(lookup = "java:jboss/datasources/HiredDS")
    private DataSource dataSource;

    /**
     * Jobs at least {@code minUsers} other sharing users added on or after {@code since}, at companies the user
     * does not track yet. Company and position are compared trimmed; the column collation ignores case, so
     * "Acme" and "acme " are the same company.
     */
    public List<SharedJob> findSharedJobs(long userId, LocalDate since, int minUsers) throws SQLException {
        // The link: links come from users, so one user alone must not choose what everyone opens. Only a link that
        // at least minUsers different sharing users saved for this job counts; the most common one wins, and on a
        // tie the one saved first (created_at is set by the server, so it cannot be backdated). None: no link.
        String sql = """
            SELECT g.company, g.position, g.trackers, g.last_added,
                   (SELECT l.job_url
                    FROM job_applications l
                    JOIN users lu ON lu.id = l.user_id
                    WHERE lu.share_applications = TRUE
                      AND l.user_id <> ?
                      AND l.job_url IS NOT NULL
                      AND COALESCE(l.applied_date, DATE(l.created_at)) >= ?
                      AND TRIM(l.company) = g.company_key
                      AND TRIM(l.position) = g.position_key
                    GROUP BY l.job_url
                    HAVING COUNT(DISTINCT l.user_id) >= ?
                    ORDER BY COUNT(DISTINCT l.user_id) DESC, MIN(l.created_at)
                    LIMIT 1) AS job_url
            FROM (
                SELECT TRIM(a.company) AS company_key, TRIM(a.position) AS position_key,
                       MIN(TRIM(a.company)) AS company, MIN(TRIM(a.position)) AS position,
                       COUNT(DISTINCT a.user_id) AS trackers,
                       MAX(COALESCE(a.applied_date, DATE(a.created_at))) AS last_added
                FROM job_applications a
                JOIN users u ON u.id = a.user_id
                WHERE u.share_applications = TRUE
                  AND a.user_id <> ?
                  AND COALESCE(a.applied_date, DATE(a.created_at)) >= ?
                  AND TRIM(a.company) NOT IN (SELECT TRIM(company) FROM job_applications WHERE user_id = ?)
                GROUP BY TRIM(a.company), TRIM(a.position)
                HAVING COUNT(DISTINCT a.user_id) >= ?
            ) g
            """;
        List<SharedJob> jobs = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setObject(2, since);
            ps.setInt(3, minUsers);
            ps.setLong(4, userId);
            ps.setObject(5, since);
            ps.setLong(6, userId);
            ps.setInt(7, minUsers);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    jobs.add(new SharedJob(rs.getString("company"), rs.getString("position"),
                        rs.getString("job_url"), rs.getInt("trackers"), rs.getObject("last_added", LocalDate.class)));
                }
            }
        }
        return jobs;
    }

    /**
     * Every shared application of other users with its days to the first answer: from its first status event to
     * its first event with another status than Applied (null when it never got one). The service turns these into
     * each company's answer rate and typical answer time.
     */
    public List<CompanyAnswer> findCompanyAnswers(long userId) throws SQLException {
        String sql = """
            SELECT TRIM(a.company) AS company, a.user_id,
                   DATEDIFF(MIN(CASE WHEN e.status <> 'APPLIED' THEN e.changed_at END), MIN(e.changed_at))
                       AS days_to_answer
            FROM job_applications a
            JOIN users u ON u.id = a.user_id
            JOIN application_events e ON e.application_id = a.id
            WHERE u.share_applications = TRUE
              AND a.user_id <> ?
            GROUP BY a.id, TRIM(a.company), a.user_id
            """;
        List<CompanyAnswer> answers = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    answers.add(new CompanyAnswer(rs.getString("company"), rs.getLong("user_id"),
                        rs.getObject("days_to_answer", Integer.class)));
                }
            }
        }
        return answers;
    }

    /** The positions the logged-in user applied for (archived ones too): what Discover compares titles with. */
    public List<String> findOwnPositions(long userId) throws SQLException {
        List<String> positions = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT position FROM job_applications WHERE user_id = ?")) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    positions.add(rs.getString("position"));
                }
            }
        }
        return positions;
    }
}
