const oracledb = require('oracledb');
const bcrypt = require('bcrypt');

async function run() {
  try {
    const conn = await oracledb.getConnection({
      user: 'Dhruv', password: 'pass123', connectionString: 'localhost:1521/XEPDB1'
    });
    
    // Check what is in STUDENT
    const students = await conn.execute(`SELECT email, password_hash FROM STUDENT`);
    console.log("STUDENT ROWS:", students.rows);

    const admins = await conn.execute(`SELECT username, password_hash FROM ADMIN`);
    console.log("ADMIN ROWS:", admins.rows);

    // If alice doesn't exist, we know the seed failed.
    // If she exists, maybe the hash is mismatched, let's fix it.
    const studentHash = bcrypt.hashSync('Student@123', 10);
    const adminHash = bcrypt.hashSync('Admin@123', 10);
    
    await conn.execute(`UPDATE STUDENT SET password_hash = :h WHERE email = 'alice@cse.edu'`, { h: studentHash }, { autoCommit: true });
    await conn.execute(`UPDATE ADMIN SET password_hash = :h WHERE username = 'superadmin'`, { h: adminHash }, { autoCommit: true });
    
    console.log("Passwords patched.");
    
    await conn.close();
  } catch (e) {
    console.error(e);
  }
}
run();
