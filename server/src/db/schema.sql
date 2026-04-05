-- ============================================================
-- IAAPAS — Oracle Database Schema (DDL)
-- Intelligent Adaptive Academic Practice & Performance Analytics
-- ============================================================

-- ========================
-- SEQUENCES
-- ========================
CREATE SEQUENCE SEQ_BRANCH       START WITH 1 INCREMENT BY 1 CACHE 20;
CREATE SEQUENCE SEQ_ACADEMIC_YEAR START WITH 1 INCREMENT BY 1 CACHE 20;
CREATE SEQUENCE SEQ_ADMIN        START WITH 1 INCREMENT BY 1 CACHE 20;
CREATE SEQUENCE SEQ_STUDENT      START WITH 1 INCREMENT BY 1 CACHE 20;
CREATE SEQUENCE SEQ_SUBJECT      START WITH 1 INCREMENT BY 1 CACHE 20;
CREATE SEQUENCE SEQ_TOPIC        START WITH 1 INCREMENT BY 1 CACHE 20;
CREATE SEQUENCE SEQ_QUESTION     START WITH 1 INCREMENT BY 1 CACHE 20;
CREATE SEQUENCE SEQ_SESSION      START WITH 1 INCREMENT BY 1 CACHE 20;
CREATE SEQUENCE SEQ_ATTEMPT_LOG  START WITH 1 INCREMENT BY 1 CACHE 20;
CREATE SEQUENCE SEQ_PERF_METRICS START WITH 1 INCREMENT BY 1 CACHE 20;
CREATE SEQUENCE SEQ_DAILY_LOG    START WITH 1 INCREMENT BY 1 CACHE 20;

-- ========================
-- TABLE: BRANCH
-- ========================
CREATE TABLE BRANCH (
    branch_id    NUMBER          DEFAULT SEQ_BRANCH.NEXTVAL PRIMARY KEY,
    branch_code  VARCHAR2(10)    NOT NULL UNIQUE,
    branch_name  VARCHAR2(100)   NOT NULL,
    description  CLOB,
    is_active    NUMBER(1)       DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at   TIMESTAMP       DEFAULT SYSTIMESTAMP
);

-- ========================
-- TABLE: ACADEMIC_YEAR
-- ========================
CREATE TABLE ACADEMIC_YEAR (
    year_id      NUMBER          DEFAULT SEQ_ACADEMIC_YEAR.NEXTVAL PRIMARY KEY,
    year_label   VARCHAR2(20)    NOT NULL,
    semester     NUMBER(1)       CHECK (semester IN (1, 2)),
    start_date   DATE            NOT NULL,
    end_date     DATE            NOT NULL,
    is_current   NUMBER(1)       DEFAULT 0 CHECK (is_current IN (0, 1)),
    created_at   TIMESTAMP       DEFAULT SYSTIMESTAMP,
    CONSTRAINT chk_year_dates CHECK (end_date > start_date)
);

-- ========================
-- TABLE: ADMIN
-- ========================
CREATE TABLE ADMIN (
    admin_id       NUMBER          DEFAULT SEQ_ADMIN.NEXTVAL PRIMARY KEY,
    username       VARCHAR2(50)    NOT NULL UNIQUE,
    email          VARCHAR2(120)   NOT NULL UNIQUE,
    full_name      VARCHAR2(150)   NOT NULL,
    password_hash  VARCHAR2(255)   NOT NULL,
    role           VARCHAR2(20)    DEFAULT 'ADMIN' CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER')),
    is_active      NUMBER(1)       DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at     TIMESTAMP       DEFAULT SYSTIMESTAMP,
    last_login_at  TIMESTAMP
);

