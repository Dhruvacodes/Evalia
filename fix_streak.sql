CREATE OR REPLACE TRIGGER TRG_STREAK_UPDATE
BEFORE UPDATE OF last_login_at ON STUDENT
FOR EACH ROW
BEGIN
    IF :OLD.last_streak_date = TRUNC(SYSDATE) THEN
        NULL;
    ELSIF NVL(:OLD.last_streak_date, TRUNC(SYSDATE) - 2) = TRUNC(SYSDATE) - 1 THEN
        :NEW.streak_days := NVL(:OLD.streak_days, 0) + 1;
        :NEW.last_streak_date := TRUNC(SYSDATE);
    ELSE
        :NEW.streak_days := 1;
        :NEW.last_streak_date := TRUNC(SYSDATE);
    END IF;
END;
/
EXIT;
