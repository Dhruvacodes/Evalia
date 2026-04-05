const { initPool, executeQuery, closePool } = require('./src/db/connection');

async function run() {
  try {
    await initPool();
    console.log("Connected to DB.");

    console.log("Testing Dashboard...");
    const dashRow = await executeQuery(`SELECT * FROM (
        SELECT
            s.student_id, s.full_name, s.roll_number, b.branch_name, ay.year_label,
            s.total_xp, s.streak_days, COUNT(DISTINCT ps.session_id) AS total_sessions,
            ROUND(NVL(AVG(ps.score_pct), 0), 2) AS avg_overall_score,
            COUNT(DISTINCT ps.topic_id) AS topics_practiced,
            NVL(wk.weak_topic_count, 0) AS weak_topic_count,
            MAX(ps.session_date) AS last_session_date
        FROM STUDENT s
        JOIN BRANCH b ON s.branch_id = b.branch_id
        JOIN ACADEMIC_YEAR ay ON s.year_id = ay.year_id
        LEFT JOIN PRACTICE_SESSION ps ON s.student_id = ps.student_id AND ps.completed_flag = 1
        LEFT JOIN (
            SELECT student_id, COUNT(*) AS weak_topic_count FROM PERFORMANCE_METRICS WHERE weak_flag = 1 GROUP BY student_id
        ) wk ON s.student_id = wk.student_id
        WHERE s.is_active = 1
        GROUP BY s.student_id, s.full_name, s.roll_number, b.branch_name, ay.year_label, s.total_xp, s.streak_days, wk.weak_topic_count
      ) WHERE student_id = :id`, { id: 1 });
    console.log("Dashboard OK.", dashRow.length);

    console.log("Testing Moving Avg...");
    const maRow = await executeQuery(`SELECT * FROM (
        SELECT session_id, student_id, topic_id, session_date, score_pct,
               ROUND(AVG(score_pct) OVER (PARTITION BY student_id, topic_id ORDER BY session_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS ma_3,
               ROUND(AVG(score_pct) OVER (PARTITION BY student_id, topic_id ORDER BY session_date ROWS BETWEEN 4 PRECEDING AND CURRENT ROW), 2) AS ma_5,
               ROW_NUMBER() OVER (PARTITION BY student_id, topic_id ORDER BY session_date) AS attempt_number
        FROM PRACTICE_SESSION WHERE completed_flag = 1
      ) WHERE student_id = :id ORDER BY topic_id, session_date`, { id: 1 });
    console.log("MA OK.", maRow.length);

  } catch (err) {
    console.error("SQL_ERROR_TRACE:", err);
  } finally {
    await closePool();
  }
}
run();
