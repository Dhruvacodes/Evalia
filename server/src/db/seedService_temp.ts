import fs from 'fs';
import path from 'path';
import { executeDML } from './connection';

export const seedService = {
  async runSeed() {
    const seedPath = path.join(__dirname, 'seed.sql');
    const sqlText = fs.readFileSync(seedPath, 'utf8');
    
    // strip out ONLY pure comment lines and remove comments dynamically
    const cleanSqlText = sqlText.split('\n').filter(line => !line.trim().startsWith('--')).join('\n');
    const blocks = cleanSqlText.split('----------------------------------------');
    
    let success = 0;
    
    for (let block of blocks) {
      const stmts = block.split(';').map(s => s.trim()).filter(s => s.length > 0);
      for (const stmt of stmts) {
        try {
          await executeDML(stmt);
          success++;
        } catch (err: any) {
          if (!err.message.includes('ORA-00001') && !err.message.includes('ORA-02292')) {
            console.error('Seed error on statement', stmt, err.message);
          }
        }
      }
    }
    return success;
  }
};
