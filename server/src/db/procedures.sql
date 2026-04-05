-- ============================================================
-- IAAPAS — Oracle Stored Procedures & Functions
-- ============================================================

-- ========================
-- PROCEDURE 1: SP_COMPUTE_PERFORMANCE_METRICS
-- Compute all analytics for a student-topic pair
-- ========================
CREATE OR REPLACE PROCEDURE SP_COMPUTE_PERFORMANCE_METRICS (
    p_student_id IN NUMBER,
    p_topic_id   IN NUMBER
)
IS
    v_total_attempts   NUMBER := 0;
    v_correct_attempts NUMBER := 0;
    v_avg_score        NUMBER(5,2) := 0;
    v_moving_avg_3     NUMBER(5,2) := 0;
    v_moving_avg_5     NUMBER(5,2) := 0;
    v_best_score       NUMBER(5,2) := 0;
    v_improvement_rate NUMBER(6,2) := 0;
    v_weak_flag        NUMBER(1) := 0;
    v_readiness_score  NUMBER(5,2) := 0;
    v_first_score      NUMBER(5,2) := 0;
    v_latest_score     NUMBER(5,2) := 0;
BEGIN
    -- (a) Total and correct attempts
    SELECT COUNT(*), NVL(SUM(CASE WHEN al.is_correct = 1 THEN 1 ELSE 0 END), 0)
    INTO v_total_attempts, v_correct_attempts
    FROM ATTEMPT_LOG al
    JOIN PRACTICE_SESSION ps ON al.session_id = ps.session_id
    WHERE al.student_id = p_student_id
      AND ps.topic_id = p_topic_id
      AND ps.completed_flag = 1;

    -- (b) Average score
    SELECT NVL(AVG(score_pct), 0)
    INTO v_avg_score
    FROM PRACTICE_SESSION
    WHERE student_id = p_student_id
      AND topic_id = p_topic_id
      AND completed_flag = 1;

    -- (c) Moving average (last 3 sessions)
    SELECT NVL(AVG(score_pct), 0) INTO v_moving_avg_3
    FROM (
        SELECT score_pct
        FROM PRACTICE_SESSION
        WHERE student_id = p_student_id AND topic_id = p_topic_id AND completed_flag = 1
        ORDER BY session_date DESC
        FETCH FIRST 3 ROWS ONLY
    );

    -- (d) Moving average (last 5 sessions)
    SELECT NVL(AVG(score_pct), 0) INTO v_moving_avg_5
    FROM (
        SELECT score_pct
        FROM PRACTICE_SESSION
        WHERE student_id = p_student_id AND topic_id = p_topic_id AND completed_flag = 1
        ORDER BY session_date DESC
        FETCH FIRST 5 ROWS ONLY
    );

    -- Best score
    SELECT NVL(MAX(score_pct), 0) INTO v_best_score
    FROM PRACTICE_SESSION
    WHERE student_id = p_student_id AND topic_id = p_topic_id AND completed_flag = 1;

    -- (e) Improvement rate: ((latest - earliest) / earliest) * 100
    BEGIN
        SELECT score_pct INTO v_first_score
        FROM (
            SELECT score_pct FROM PRACTICE_SESSION
            WHERE student_id = p_student_id AND topic_id = p_topic_id AND completed_flag = 1
            ORDER BY session_date ASC
            FETCH FIRST 1 ROW ONLY
        );

        SELECT score_pct INTO v_latest_score
        FROM (
            SELECT score_pct FROM PRACTICE_SESSION
            WHERE student_id = p_student_id AND topic_id = p_topic_id AND completed_flag = 1
            ORDER BY session_date DESC
            FETCH FIRST 1 ROW ONLY
        );

        IF v_first_score > 0 THEN
            v_improvement_rate := ROUND(((v_latest_score - v_first_score) / v_first_score) * 100, 2);
        ELSE
            v_improvement_rate := 0;
        END IF;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            v_improvement_rate := 0;
    END;

    -- (f) Weak flag
    IF v_avg_score < 50.0 THEN
        v_weak_flag := 1;
    ELSE
        v_weak_flag := 0;
    END IF;

    -- (g) Readiness score (weighted composite, capped at 100)
    v_readiness_score := ROUND(
        (0.4 * v_avg_score) +
        (0.3 * v_moving_avg_3) +
        (0.2 * v_best_score) +
        (0.1 * LEAST(v_improvement_rate + 100, 100)),
        2
    );
    v_readiness_score := LEAST(v_readiness_score, 100);
    v_readiness_score := GREATEST(v_readiness_score, 0);

    -- (h) Merge into PERFORMANCE_METRICS
    MERGE INTO PERFORMANCE_METRICS pm
    USING (SELECT p_student_id AS student_id, p_topic_id AS topic_id FROM DUAL) src
    ON (pm.student_id = src.student_id AND pm.topic_id = src.topic_id)
    WHEN MATCHED THEN
        UPDATE SET
            pm.total_attempts    = v_total_attempts,
            pm.correct_attempts  = v_correct_attempts,
            pm.avg_score         = v_avg_score,
            pm.moving_avg_3      = v_moving_avg_3,
            pm.moving_avg_5      = v_moving_avg_5,
            pm.best_score        = v_best_score,
            pm.improvement_rate  = v_improvement_rate,
            pm.weak_flag         = v_weak_flag,
            pm.readiness_score   = v_readiness_score,
            pm.last_computed_at  = SYSTIMESTAMP
    WHEN NOT MATCHED THEN
        INSERT (metric_id, student_id, topic_id, total_attempts, correct_attempts,
                avg_score, moving_avg_3, moving_avg_5, best_score, improvement_rate,
                weak_flag, readiness_score, last_computed_at)
        VALUES (SEQ_PERF_METRICS.NEXTVAL, p_student_id, p_topic_id, v_total_attempts,
                v_correct_attempts, v_avg_score, v_moving_avg_3, v_moving_avg_5,
                v_best_score, v_improvement_rate, v_weak_flag, v_readiness_score,
                SYSTIMESTAMP);

    COMMIT;
