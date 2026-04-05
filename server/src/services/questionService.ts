import { executeQuery } from '../db/connection';

export const questionService = {
  async getQuestions(page: number, limit: number, filters: any = {}) {
    const offset = (page - 1) * limit;
    let where = '1=1';
    const binds: any = {};
    
    if (filters.topicId) { where += ' AND qb.topic_id = :topicId'; binds.topicId = parseInt(filters.topicId); }
    if (filters.subjectId) { where += ' AND sub.subject_id = :subjectId'; binds.subjectId = parseInt(filters.subjectId); }
    if (filters.difficultyLevel) { where += ' AND qb.difficulty_level = :diff'; binds.diff = parseInt(filters.difficultyLevel); }
    if (filters.search) { where += ` AND UPPER(qb.question_text) LIKE '%' || UPPER(:search) || '%'`; binds.search = filters.search; }
    
    const countSql = `
      SELECT COUNT(*) AS total FROM QUESTION_BANK qb
      JOIN TOPIC t ON qb.topic_id = t.topic_id
      JOIN SUBJECT sub ON t.subject_id = sub.subject_id
      WHERE ${where}
    `;
    const countResult = await executeQuery<any>(countSql, binds);
    const total = countResult[0]?.total || 0;

    const sql = `
      SELECT
        qb.question_id,
        qb.question_text,
        qb.option_a, qb.option_b, qb.option_c, qb.option_d,
        qb.correct_option,
        qb.difficulty_level,
        qb.explanation,
        qb.times_attempted,
        qb.times_correct,
        qb.is_active,
        qb.created_at,
        t.topic_name,
        sub.subject_name,
        sub.subject_id,
        t.topic_id,
        CASE WHEN qb.times_attempted > 0
          THEN ROUND(qb.times_correct / qb.times_attempted * 100, 1)
          ELSE NULL
        END AS success_rate
      FROM QUESTION_BANK qb
      JOIN TOPIC t ON qb.topic_id = t.topic_id
      JOIN SUBJECT sub ON t.subject_id = sub.subject_id
      WHERE ${where}
      ORDER BY qb.created_at DESC
      OFFSET :off ROWS FETCH NEXT :lim ROWS ONLY
    `;
    
    const rows = await executeQuery(sql, { ...binds, off: offset, lim: limit });
    return { questions: rows || [], pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  },

  async getQuestionById(id: number) {
    const rows = await executeQuery<any>(`
      SELECT qb.question_id, qb.topic_id, t.topic_name, sub.subject_name, qb.question_text, 
             qb.option_a, qb.option_b, qb.option_c, qb.option_d, qb.correct_option, 
             qb.difficulty_level, qb.explanation, qb.tags
      FROM QUESTION_BANK qb
      JOIN TOPIC t ON qb.topic_id = t.topic_id
      JOIN SUBJECT sub ON t.subject_id = sub.subject_id
      WHERE qb.question_id = :id AND qb.is_active = 1
    `, { id });
    return rows[0] || null;
  }
};