-- ========================
-- TABLE: STUDENT
-- ========================
CREATE TABLE STUDENT (
    student_id       NUMBER          DEFAULT SEQ_STUDENT.NEXTVAL PRIMARY KEY,
    roll_number      VARCHAR2(20)    NOT NULL UNIQUE,
    email            VARCHAR2(120)   NOT NULL UNIQUE,
    full_name        VARCHAR2(150)   NOT NULL,
    password_hash    VARCHAR2(255)   NOT NULL,
    branch_id        NUMBER          NOT NULL REFERENCES BRANCH(branch_id),
    year_id          NUMBER          NOT NULL REFERENCES ACADEMIC_YEAR(year_id),
    phone            VARCHAR2(15),
    gender           VARCHAR2(10)    CHECK (gender IN ('MALE', 'FEMALE', 'OTHER')),
    profile_pic_url  VARCHAR2(500),
    total_xp         NUMBER          DEFAULT 0,
    streak_days      NUMBER          DEFAULT 0,
    last_streak_date DATE,
    is_active        NUMBER(1)       DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at       TIMESTAMP       DEFAULT SYSTIMESTAMP,
    last_login_at    TIMESTAMP,
    CONSTRAINT chk_roll_format CHECK (REGEXP_LIKE(roll_number, '^[A-Z0-9]+$'))
);

-- ========================
-- TABLE: SUBJECT
-- ========================
CREATE TABLE SUBJECT (
    subject_id     NUMBER          DEFAULT SEQ_SUBJECT.NEXTVAL PRIMARY KEY,
    subject_code   VARCHAR2(20)    NOT NULL UNIQUE,
    subject_name   VARCHAR2(150)   NOT NULL,
    branch_id      NUMBER          NOT NULL REFERENCES BRANCH(branch_id),
    year_id        NUMBER          NOT NULL REFERENCES ACADEMIC_YEAR(year_id),
    credits        NUMBER(2,1),
    description    CLOB,
    thumbnail_url  VARCHAR2(500),
    is_active      NUMBER(1)       DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at     TIMESTAMP       DEFAULT SYSTIMESTAMP,
    created_by     NUMBER          REFERENCES ADMIN(admin_id)
);

-- ========================
-- TABLE: TOPIC
-- ========================
CREATE TABLE TOPIC (
    topic_id        NUMBER          DEFAULT SEQ_TOPIC.NEXTVAL PRIMARY KEY,
    topic_name      VARCHAR2(200)   NOT NULL,
    subject_id      NUMBER          NOT NULL REFERENCES SUBJECT(subject_id) ON DELETE CASCADE,
    weightage       NUMBER(5,2)     DEFAULT 1.0,
    order_sequence  NUMBER          DEFAULT 1,
    description     CLOB,
    is_active       NUMBER(1)       DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at      TIMESTAMP       DEFAULT SYSTIMESTAMP
);

-- ========================
-- TABLE: QUESTION_BANK
-- ========================
CREATE TABLE QUESTION_BANK (
    question_id      NUMBER         DEFAULT SEQ_QUESTION.NEXTVAL PRIMARY KEY,
    topic_id         NUMBER         NOT NULL REFERENCES TOPIC(topic_id),
    question_text    CLOB           NOT NULL,
    option_a         VARCHAR2(500)  NOT NULL,
    option_b         VARCHAR2(500)  NOT NULL,
    option_c         VARCHAR2(500)  NOT NULL,
    option_d         VARCHAR2(500)  NOT NULL,
    correct_option   CHAR(1)        NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
    difficulty_level NUMBER(1)      NOT NULL CHECK (difficulty_level BETWEEN 1 AND 5),
    explanation      CLOB,
    tags             VARCHAR2(500),
    times_attempted  NUMBER         DEFAULT 0,
    times_correct    NUMBER         DEFAULT 0,
    is_active        NUMBER(1)      DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at       TIMESTAMP      DEFAULT SYSTIMESTAMP,
    created_by       NUMBER         REFERENCES ADMIN(admin_id)
);

-- ========================
-- TABLE: PRACTICE_SESSION
-- ========================
CREATE TABLE PRACTICE_SESSION (
    session_id       NUMBER         DEFAULT SEQ_SESSION.NEXTVAL PRIMARY KEY,
    student_id       NUMBER         NOT NULL REFERENCES STUDENT(student_id),
    topic_id         NUMBER         NOT NULL REFERENCES TOPIC(topic_id),
    session_date     TIMESTAMP      DEFAULT SYSTIMESTAMP,
    num_questions    NUMBER         NOT NULL,
    correct_count    NUMBER         DEFAULT 0,
    score_pct        NUMBER(5,2)    DEFAULT 0,
    duration_seconds NUMBER         DEFAULT 0,
    readiness_index  NUMBER(5,2)    DEFAULT 0,
    difficulty_mix   VARCHAR2(20),
    completed_flag   NUMBER(1)      DEFAULT 0 CHECK (completed_flag IN (0, 1)),
    xp_earned        NUMBER         DEFAULT 0
);

