import { executeQuery } from '../db/connection';

export const topicService = {
  async getTopics(subjectId?: number) {
    let sql = `
      SELECT t.*, 
             (SELECT COUNT(*) FROM QUESTION_BANK qb WHERE qb.topic_id = t.topic_id AND qb.is_active = 1) AS question_count
      FROM TOPIC t 
      WHERE t.is_active = 1
    `;
    const binds: any = {};
    if (subjectId) {
      sql += ' AND t.subject_id = :subjectId';
      binds.subjectId = subjectId;
    }
    sql += ' ORDER BY t.order_sequence';

    return await executeQuery<any>(sql, binds);
  }
};
