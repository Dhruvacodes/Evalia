/**
 * IAAPAS — Admin Routes
 * CRUD for questions, subjects, topics, students + admin analytics.
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { executeQuery, executeDML, callRefCursor } from '../db/connection';
import { authenticate, requireAdmin, validate } from '../middleware/auth';
import { questionService } from '../services/questionService';
import { seedService } from '../services/seedService';

const router = Router();

// ================================================================
// PUBLIC MASTER DATA
// ================================================================

/** GET /api/admin/branches */
router.get('/branches', async (_req: Request, res: Response) => {
  try { res.json(await executeQuery(`SELECT * FROM BRANCH WHERE is_active = 1 ORDER BY branch_name`)); }
  catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
});

/** GET /api/admin/academic-years */
router.get('/academic-years', async (_req: Request, res: Response) => {
  try { res.json(await executeQuery(`SELECT * FROM ACADEMIC_YEAR ORDER BY start_date DESC`)); }
  catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
});

/** GET /api/admin/analytics/leaderboard */
router.get('/analytics/leaderboard', async (req: Request, res: Response) => {
  try {
    const branchId = parseInt(req.query.branchId as string);
    const yearId = parseInt(req.query.yearId as string);
    const subjectId = req.query.subjectId ? parseInt(req.query.subjectId as string) : null;

    const rows = await callRefCursor('SP_GENERATE_LEADERBOARD', {
      p_branch_id: branchId,
      p_year_id: yearId,
      p_subject_id: subjectId,
    });
    res.json(rows);
  } catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
});

// All other admin routes require auth
router.use(authenticate, requireAdmin);

// ================================================================
// QUESTIONS
// ================================================================

