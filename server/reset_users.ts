import 'dotenv/config';
import { executeDML, initPool, closePool } from './src/db/connection';

async function resetUsers() {
  await initPool();
  const tables = [
    'SESSION_RESULT',
    'PRACTICE_SESSION',
    'STUDENT'
  ];
  
  for (const table of tables) {
    try {
      console.log(`Deleting from ${table}...`);
      await executeDML(`DELETE FROM ${table}`);
      console.log(`Cleared ${table}`);
    } catch (err: any) {
      console.error(`Failed to clear ${table}:`, err.message);
    }
  }
  await closePool();
  process.exit(0);
}

resetUsers();
