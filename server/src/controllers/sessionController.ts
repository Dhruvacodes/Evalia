import { Request, Response } from 'express';
import oracledb from 'oracledb';
import { executeQuery, executeDML, executeStoredProcedure } from '../db/connection';

export const sessionController = {
  // POST /api/students/sessions/start
  async startSession(req: Request, res: Response): Promise<void> {
    try {
      const studentId = req.user!.id;
      const { topicId, numQuestions, difficultyMode } = req.body;

      if (!topicId || !numQuestions || numQuestions < 5 || numQuestions > 30 || !['ADAPTIVE', 'EASY', 'MEDIUM', 'HARD', 'MIXED'].includes(difficultyMode)) {
        res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Invalid start session parameters' } });
        return;
      }

      // Verify topic
      const topicRes = await executeQuery(`SELECT topic_id FROM TOPIC WHERE topic_id = :id AND is_active = 1`, { id: topicId });
      if (topicRes.length === 0) { res.status(404).json({ error: { code: 'TOPIC_NOT_FOUND', message: 'Topic does not exist' } }); return; }

      // Count total available Qs
      const qCount = await executeQuery<any>(`SELECT COUNT(*) as cnt FROM QUESTION_BANK WHERE topic_id = :id AND is_active = 1`, { id: topicId });
      if (qCount[0].cnt < 3) { res.status(422).json({ error: { code: 'INSUFFICIENT_QUESTIONS', message: 'Not enough active questions.' } }); return; }

      // Map Difficulty
      const pm = await executeQuery<any>(`SELECT avg_score FROM PERFORMANCE_METRICS WHERE student_id = :u AND topic_id = :t`, { u: studentId, t: topicId });
      const avgScore = pm.length > 0 ? pm[0].avg_score : null;

      let filter = '';
      if (difficultyMode === 'EASY') filter = 'AND difficulty_level IN (1,2)';
      else if (difficultyMode === 'MEDIUM') filter = 'AND difficulty_level IN (2,3,4)';
      else if (difficultyMode === 'HARD') filter = 'AND difficulty_level IN (4,5)';
      else if (difficultyMode === 'ADAPTIVE') {
        if (avgScore === null) filter = 'AND difficulty_level IN (1,2,3)';
        else if (avgScore > 80) filter = 'AND difficulty_level IN (3,4,5)';
        else if (avgScore > 50) filter = 'AND difficulty_level IN (2,3,4)';
        else filter = 'AND difficulty_level IN (1,2)';
      }

      // Anti-Join query: Avoid recent Qs
      const antiJoinSql = `
        SELECT question_id, question_text, option_a, option_b, option_c, option_d, difficulty_level
        FROM QUESTION_BANK qb
        WHERE topic_id = :t AND is_active = 1 ${filter}
          AND NOT EXISTS (
            SELECT 1 FROM ATTEMPT_LOG al
            JOIN PRACTICE_SESSION ps ON al.session_id = ps.session_id
            WHERE al.question_id = qb.question_id
              AND ps.student_id = :u
              AND ps.session_date > SYSDATE - 30
          )
        ORDER BY DBMS_RANDOM.VALUE FETCH FIRST :num ROWS ONLY
      `;

      let questions = await executeQuery(antiJoinSql, { t: topicId, u: studentId, num: numQuestions });

      // Fallback
      if (questions.length < 3) {
        const fallbackSql = `
          SELECT question_id, question_text, option_a, option_b, option_c, option_d, difficulty_level
          FROM QUESTION_BANK
          WHERE topic_id = :t AND is_active = 1 ${filter}
          ORDER BY DBMS_RANDOM.VALUE FETCH FIRST :num ROWS ONLY
        `;
        questions = await executeQuery(fallbackSql, { t: topicId, num: numQuestions });
      }

      // If still none...
      if (questions.length === 0) { res.status(404).json({ error: { code: 'NO_QUESTIONS_AVAILABLE', message: 'No questions match.' } }); return; }

      // Insert session
      let sessionId;
      try {
        const sessionResult = await executeQuery(
          `INSERT INTO PRACTICE_SESSION (session_id, student_id, topic_id, num_questions, difficulty_mix)
           VALUES (SEQ_SESSION.NEXTVAL, :studentId, :topicId, :numQ, :diffMode)
           RETURNING session_id INTO :sessionId`,
          {
            studentId, topicId, numQ: questions.length, diffMode: difficultyMode,
            sessionId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
          }
        );
        sessionId = (sessionResult as any).sessionId || (sessionResult as any)[0];
      } catch (e: any) {
        if (e.message?.includes('ORA-20001')) { res.status(429).json({ error: { code: 'DAILY_LIMIT_REACHED', message: 'Limit' } }); return; }
        throw e;
      }

      res.status(201).json({ sessionId, questions });
    } catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
  },

  // POST /api/students/sessions/:sessionId/answer
  async submitAnswer(req: Request, res: Response): Promise<void> {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const studentId = req.user!.id;
      const { questionId, selectedOption, timeTakenSec } = req.body;

      const sessions = await executeQuery(`SELECT session_id FROM PRACTICE_SESSION WHERE session_id = :s AND student_id = :u AND completed_flag = 0`, { s: sessionId, u: studentId });
      if (sessions.length === 0) { res.status(403).json({ error: { code: 'INVALID_SESSION', message: 'Session invalid/completed.' } }); return; }

      const qResult = await executeQuery<any>(`SELECT correct_option, explanation FROM QUESTION_BANK WHERE question_id = :q`, { q: questionId });
      if (qResult.length === 0) { res.status(404).json({ error: { code: 'QUESTION_NOT_FOUND', message: 'Q not found' } }); return; }

      const correctOption = qResult[0].correct_option || qResult[0].correctOption;
      const explanation = qResult[0].explanation;
      const isCorrect = selectedOption === correctOption ? 1 : 0;
      const isSkipped = !selectedOption ? 1 : 0;

      await executeDML(
        `INSERT INTO ATTEMPT_LOG (log_id, session_id, student_id, question_id, selected_option, is_correct, time_taken_sec, skipped_flag)
         VALUES (SEQ_ATTEMPT_LOG.NEXTVAL, :s, :u, :q, :sel, :isc, :time, :skip)`,
        { s: sessionId, u: studentId, q: questionId, sel: selectedOption || null, isc: isCorrect, time: timeTakenSec, skip: isSkipped }
      );

      if (isCorrect) await executeDML(`UPDATE PRACTICE_SESSION SET correct_count = correct_count + 1 WHERE session_id = :s`, { s: sessionId });

      res.json({
        isCorrect: isCorrect === 1,
        correctOption,
        explanation
      });
    } catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
  },

  // POST /api/students/sessions/:sessionId/complete
  async completeSession(req: Request, res: Response): Promise<void> {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const studentId = req.user!.id;
      const { durationSeconds } = req.body;

      await executeDML(
        `UPDATE PRACTICE_SESSION SET completed_flag = 1, duration_seconds = :d WHERE session_id = :s AND student_id = :u`,
        { d: durationSeconds, s: sessionId, u: studentId }
      );

      const qs = await executeQuery<any>(`SELECT topic_id FROM PRACTICE_SESSION WHERE session_id = :s`, { s: sessionId });
      if (qs.length > 0) {
        await executeStoredProcedure('SP_COMPUTE_PERFORMANCE_METRICS', { p_student_id: studentId, p_topic_id: qs[0].topic_id || qs[0].topicId });
      }

      res.json({ message: 'Session compiled seamlessly' });
    } catch (err: any) { res.status(500).json({ error: { message: err.message } }); }
  }
};
