import { executeQuery } from '../db/connection';

export const subjectService = {
  async getSubjects(branchId?: number, yearId?: number) {
    let sql = `
      SELECT s.*, b.branch_name, ay.year_label,
             (SELECT COUNT(*) FROM TOPIC t WHERE t.subject_id = s.subject_id AND t.is_active = 1) AS topic_count
      FROM SUBJECT s
      JOIN BRANCH b ON s.branch_id = b.branch_id
      JOIN ACADEMIC_YEAR ay ON s.year_id = ay.year_id
      WHERE s.is_active = 1
    `;
    const binds: any = {};
    if (branchId) {
      sql += ' AND s.branch_id = :branchId';
      binds.branchId = branchId;
    }
    if (yearId) {
      sql += ' AND s.year_id = :yearId';
      binds.yearId = yearId;
    }
    sql += ' ORDER BY s.subject_name';
    
    return await executeQuery<any>(sql, binds);
  }
};