END;
/

-- ========================
-- PROCEDURE 2: SP_GET_ADAPTIVE_QUESTIONS
-- Return questions filtered by student ability + freshness
-- ========================
CREATE OR REPLACE PROCEDURE SP_GET_ADAPTIVE_QUESTIONS (
    p_student_id    IN  NUMBER,
    p_topic_id      IN  NUMBER,
    p_num_questions IN  NUMBER,
    p_cursor        OUT SYS_REFCURSOR
)
IS
    v_avg_score NUMBER(5,2) := -1;
    v_min_diff  NUMBER(1);
    v_max_diff  NUMBER(1);
BEGIN
    -- Get student's avg score for this topic
    BEGIN
        SELECT avg_score INTO v_avg_score
        FROM PERFORMANCE_METRICS
        WHERE student_id = p_student_id AND topic_id = p_topic_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            v_avg_score := -1; -- No history
    END;

    -- Determine difficulty band
    IF v_avg_score < 0 THEN
        v_min_diff := 1; v_max_diff := 3;  -- First time: introductory
    ELSIF v_avg_score < 40 THEN
        v_min_diff := 1; v_max_diff := 2;  -- Foundation
    ELSIF v_avg_score < 65 THEN
        v_min_diff := 2; v_max_diff := 3;  -- Consolidate
    ELSIF v_avg_score < 80 THEN
        v_min_diff := 3; v_max_diff := 4;  -- Challenge
    ELSE
        v_min_diff := 4; v_max_diff := 5;  -- Master
    END IF;

    -- Open cursor with adaptive selection
    OPEN p_cursor FOR
        SELECT question_id, question_text, option_a, option_b, option_c, option_d,
               difficulty_level, topic_id
        FROM QUESTION_BANK qb
        WHERE qb.topic_id = p_topic_id
          AND qb.is_active = 1
          AND qb.difficulty_level BETWEEN v_min_diff AND v_max_diff
          AND NOT EXISTS (
              SELECT 1 FROM ATTEMPT_LOG al
              JOIN PRACTICE_SESSION ps ON al.session_id = ps.session_id
              WHERE al.student_id = p_student_id
                AND al.question_id = qb.question_id
                AND ps.session_date > SYSDATE - 30
          )
        ORDER BY DBMS_RANDOM.VALUE
        FETCH FIRST p_num_questions ROWS ONLY;
END;
/

