import 'dotenv/config';
import { seedService } from './src/services/seedService';
import { initPool, closePool } from './src/db/connection';

async function run() {
  await initPool();
  try {
    const res = await seedService.runSeed();
    console.log('Result:', res);
  } catch (err) {
    console.error('Error:', err);
  }
  await closePool();
  process.exit(0);
}
run();
