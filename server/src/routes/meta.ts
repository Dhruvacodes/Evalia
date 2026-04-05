import { Router } from 'express';
import { executeQuery } from '../db/connection';

const router = Router();

// GET /api/meta/branches
router.get('/branches', async (req, res, next) => {
  try {
    const branches = await executeQuery(
      `SELECT branch_id, branch_code, branch_name 
       FROM BRANCH 
       WHERE is_active = 1 
       ORDER BY branch_name`
    );
    res.json(branches || []);
  } catch (err) {
    next(err);
  }
});

// GET /api/meta/years
router.get('/years', async (req, res, next) => {
  try {
    const years = await executeQuery(
      `SELECT year_id, year_label, semester, is_current 
       FROM ACADEMIC_YEAR 
       ORDER BY year_id DESC`
    );
    res.json(years || []);
  } catch (err) {
    next(err);
  }
});

// GET /api/meta/subjects
router.get('/subjects', async (req, res, next) => {
  try {
    const { branchId, yearId } = req.query;

    if (!branchId || !yearId || isNaN(Number(branchId)) || isNaN(Number(yearId))) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'branchId and yearId must be valid numbers' } });
    }

    const subjects = await executeQuery(
      `SELECT subject_id, subject_code, subject_name, credits
       FROM SUBJECT
       WHERE branch_id = :branchId AND year_id = :yearId AND is_active = 1
       ORDER BY subject_name`,
      { branchId: Number(branchId), yearId: Number(yearId) }
    );
    res.json(subjects || []);
  } catch (err) {
    next(err);
  }
});

// GET /api/meta/topics
router.get('/topics', async (req, res, next) => {
  try {
    const { subjectId } = req.query;

    if (!subjectId || isNaN(Number(subjectId))) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'subjectId must be a valid number' } });
    }

    const topics = await executeQuery(
      `SELECT t.topic_id, t.topic_name, t.weightage, t.order_sequence,
              COUNT(q.question_id) AS question_count
       FROM TOPIC t
       LEFT JOIN QUESTION_BANK q ON t.topic_id = q.topic_id AND q.is_active = 1
       WHERE t.subject_id = :subjectId AND t.is_active = 1
       GROUP BY t.topic_id, t.topic_name, t.weightage, t.order_sequence
       ORDER BY t.order_sequence`,
      { subjectId: Number(subjectId) }
    );
    res.json(topics || []);
  } catch (err) {
    next(err);
  }
});

export default router;
