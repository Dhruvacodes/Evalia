import { seedService } from './src/services/seedService';

seedService.runSeed()
  .then(res => { console.log('Successfully modified boundaries:', res); process.exit(0); })
  .catch(err => { console.error('Error:', err); process.exit(1); });
