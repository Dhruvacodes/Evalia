-- ============================================================
-- IAAPAS TEST VALIDATION QUERIES
-- Run these in SQL Developer to verify seed + triggers work
-- ============================================================

-- 1. Verify seed counts
SELECT 'BRANCHES'        AS entity, COUNT(*) AS cnt FROM BRANCH      UNION ALL
SELECT 'ACADEMIC_YEARS', COUNT(*) FROM ACADEMIC_YEAR                  UNION ALL
SELECT 'ADMINS',         COUNT(*) FROM ADMIN                           UNION ALL
SELECT 'STUDENTS',       COUNT(*) FROM STUDENT                         UNION ALL
SELECT 'SUBJECTS',       COUNT(*) FROM SUBJECT                         UNION ALL
SELECT 'TOPICS',         COUNT(*) FROM TOPIC                           UNION ALL
SELECT 'QUESTIONS',      COUNT(*) FROM QUESTION_BANK
ORDER BY 1;
-- Expected: BRANCHES=5, YEARS=2, ADMINS=1, STUDENTS=2, SUBJECTS=3, TOPICS=10, QUESTIONS=45

-- 2. Verify each topic has at least 3 questions
SELECT t.topic_name, COUNT(q.question_id) AS q_count
FROM TOPIC t
LEFT JOIN QUESTION_BANK q ON t.topic_id = q.topic_id AND q.is_active = 1
GROUP BY t.topic_id, t.topic_name
HAVING COUNT(q.question_id) < 3
ORDER BY q_count;
-- Expected: 0 rows (all topics have 5+ questions)

-- 3. Verify sequences are past seeded IDs
SELECT 'SEQ_BRANCH' AS seq_name, SEQ_BRANCH.CURRVAL AS curr_val FROM DUAL         UNION ALL
SELECT 'SEQ_STUDENT',             SEQ_STUDENT.CURRVAL FROM DUAL                    UNION ALL
SELECT 'SEQ_QUESTION',            SEQ_QUESTION.CURRVAL FROM DUAL;
-- All values should be >= max inserted ID

-- 4. Verify admin password hash is valid bcrypt
SELECT admin_id, username, 
       SUBSTR(password_hash, 1, 7) AS hash_prefix,
       LENGTH(password_hash) AS hash_length
FROM ADMIN;
-- hash_prefix should be '$2b$12' and hash_length should be 60

-- 5. Verify student password hash
SELECT student_id, email,
       SUBSTR(password_hash, 1, 7) AS hash_prefix,
       LENGTH(password_hash) AS hash_length
FROM STUDENT;

-- 6. Test TRG_DAILY_ATTEMPT_LIMIT manually
-- First, insert a DAILY_ATTEMPT_LOG row with count = 10
INSERT INTO DAILY_ATTEMPT_LOG (dal_id, student_id, attempt_date, attempt_count)
VALUES (SEQ_DAILY_LOG.NEXTVAL, 1, TRUNC(SYSDATE), 10);
COMMIT;

-- Now try to insert a PRACTICE_SESSION — should raise ORA-20001
-- (Run this and expect an error)
INSERT INTO PRACTICE_SESSION (session_id, student_id, topic_id, num_questions, difficulty_mix, completed_flag)
VALUES (SEQ_SESSION.NEXTVAL, 1, 1, 5, 'ADAPTIVE', 0);
-- Expected: ORA-20001: Daily session limit of 10 reached.

-- Clean up test
ROLLBACK;
DELETE FROM DAILY_ATTEMPT_LOG WHERE student_id = 1 AND attempt_date = TRUNC(SYSDATE);
COMMIT;

-- 7. Test SP_GET_ADAPTIVE_QUESTIONS
DECLARE
  v_cursor SYS_REFCURSOR;
  v_qid NUMBER;
  v_text VARCHAR2(500);
  v_diff NUMBER;
BEGIN
  SP_GET_ADAPTIVE_QUESTIONS(1, 1, 5, v_cursor);
  LOOP
    FETCH v_cursor INTO v_qid, v_text, v_diff;
    EXIT WHEN v_cursor%NOTFOUND;
    DBMS_OUTPUT.PUT_LINE('Q' || v_qid || ' [Diff:' || v_diff || '] ' || SUBSTR(v_text, 1, 50));
  END LOOP;
  CLOSE v_cursor;
END;
/
-- Expected: 5 questions printed

-- 8. Verify question difficulty distribution
SELECT difficulty_level, COUNT(*) AS count,
       ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS pct
FROM QUESTION_BANK
GROUP BY difficulty_level
ORDER BY difficulty_level;