/** GET /api/admin/questions — paginated list */
router.get('/questions', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const result = await questionService.getQuestions(page, limit, req.query);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** GET /api/admin/questions/:id — detail view */
router.get('/questions/:id', async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const q = await questionService.getQuestionById(id);
    if (!q) return res.status(404).json({ error: { message: 'Question not found' }});
    res.json({ data: q });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** POST /api/admin/questions — create question */
router.post('/questions', validate(z.object({
  topicId: z.number().int().positive(),
  questionText: z.string().min(10),
  optionA: z.string().min(1),
  optionB: z.string().min(1),
  optionC: z.string().min(1),
  optionD: z.string().min(1),
  correctOption: z.enum(['A', 'B', 'C', 'D']),
  difficultyLevel: z.number().int().min(1).max(5),
  explanation: z.string().optional(),
  tags: z.string().optional(),
})), async (req: Request, res: Response) => {
  try {
    const b = req.body;
    await executeDML(
      `INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d,
         correct_option, difficulty_level, explanation, tags, created_by)
       VALUES (SEQ_QUESTION.NEXTVAL, :topicId, :questionText, :optA, :optB, :optC, :optD,
         :correct, :diff, :explanation, :tags, :adminId)`,
      { topicId: b.topicId, questionText: b.questionText, optA: b.optionA, optB: b.optionB,
        optC: b.optionC, optD: b.optionD, correct: b.correctOption, diff: b.difficultyLevel,
        explanation: b.explanation || null, tags: b.tags || null, adminId: req.user!.id }
    );
    res.status(201).json({ message: 'Question created' });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** PATCH /api/admin/questions/:id — update question */
router.patch('/questions/:id', async (req: Request, res: Response) => {
  try {
    const qid = parseInt(req.params.id);
    const allowedFields: Record<string, string> = {
      questionText: 'question_text', optionA: 'option_a', optionB: 'option_b',
      optionC: 'option_c', optionD: 'option_d', correctOption: 'correct_option',
      difficultyLevel: 'difficulty_level', explanation: 'explanation', tags: 'tags',
    };
    const updates: string[] = [];
    const binds: any = { qid };

    for (const [key, col] of Object.entries(allowedFields)) {
      if (req.body[key] !== undefined) { updates.push(`${col} = :${key}`); binds[key] = req.body[key]; }
    }
    if (updates.length === 0) { res.status(400).json({ error: { message: 'No fields to update' } }); return; }

    await executeDML(`UPDATE QUESTION_BANK SET ${updates.join(', ')} WHERE question_id = :qid`, binds);
    res.json({ message: 'Question updated' });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** DELETE /api/admin/questions/:id — soft delete */
router.delete('/questions/:id', async (req: Request, res: Response) => {
  try {
    await executeDML(`UPDATE QUESTION_BANK SET is_active = 0 WHERE question_id = :id`, { id: parseInt(req.params.id) });
    res.json({ message: 'Question deactivated' });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** POST /api/admin/questions/bulk-import */
router.post('/questions/bulk-import', async (req: Request, res: Response) => {
  try {
    const { questions } = req.body;
    if (!Array.isArray(questions) || questions.length === 0) {
      res.status(400).json({ error: { message: 'Questions array required' } }); return;
    }

    let success = 0, failed = 0;
    const errors: any[] = [];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      try {
        await executeDML(
          `INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d,
            correct_option, difficulty_level, explanation, tags, created_by)
           VALUES (SEQ_QUESTION.NEXTVAL, :topicId, :questionText, :optA, :optB, :optC, :optD,
            :correct, :diff, :explanation, :tags, :adminId)`,
          { topicId: q.topicId, questionText: q.questionText, optA: q.optionA, optB: q.optionB,
            optC: q.optionC, optD: q.optionD, correct: q.correctOption, diff: q.difficultyLevel,
            explanation: q.explanation || null, tags: q.tags || null, adminId: req.user!.id }
        );
        success++;
      } catch (err: any) {
        failed++;
        errors.push({ row: i + 1, error: err.message });
      }
    }

    res.json({ success, failed, errors });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// ================================================================
// SUBJECTS & TOPICS
// ================================================================

/** GET /api/admin/subjects */
router.get('/subjects', async (req: Request, res: Response) => {
  try {
    let sql = `
      SELECT s.subject_id, s.subject_code, s.subject_name,
             s.credits, s.is_active,
             b.branch_name, b.branch_code,
             ay.year_label, ay.semester,
             COUNT(t.topic_id) AS topic_count
      FROM SUBJECT s
      JOIN BRANCH b ON s.branch_id = b.branch_id
      JOIN ACADEMIC_YEAR ay ON s.year_id = ay.year_id
      LEFT JOIN TOPIC t ON s.subject_id = t.subject_id AND t.is_active = 1
      WHERE 1=1
    `;
    const binds: any = {};
    if (req.query.branchId) { sql += ' AND s.branch_id = :branchId'; binds.branchId = parseInt(req.query.branchId as string); }
    if (req.query.yearId) { sql += ' AND s.year_id = :yearId'; binds.yearId = parseInt(req.query.yearId as string); }
    if (req.query.isActive !== undefined) { sql += ' AND s.is_active = :isActive'; binds.isActive = parseInt(req.query.isActive as string); }

    sql += `
      GROUP BY s.subject_id, s.subject_code, s.subject_name, s.credits, s.is_active,
               b.branch_name, b.branch_code, ay.year_label, ay.semester
      ORDER BY b.branch_name, s.subject_name
    `;

    const rows = await executeQuery(sql, binds);
    res.json(rows || []);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** POST /api/admin/subjects */
router.post('/subjects', validate(z.object({
  subjectCode: z.string().min(2).max(20),
  subjectName: z.string().min(2),
  branchId: z.number().int().positive(),
  yearId: z.number().int().positive(),
  credits: z.number().optional(),
  description: z.string().optional(),
})), async (req: Request, res: Response) => {
  try {
    const b = req.body;
    await executeDML(
      `INSERT INTO SUBJECT (subject_id, subject_code, subject_name, branch_id, year_id, credits, description, created_by)
       VALUES (SEQ_SUBJECT.NEXTVAL, :code, :name, :branchId, :yearId, :credits, :desc, :adminId)`,
      { code: b.subjectCode, name: b.subjectName, branchId: b.branchId, yearId: b.yearId,
        credits: b.credits || null, desc: b.description || null, adminId: req.user!.id }
    );
    res.status(201).json({ message: 'Subject created' });
  } catch (err: any) {
    res.status(err.httpStatus || 500).json({ error: { message: err.message } });
  }
});

/** GET /api/admin/topics?subjectId= */
router.get('/topics', async (req: Request, res: Response) => {
  try {
    let sql = `SELECT t.*, (SELECT COUNT(*) FROM QUESTION_BANK qb WHERE qb.topic_id = t.topic_id AND qb.is_active = 1) AS question_count
               FROM TOPIC t WHERE t.is_active = 1`;
    const binds: any = {};
    if (req.query.subjectId) { sql += ' AND t.subject_id = :subjectId'; binds.subjectId = parseInt(req.query.subjectId as string); }
    sql += ' ORDER BY t.order_sequence';
    res.json(await executeQuery(sql, binds));
  } catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
});

/** POST /api/admin/topics */
router.post('/topics', validate(z.object({
  topicName: z.string().min(2),
  subjectId: z.number().int().positive(),
  weightage: z.number().optional(),
  orderSequence: z.number().int().optional(),
  description: z.string().optional(),
})), async (req: Request, res: Response) => {
  try {
    const b = req.body;
    await executeDML(
      `INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, description)
       VALUES (SEQ_TOPIC.NEXTVAL, :name, :subjectId, :wt, :ord, :desc)`,
      { name: b.topicName, subjectId: b.subjectId, wt: b.weightage || 1.0, ord: b.orderSequence || 1, desc: b.description || null }
    );
    res.status(201).json({ message: 'Topic created' });
  } catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
});

// ================================================================
// STUDENTS (admin management)
// ================================================================

/** GET /api/admin/students */
router.get('/students', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;

    let where = '1=1';
    const binds: any = {};
    if (req.query.branchId) { where += ' AND s.branch_id = :branchId'; binds.branchId = parseInt(req.query.branchId as string); }
    if (req.query.yearId) { where += ' AND s.year_id = :yearId'; binds.yearId = parseInt(req.query.yearId as string); }

    const rows = await executeQuery(
      `SELECT s.student_id, s.roll_number, s.email, s.full_name, s.total_xp, s.streak_days,
              s.is_active, b.branch_name, ay.year_label,
              (SELECT COUNT(*) FROM PRACTICE_SESSION ps WHERE ps.student_id = s.student_id AND ps.completed_flag = 1) AS session_count
       FROM STUDENT s JOIN BRANCH b ON s.branch_id = b.branch_id JOIN ACADEMIC_YEAR ay ON s.year_id = ay.year_id
       WHERE ${where} ORDER BY s.full_name
       OFFSET :off ROWS FETCH NEXT :lim ROWS ONLY`, { ...binds, off: offset, lim: limit }
    );

    const countResult = await executeQuery<any>(
      `SELECT COUNT(*) AS cnt FROM STUDENT s WHERE ${where}`, binds
    );

    res.json({ data: rows, total: countResult[0]?.cnt || 0, page, limit });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

/** PATCH /api/admin/students/:id/status */
router.patch('/students/:id/status', async (req: Request, res: Response) => {
  try {
    const { isActive } = req.body;
    await executeDML(`UPDATE STUDENT SET is_active = :active WHERE student_id = :id`,
      { active: isActive ? 1 : 0, id: parseInt(req.params.id) });
    res.json({ message: 'Student status updated' });
  } catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
});

// ================================================================
// ADMIN ANALYTICS
// ================================================================

/** GET /api/admin/analytics/overview */
router.get('/analytics/overview', async (_req: Request, res: Response) => {
  try {
    const stats = await executeQuery(
      `SELECT
         (SELECT COUNT(*) FROM STUDENT WHERE is_active = 1) AS total_students,
         (SELECT COUNT(*) FROM QUESTION_BANK WHERE is_active = 1) AS total_questions,
         (SELECT COUNT(*) FROM PRACTICE_SESSION WHERE TRUNC(session_date) = TRUNC(SYSDATE)) AS sessions_today,
         (SELECT ROUND(NVL(AVG(score_pct), 0), 2) FROM PRACTICE_SESSION WHERE completed_flag = 1) AS avg_platform_score
       FROM DUAL`
    );
    res.json(stats[0]);
  } catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
});



/** GET /api/admin/analytics/daily-activity */
router.get('/analytics/daily-activity', async (_req: Request, res: Response) => {
  try {
    const rows = await executeQuery(
      `SELECT TRUNC(session_date) AS day, COUNT(*) AS session_count
       FROM PRACTICE_SESSION
       WHERE session_date > SYSDATE - 30
       GROUP BY TRUNC(session_date)
       ORDER BY day`
    );
    res.json(rows);
  } catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
});

// ================================================================
// MASTER DATA: BRANCHES & ACADEMIC YEARS
// ================================================================


/** POST /api/admin/branches */
router.post('/branches', validate(z.object({
  branchCode: z.string().min(2).max(10),
  branchName: z.string().min(2),
  description: z.string().optional(),
})), async (req: Request, res: Response) => {
  try {
    await executeDML(
      `INSERT INTO BRANCH (branch_id, branch_code, branch_name, description)
       VALUES (SEQ_BRANCH.NEXTVAL, :code, :name, :desc)`,
      { code: req.body.branchCode, name: req.body.branchName, desc: req.body.description || null }
    );
    res.status(201).json({ message: 'Branch created' });
  } catch (err: any) { res.status(err.httpStatus || 500).json({ error: { message: err.message } }); }
});


/** POST /api/admin/academic-years */
router.post('/academic-years', validate(z.object({
  yearLabel: z.string().min(2),
  semester: z.number().int().min(1).max(2),
  startDate: z.string(),
  endDate: z.string(),
  isCurrent: z.number().int().min(0).max(1).optional(),
})), async (req: Request, res: Response) => {
  try {
    const b = req.body;
    await executeDML(
      `INSERT INTO ACADEMIC_YEAR (year_id, year_label, semester, start_date, end_date, is_current)
       VALUES (SEQ_ACADEMIC_YEAR.NEXTVAL, :label, :sem, TO_DATE(:startDate, 'YYYY-MM-DD'), TO_DATE(:endDate, 'YYYY-MM-DD'), :isCurrent)`,
      { label: b.yearLabel, sem: b.semester, startDate: b.startDate, endDate: b.endDate, isCurrent: b.isCurrent || 0 }
    );
    res.status(201).json({ message: 'Academic year created' });
  } catch (err: any) { res.status(err.httpStatus || 500).json({ error: { message: err.message } }); }
});

/** POST /api/admin/seed */
router.post('/seed', async (req: Request, res: Response) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: { message: 'Seed not allowed in production' } });
  }
  if (req.user?.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ error: { message: 'Only superadmins can seed the database' } });
  }

  try {
    const result = await seedService.runSeed();
    res.json({ message: 'Seed completed', statementsExecuted: result });
  } catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
});

export default router;
