import fs from 'fs';
import path from 'path';
import { executeDML } from '../db/connection';

export const seedService = {
  async runSeed() {
    const seedPath = path.join(__dirname, '..', 'db', 'seed.sql');
    const sqlText = fs.readFileSync(seedPath, 'utf8');
    
    const blocks = sqlText.split('----------------------------------------');
    let success = 0;
    
    for (let block of blocks) {
      // Remove all lines starting with --
      const cleanBlock = block.split('\n').filter(line => !line.trim().startsWith('--')).join('\n');
      
      const stmts = cleanBlock.split(';').map(s => s.trim()).filter(s => s.length > 0);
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
