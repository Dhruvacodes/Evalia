import { executeQuery } from '../db/connection';

export const metaService = {
  async getBranches() {
    return await executeQuery<any>(`
      SELECT branch_id as "id", branch_name as "name", branch_code as "code" 
      FROM BRANCH 
      WHERE is_active = 1 
      ORDER BY branch_name
    `);
  },
  
  async getAcademicYears() {
    return await executeQuery<any>(`
      SELECT year_id as "id", year_label as "label", semester as "semester" 
      FROM ACADEMIC_YEAR 
      ORDER BY start_date DESC
    `);
  }
};