-- ========================
-- PROCEDURE 3: SP_GENERATE_LEADERBOARD
-- Ranked leaderboard by branch, year, optional subject
-- ========================
CREATE OR REPLACE PROCEDURE SP_GENERATE_LEADERBOARD (
    p_branch_id  IN  NUMBER,
    p_year_id    IN  NUMBER,
    p_subject_id IN  NUMBER,
    p_cursor     OUT SYS_REFCURSOR
)
IS
BEGIN
    OPEN p_cursor FOR
        SELECT
            s.student_id,
            s.full_name,
            s.roll_number,
            s.profile_pic_url,
            s.total_xp,
            ROUND(AVG(ps.score_pct), 2) AS avg_score,
            COUNT(DISTINCT ps.session_id) AS total_sessions,
            RANK() OVER (ORDER BY s.total_xp DESC) AS xp_rank,
            DENSE_RANK() OVER (ORDER BY AVG(ps.score_pct) DESC) AS score_rank
        FROM STUDENT s
        JOIN PRACTICE_SESSION ps ON s.student_id = ps.student_id
        JOIN TOPIC t ON ps.topic_id = t.topic_id
        JOIN SUBJECT sub ON t.subject_id = sub.subject_id
        WHERE s.branch_id = p_branch_id
          AND s.year_id = p_year_id
          AND (p_subject_id IS NULL OR sub.subject_id = p_subject_id)
          AND ps.completed_flag = 1
          AND s.is_active = 1
        GROUP BY s.student_id, s.full_name, s.roll_number, s.profile_pic_url, s.total_xp
        ORDER BY xp_rank ASC
        FETCH FIRST 100 ROWS ONLY;
END;
/

-- ========================
-- PROCEDURE 4: SP_WEAK_AREA_REPORT
-- Return topics where student is weak
-- ========================
CREATE OR REPLACE PROCEDURE SP_WEAK_AREA_REPORT (
    p_student_id IN  NUMBER,
    p_cursor     OUT SYS_REFCURSOR
)
IS
BEGIN
    OPEN p_cursor FOR
        SELECT
            t.topic_name,
            sub.subject_name,
            pm.avg_score,
            pm.moving_avg_3,
            pm.total_attempts,
            pm.weak_flag,
            pm.readiness_score,
            pm.improvement_rate
        FROM PERFORMANCE_METRICS pm
        JOIN TOPIC t ON pm.topic_id = t.topic_id
        JOIN SUBJECT sub ON t.subject_id = sub.subject_id
        WHERE pm.student_id = p_student_id
          AND pm.weak_flag = 1
        ORDER BY pm.avg_score ASC;
END;
/

-- ========================
-- FUNCTION 5: FN_READINESS_INDEX
-- Return readiness index (0-100) for a student-topic pair
-- ========================
CREATE OR REPLACE FUNCTION FN_READINESS_INDEX (
    p_student_id IN NUMBER,
    p_topic_id   IN NUMBER
) RETURN NUMBER
IS
    v_avg_score       NUMBER(5,2) := 0;
    v_moving_avg_3    NUMBER(5,2) := 0;
    v_best_score      NUMBER(5,2) := 0;
    v_improvement_rate NUMBER(6,2) := 0;
    v_readiness       NUMBER(5,2) := 0;
BEGIN
    SELECT NVL(avg_score, 0), NVL(moving_avg_3, 0),
           NVL(best_score, 0), NVL(improvement_rate, 0)
    INTO v_avg_score, v_moving_avg_3, v_best_score, v_improvement_rate
    FROM PERFORMANCE_METRICS
    WHERE student_id = p_student_id AND topic_id = p_topic_id;

    v_readiness := ROUND(
        (0.4 * v_avg_score) +
        (0.3 * v_moving_avg_3) +
        (0.2 * v_best_score) +
        (0.1 * LEAST(v_improvement_rate + 100, 100)),
        2
    );

    RETURN LEAST(GREATEST(v_readiness, 0), 100);
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RETURN 0;
END;
/

-- ========================
-- PROCEDURE 6: SP_SUBJECT_DIFFICULTY_ANALYTICS
-- Per-topic success rate for admin analytics
-- ========================
CREATE OR REPLACE PROCEDURE SP_SUBJECT_DIFFICULTY_ANALYTICS (
    p_subject_id IN  NUMBER,
    p_cursor     OUT SYS_REFCURSOR
)
IS
BEGIN
    OPEN p_cursor FOR
        SELECT
            t.topic_id,
            t.topic_name,
            COUNT(al.log_id) AS total_attempts,
            SUM(al.is_correct) AS correct_count,
            ROUND(SUM(al.is_correct) / NULLIF(COUNT(al.log_id), 0) * 100, 2) AS success_rate,
            ROUND(AVG(qb.difficulty_level), 2) AS avg_difficulty,
            ROUND(AVG(al.time_taken_sec), 2) AS avg_time_per_q,
            COUNT(DISTINCT al.student_id) AS unique_students
        FROM ATTEMPT_LOG al
        JOIN QUESTION_BANK qb ON al.question_id = qb.question_id
        JOIN TOPIC t ON qb.topic_id = t.topic_id
        WHERE t.subject_id = p_subject_id
        GROUP BY t.topic_id, t.topic_name
        ORDER BY success_rate ASC;
END;
/
