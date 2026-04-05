/**
 * IAAPAS — Student Routes
 * Profile, dashboard, practice sessions, and analytics endpoints.
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import oracledb from 'oracledb';
import { executeQuery, executeDML, callRefCursor, executeStoredProcedure } from '../db/connection';
import { authenticate, requireStudent, validate } from '../middleware/auth';

const router = Router();

// All routes require student auth
router.use(authenticate, requireStudent);

// ================================================================
// PROFILE
// ================================================================

/** GET /api/students/profile */
router.get('/profile', async (req: Request, res: Response) => {
  try {
    const rows = await executeQuery(
      `SELECT s.student_id, s.roll_number, s.email, s.full_name, s.phone, s.gender,
              s.profile_pic_url, s.total_xp, s.streak_days, s.created_at, s.last_login_at,
              b.branch_name, b.branch_code, ay.year_label, ay.semester
       FROM STUDENT s
       JOIN BRANCH b ON s.branch_id = b.branch_id
       JOIN ACADEMIC_YEAR ay ON s.year_id = ay.year_id
       WHERE s.student_id = :id`, { id: req.user!.id }
    );
    if (rows.length === 0) { res.status(404).json({ error: { message: 'Student not found' } }); return; }
    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** PATCH /api/students/profile */
router.patch('/profile', validate(z.object({
  fullName: z.string().min(2).optional(),
  phone: z.string().optional(),
  profilePicUrl: z.string().url().optional(),
})), async (req: Request, res: Response) => {
  try {
    const { fullName, phone, profilePicUrl } = req.body;
    const updates: string[] = [];
    const binds: any = { id: req.user!.id };

    if (fullName) { updates.push('full_name = :fullName'); binds.fullName = fullName; }
    if (phone !== undefined) { updates.push('phone = :phone'); binds.phone = phone; }
    if (profilePicUrl !== undefined) { updates.push('profile_pic_url = :profilePicUrl'); binds.profilePicUrl = profilePicUrl; }

    if (updates.length === 0) { res.status(400).json({ error: { message: 'No fields to update' } }); return; }

    await executeDML(`UPDATE STUDENT SET ${updates.join(', ')} WHERE student_id = :id`, binds);
    res.json({ message: 'Profile updated' });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** GET /api/students/dashboard */
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const studentId = req.user!.id;

    // Dashboard view
    const dashboard = await executeQuery(
      `SELECT * FROM (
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
      ) WHERE student_id = :id`, { id: studentId }
    );

    // Recent 5 sessions
    const recentSessions = await executeQuery(
      `SELECT ps.session_id, ps.score_pct, ps.xp_earned, ps.session_date, ps.num_questions,
              ps.correct_count, t.topic_name, sub.subject_name
       FROM PRACTICE_SESSION ps
       JOIN TOPIC t ON ps.topic_id = t.topic_id
       JOIN SUBJECT sub ON t.subject_id = sub.subject_id
       WHERE ps.student_id = :id AND ps.completed_flag = 1
       ORDER BY ps.session_date DESC FETCH FIRST 5 ROWS ONLY`, { id: studentId }
    );

    // Top 3 weak areas
    const weakAreas = await executeQuery(
      `SELECT t.topic_name, sub.subject_name, pm.avg_score, pm.readiness_score
       FROM PERFORMANCE_METRICS pm
       JOIN TOPIC t ON pm.topic_id = t.topic_id
       JOIN SUBJECT sub ON t.subject_id = sub.subject_id
       WHERE pm.student_id = :id AND pm.weak_flag = 1
       ORDER BY pm.avg_score ASC FETCH FIRST 3 ROWS ONLY`, { id: studentId }
    );

    // Subject avg scores for bar chart
    const subjectScores = await executeQuery(
      `SELECT sub.subject_name, ROUND(AVG(ps.score_pct), 2) AS avg_score
       FROM PRACTICE_SESSION ps
       JOIN TOPIC t ON ps.topic_id = t.topic_id
       JOIN SUBJECT sub ON t.subject_id = sub.subject_id
       WHERE ps.student_id = :id AND ps.completed_flag = 1
       GROUP BY sub.subject_name ORDER BY avg_score DESC`, { id: studentId }
    );

    res.json({
      overview: dashboard[0] || null,
      recentSessions,
      weakAreas,
      subjectScores,
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// ================================================================
// PRACTICE SESSIONS
// ================================================================

import { sessionController } from '../controllers/sessionController';

/** POST /api/students/sessions/start */
router.post('/sessions/start', sessionController.startSession);

/** POST /api/students/sessions/:sessionId/answer */
router.post('/sessions/:sessionId/answer', sessionController.submitAnswer);

/** POST /api/students/sessions/:sessionId/complete */
router.post('/sessions/:sessionId/complete', sessionController.completeSession);

/** GET /api/students/sessions/history */
router.get('/sessions/history', async (req: Request, res: Response) => {
  try {
    const studentId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
    const offset = (page - 1) * limit;

    let where = 'ps.student_id = :id AND ps.completed_flag = 1';
    const binds: any = { id: studentId };

    if (req.query.topicId) { where += ' AND ps.topic_id = :topicId'; binds.topicId = parseInt(req.query.topicId as string); }
    if (req.query.subjectId) { where += ' AND sub.subject_id = :subjectId'; binds.subjectId = parseInt(req.query.subjectId as string); }

    const countResult = await executeQuery<any>(
      `SELECT COUNT(*) AS cnt FROM PRACTICE_SESSION ps
       JOIN TOPIC t ON ps.topic_id = t.topic_id
       JOIN SUBJECT sub ON t.subject_id = sub.subject_id WHERE ${where}`, binds
    );
    const total = countResult[0]?.cnt || 0;

    const rows = await executeQuery(
      `SELECT ps.session_id, ps.session_date, ps.score_pct, ps.xp_earned, ps.num_questions,
              ps.correct_count, ps.duration_seconds, t.topic_name, sub.subject_name
       FROM PRACTICE_SESSION ps
       JOIN TOPIC t ON ps.topic_id = t.topic_id
       JOIN SUBJECT sub ON t.subject_id = sub.subject_id
       WHERE ${where} ORDER BY ps.session_date DESC
       OFFSET :off ROWS FETCH NEXT :lim ROWS ONLY`,
      { ...binds, off: offset, lim: limit }
    );

    res.json({ data: rows, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// ================================================================
// ANALYTICS
// ================================================================

/** GET /api/students/analytics/overview */
router.get('/analytics/overview', async (req: Request, res: Response) => {
  try {
    const id = req.user!.id;
    const overview = await executeQuery(
      `SELECT
         ROUND(NVL(AVG(ps.score_pct), 0), 2) AS avg_score,
         COUNT(DISTINCT ps.session_id) AS total_sessions,
         NVL(SUM(ps.xp_earned), 0) AS total_xp,
         COUNT(DISTINCT ps.topic_id) AS topics_practiced,
         NVL((SELECT COUNT(*) FROM PERFORMANCE_METRICS WHERE student_id = :id AND readiness_score >= 80), 0) AS topics_mastered,
         NVL((SELECT COUNT(*) FROM PERFORMANCE_METRICS WHERE student_id = :id AND weak_flag = 1), 0) AS weak_count
       FROM PRACTICE_SESSION ps WHERE ps.student_id = :id AND ps.completed_flag = 1`, { id }
    );
    res.json(overview[0]);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** GET /api/students/analytics/topics */
router.get('/analytics/topics', async (req: Request, res: Response) => {
  try {
    const sql = `
      SELECT * FROM (
        SELECT pm.student_id, pm.topic_id, t.topic_name, sub.subject_name,
               pm.total_attempts AS sessions_count, pm.avg_score, pm.best_score,
               NVL(latest.latest_score, 0) AS latest_score, pm.moving_avg_3, pm.moving_avg_5,
               pm.weak_flag, pm.readiness_score,
               CASE WHEN pm.improvement_rate > 5 THEN 'IMPROVING' WHEN pm.improvement_rate < -5 THEN 'DECLINING' ELSE 'STABLE' END AS improvement_label
        FROM PERFORMANCE_METRICS pm JOIN TOPIC t ON pm.topic_id = t.topic_id JOIN SUBJECT sub ON t.subject_id = sub.subject_id
        LEFT JOIN (
            SELECT student_id, topic_id, score_pct AS latest_score FROM (
                SELECT student_id, topic_id, score_pct, ROW_NUMBER() OVER (PARTITION BY student_id, topic_id ORDER BY session_date DESC) AS rn
                FROM PRACTICE_SESSION WHERE completed_flag = 1
            ) WHERE rn = 1
        ) latest ON pm.student_id = latest.student_id AND pm.topic_id = latest.topic_id
      ) WHERE student_id = :id ORDER BY weak_flag DESC, avg_score ASC`;
    const rows = await executeQuery(sql, { id: req.user!.id });
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** GET /api/students/analytics/moving-average */
router.get('/analytics/moving-average', async (req: Request, res: Response) => {
  try {
    const sql = `
      SELECT * FROM (
        SELECT session_id, student_id, topic_id, session_date, score_pct,
               ROUND(AVG(score_pct) OVER (PARTITION BY student_id, topic_id ORDER BY session_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS ma_3,
               ROUND(AVG(score_pct) OVER (PARTITION BY student_id, topic_id ORDER BY session_date ROWS BETWEEN 4 PRECEDING AND CURRENT ROW), 2) AS ma_5,
               ROW_NUMBER() OVER (PARTITION BY student_id, topic_id ORDER BY session_date) AS attempt_number
        FROM PRACTICE_SESSION WHERE completed_flag = 1
      ) WHERE student_id = :id ORDER BY topic_id, session_date`;
    const rows = await executeQuery(sql, { id: req.user!.id });
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** GET /api/students/analytics/weak-areas */
router.get('/analytics/weak-areas', async (req: Request, res: Response) => {
  try {
    const rows = await callRefCursor('SP_WEAK_AREA_REPORT', { p_student_id: req.user!.id });
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** GET /api/students/analytics/readiness */
router.get('/analytics/readiness', async (req: Request, res: Response) => {
  try {
    const rows = await executeQuery(
      `SELECT t.topic_name, sub.subject_name, pm.readiness_score
       FROM PERFORMANCE_METRICS pm
       JOIN TOPIC t ON pm.topic_id = t.topic_id
       JOIN SUBJECT sub ON t.subject_id = sub.subject_id
       WHERE pm.student_id = :id ORDER BY pm.readiness_score DESC`,
      { id: req.user!.id }
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

export default router;
