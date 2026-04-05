import { seedService } from './db/seedService_temp';
import { initPool, closePool } from './db/connection';

async function run() {
  await initPool();
  try {
    const res = await seedService.runSeed();
    console.log('RES:', res);
  } catch (err: any) {
    console.error('FAIL:', err);
  }
  await closePool();
}
run();
