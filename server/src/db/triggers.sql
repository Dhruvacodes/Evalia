-- ============================================================
-- IAAPAS — Oracle Triggers
-- ============================================================

-- ========================
-- TRIGGER 1: TRG_DAILY_ATTEMPT_LIMIT
-- Prevent > 10 sessions per student per day
-- ========================
CREATE OR REPLACE TRIGGER TRG_DAILY_ATTEMPT_LIMIT
BEFORE INSERT ON PRACTICE_SESSION
FOR EACH ROW
DECLARE
    v_count NUMBER;
BEGIN
    -- Check if daily log record exists
    SELECT NVL(MAX(attempt_count), -1)
    INTO v_count
    FROM DAILY_ATTEMPT_LOG
    WHERE student_id = :NEW.student_id
      AND attempt_date = TRUNC(SYSDATE);

    IF v_count >= 10 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Daily session limit of 10 reached. Try again tomorrow.');
    ELSIF v_count >= 0 THEN
        -- Record exists, increment
        UPDATE DAILY_ATTEMPT_LOG
        SET attempt_count = attempt_count + 1
        WHERE student_id = :NEW.student_id
          AND attempt_date = TRUNC(SYSDATE);
    ELSE
        -- No record, insert new
        INSERT INTO DAILY_ATTEMPT_LOG (dal_id, student_id, attempt_date, attempt_count)
        VALUES (SEQ_DAILY_LOG.NEXTVAL, :NEW.student_id, TRUNC(SYSDATE), 1);
    END IF;
END;
/

-- ========================
-- TRIGGER 2: TRG_UPDATE_QUESTION_STATS
-- Update question attempt/correct counts after each answer
-- ========================
CREATE OR REPLACE TRIGGER TRG_UPDATE_QUESTION_STATS
AFTER INSERT ON ATTEMPT_LOG
FOR EACH ROW
BEGIN
    UPDATE QUESTION_BANK
    SET times_attempted = times_attempted + 1,
        times_correct   = times_correct + CASE WHEN :NEW.is_correct = 1 THEN 1 ELSE 0 END
    WHERE question_id = :NEW.question_id;
END;
/

-- ========================
-- TRIGGER 3: TRG_UPDATE_SESSION_SCORE
-- Compute score and XP when session is marked complete
-- ========================
CREATE OR REPLACE TRIGGER TRG_UPDATE_SESSION_SCORE
BEFORE UPDATE ON PRACTICE_SESSION
FOR EACH ROW
WHEN (NEW.completed_flag = 1 AND OLD.completed_flag = 0)
DECLARE
    v_xp NUMBER;
BEGIN
    -- Compute score percentage
    IF :NEW.num_questions > 0 THEN
        :NEW.score_pct := ROUND((:NEW.correct_count / :NEW.num_questions) * 100, 2);
    ELSE
        :NEW.score_pct := 0;
    END IF;

    -- Compute XP based on score
    IF :NEW.score_pct >= 90 THEN
        v_xp := :NEW.num_questions * 10;
    ELSIF :NEW.score_pct >= 70 THEN
        v_xp := :NEW.num_questions * 7;
    ELSIF :NEW.score_pct >= 50 THEN
        v_xp := :NEW.num_questions * 5;
    ELSE
        v_xp := :NEW.num_questions * 2;
    END IF;

    :NEW.xp_earned := v_xp;

    -- Update student total XP
    UPDATE STUDENT
    SET total_xp = total_xp + v_xp
    WHERE student_id = :NEW.student_id;
END;
/

-- ========================
-- TRIGGER 4: TRG_ENSURE_ONE_CURRENT_YEAR
-- Only one academic year can be current
-- ========================
CREATE OR REPLACE TRIGGER TRG_ENSURE_ONE_CURRENT_YEAR
BEFORE INSERT OR UPDATE ON ACADEMIC_YEAR
FOR EACH ROW
WHEN (NEW.is_current = 1)
BEGIN
    -- Set all other years to not current
    UPDATE ACADEMIC_YEAR
    SET is_current = 0
    WHERE is_current = 1
      AND year_id != :NEW.year_id;
END;
/

-- ========================
-- TRIGGER 5: TRG_STREAK_UPDATE
-- Update student streak on login
-- ========================
CREATE OR REPLACE TRIGGER TRG_STREAK_UPDATE
BEFORE UPDATE OF last_login_at ON STUDENT
FOR EACH ROW
BEGIN
    IF :OLD.last_streak_date = TRUNC(SYSDATE) THEN
        -- Already logged in today, no change
        NULL;
    ELSIF NVL(:OLD.last_streak_date, TRUNC(SYSDATE) - 2) = TRUNC(SYSDATE) - 1 THEN
        -- Consecutive day, increment streak
        :NEW.streak_days := NVL(:OLD.streak_days, 0) + 1;
        :NEW.last_streak_date := TRUNC(SYSDATE);
    ELSE
        -- Streak broken or first login, reset to 1
        :NEW.streak_days := 1;
        :NEW.last_streak_date := TRUNC(SYSDATE);
    END IF;
END;
/
