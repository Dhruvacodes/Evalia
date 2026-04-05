-- ============================================================
-- IAAPAS — Oracle Analytical Views
-- ============================================================

-- ========================
-- VIEW 1: V_STUDENT_DASHBOARD
-- Aggregated student overview for dashboard page
-- ========================
CREATE OR REPLACE VIEW V_STUDENT_DASHBOARD AS
SELECT
    s.student_id,
    s.full_name,
    s.roll_number,
    b.branch_name,
    ay.year_label,
    s.total_xp,
    s.streak_days,
    COUNT(DISTINCT ps.session_id) AS total_sessions,
    ROUND(NVL(AVG(ps.score_pct), 0), 2) AS avg_overall_score,
    COUNT(DISTINCT ps.topic_id) AS topics_practiced,
    NVL(wk.weak_topic_count, 0) AS weak_topic_count,
    MAX(ps.session_date) AS last_session_date
FROM STUDENT s
JOIN BRANCH b ON s.branch_id = b.branch_id
JOIN ACADEMIC_YEAR ay ON s.year_id = ay.year_id
LEFT JOIN PRACTICE_SESSION ps ON s.student_id = ps.student_id AND ps.completed_flag = 1
LEFT JOIN (
    SELECT student_id, COUNT(*) AS weak_topic_count
    FROM PERFORMANCE_METRICS
    WHERE weak_flag = 1
    GROUP BY student_id
) wk ON s.student_id = wk.student_id
WHERE s.is_active = 1
GROUP BY s.student_id, s.full_name, s.roll_number, b.branch_name,
         ay.year_label, s.total_xp, s.streak_days, wk.weak_topic_count;

-- ========================
-- VIEW 2: V_TOPIC_PERFORMANCE_SUMMARY
-- Student performance per topic with improvement labels
-- ========================
CREATE OR REPLACE VIEW V_TOPIC_PERFORMANCE_SUMMARY AS
SELECT
    pm.student_id,
    pm.topic_id,
    t.topic_name,
    sub.subject_name,
    pm.total_attempts AS sessions_count,
    pm.avg_score,
    pm.best_score,
    NVL(latest.latest_score, 0) AS latest_score,
    pm.moving_avg_3,
    pm.moving_avg_5,
    pm.weak_flag,
    pm.readiness_score,
    CASE
        WHEN pm.improvement_rate > 5  THEN 'IMPROVING'
        WHEN pm.improvement_rate < -5 THEN 'DECLINING'
        ELSE 'STABLE'
    END AS improvement_label
FROM PERFORMANCE_METRICS pm
JOIN TOPIC t ON pm.topic_id = t.topic_id
JOIN SUBJECT sub ON t.subject_id = sub.subject_id
LEFT JOIN (
    SELECT student_id, topic_id, score_pct AS latest_score
    FROM (
        SELECT student_id, topic_id, score_pct,
               ROW_NUMBER() OVER (PARTITION BY student_id, topic_id ORDER BY session_date DESC) AS rn
        FROM PRACTICE_SESSION
        WHERE completed_flag = 1
    )
    WHERE rn = 1
) latest ON pm.student_id = latest.student_id AND pm.topic_id = latest.topic_id;

-- ========================
-- VIEW 3: V_QUESTION_ANALYTICS
-- Question statistics with actual difficulty assessment
-- ========================
CREATE OR REPLACE VIEW V_QUESTION_ANALYTICS AS
SELECT
    qb.question_id,
    t.topic_name,
    sub.subject_name,
    qb.difficulty_level,
    CASE qb.difficulty_level
        WHEN 1 THEN 'Very Easy'
        WHEN 2 THEN 'Easy'
        WHEN 3 THEN 'Medium'
        WHEN 4 THEN 'Hard'
        WHEN 5 THEN 'Expert'
    END AS difficulty_label,
    qb.times_attempted,
    qb.times_correct,
    ROUND(qb.times_correct / NULLIF(qb.times_attempted, 0) * 100, 2) AS success_rate,
    CASE
        WHEN ROUND(qb.times_correct / NULLIF(qb.times_attempted, 0) * 100, 2) > 80 THEN 'EASY'
        WHEN ROUND(qb.times_correct / NULLIF(qb.times_attempted, 0) * 100, 2) BETWEEN 50 AND 80 THEN 'MEDIUM'
        WHEN ROUND(qb.times_correct / NULLIF(qb.times_attempted, 0) * 100, 2) BETWEEN 30 AND 50 THEN 'HARD'
        ELSE 'VERY HARD'
    END AS difficulty_actual
FROM QUESTION_BANK qb
JOIN TOPIC t ON qb.topic_id = t.topic_id
JOIN SUBJECT sub ON t.subject_id = sub.subject_id
WHERE qb.is_active = 1;

-- ========================
-- VIEW 4: V_MOVING_AVERAGE_SESSIONS
-- Pre-computed moving averages using analytic functions
-- ========================
CREATE OR REPLACE VIEW V_MOVING_AVERAGE_SESSIONS AS
SELECT
    session_id,
    student_id,
    topic_id,
    session_date,
    score_pct,
    ROUND(AVG(score_pct) OVER (
        PARTITION BY student_id, topic_id
        ORDER BY session_date
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
    ), 2) AS ma_3,
    ROUND(AVG(score_pct) OVER (
        PARTITION BY student_id, topic_id
        ORDER BY session_date
        ROWS BETWEEN 4 PRECEDING AND CURRENT ROW
    ), 2) AS ma_5,
    ROW_NUMBER() OVER (
        PARTITION BY student_id, topic_id
        ORDER BY session_date
    ) AS attempt_number
FROM PRACTICE_SESSION
WHERE completed_flag = 1;
