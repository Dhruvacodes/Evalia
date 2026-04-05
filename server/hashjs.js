const fs = require('fs');
const b = require('bcryptjs');

const st = b.hashSync('Student@123', 10);
const ad = b.hashSync('Admin@123', 10);

const sql = `
UPDATE STUDENT SET password_hash = '${st}' WHERE email = 'alice@cse.edu';
UPDATE STUDENT SET password_hash = '${st}' WHERE email = 'bob@cse.edu';
UPDATE ADMIN SET password_hash = '${ad}' WHERE username = 'superadmin';
COMMIT;
EXIT;
`;
fs.writeFileSync('patch_db.sql', sql);
console.log('SQL Patch created successfully.');