-- ========================
-- TABLE: ATTEMPT_LOG
-- ========================
CREATE TABLE ATTEMPT_LOG (
    log_id           NUMBER         DEFAULT SEQ_ATTEMPT_LOG.NEXTVAL PRIMARY KEY,
    session_id       NUMBER         NOT NULL REFERENCES PRACTICE_SESSION(session_id),
    student_id       NUMBER         NOT NULL REFERENCES STUDENT(student_id),
    question_id      NUMBER         NOT NULL REFERENCES QUESTION_BANK(question_id),
    selected_option  CHAR(1)        CHECK (selected_option IN ('A', 'B', 'C', 'D')),
    is_correct       NUMBER(1)      DEFAULT 0 CHECK (is_correct IN (0, 1)),
    time_taken_sec   NUMBER         DEFAULT 0,
    attempted_at     TIMESTAMP      DEFAULT SYSTIMESTAMP,
    skipped_flag     NUMBER(1)      DEFAULT 0 CHECK (skipped_flag IN (0, 1))
);

-- ========================
-- TABLE: PERFORMANCE_METRICS
-- ========================
CREATE TABLE PERFORMANCE_METRICS (
    metric_id         NUMBER         DEFAULT SEQ_PERF_METRICS.NEXTVAL PRIMARY KEY,
    student_id        NUMBER         NOT NULL REFERENCES STUDENT(student_id),
    topic_id          NUMBER         NOT NULL REFERENCES TOPIC(topic_id),
    total_attempts    NUMBER         DEFAULT 0,
    correct_attempts  NUMBER         DEFAULT 0,
    avg_score         NUMBER(5,2)    DEFAULT 0,
    moving_avg_3      NUMBER(5,2)    DEFAULT 0,
    moving_avg_5      NUMBER(5,2)    DEFAULT 0,
    best_score        NUMBER(5,2)    DEFAULT 0,
    improvement_rate  NUMBER(6,2)    DEFAULT 0,
    weak_flag         NUMBER(1)      DEFAULT 0 CHECK (weak_flag IN (0, 1)),
    readiness_score   NUMBER(5,2)    DEFAULT 0,
    last_computed_at  TIMESTAMP      DEFAULT SYSTIMESTAMP,
    CONSTRAINT uq_student_topic UNIQUE (student_id, topic_id)
);

-- ========================
-- TABLE: DAILY_ATTEMPT_LOG
-- ========================
CREATE TABLE DAILY_ATTEMPT_LOG (
    dal_id         NUMBER         DEFAULT SEQ_DAILY_LOG.NEXTVAL PRIMARY KEY,
    student_id     NUMBER         NOT NULL REFERENCES STUDENT(student_id),
    attempt_date   DATE           NOT NULL,
    attempt_count  NUMBER         DEFAULT 0,
    CONSTRAINT uq_student_date UNIQUE (student_id, attempt_date)
);

-- ========================
-- INDEXES
-- ========================
CREATE INDEX IDX_STUDENT_BRANCH       ON STUDENT(branch_id);
CREATE INDEX IDX_STUDENT_YEAR         ON STUDENT(year_id);
CREATE INDEX IDX_SUBJECT_BRANCH_YEAR  ON SUBJECT(branch_id, year_id);
CREATE INDEX IDX_TOPIC_SUBJECT        ON TOPIC(subject_id);
CREATE INDEX IDX_QUESTION_TOPIC       ON QUESTION_BANK(topic_id);
CREATE INDEX IDX_QUESTION_DIFFICULTY  ON QUESTION_BANK(topic_id, difficulty_level);
CREATE INDEX IDX_SESSION_STUDENT      ON PRACTICE_SESSION(student_id, session_date);
CREATE INDEX IDX_ATTEMPT_SESSION      ON ATTEMPT_LOG(session_id);
CREATE INDEX IDX_ATTEMPT_STUDENT_Q    ON ATTEMPT_LOG(student_id, question_id);
CREATE INDEX IDX_PERF_STUDENT         ON PERFORMANCE_METRICS(student_id);
CREATE INDEX IDX_DAILY_STUDENT_DATE   ON DAILY_ATTEMPT_LOG(student_id, attempt_date);
