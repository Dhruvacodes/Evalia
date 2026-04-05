require('dotenv').config();
const oracledb = require('oracledb');
const bcrypt = require('bcryptjs');

async function seed() {
  oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
  oracledb.autoCommit = true;

  let conn;
  try {
    conn = await oracledb.getConnection({
      user: process.env.ORACLE_USER,
      password: process.env.ORACLE_PASSWORD,
      connectString: process.env.ORACLE_CONNECTION_STRING
    });

    console.log("Seeding Master Data...");

    // Insert Admin
    const hash = await bcrypt.hash('admin123', 10);
    try {
      await conn.execute(
        `INSERT INTO ADMIN (admin_id, username, email, full_name, password_hash, role)
         VALUES (SEQ_ADMIN.NEXTVAL, 'admin', 'admin@evalia.edu', 'System Admin', :hash, 'SUPER_ADMIN')`,
        { hash }
      );
      console.log("✅ Admin added (Username: admin, Password: admin123)");
    } catch(e) { console.log("Admin exists or error:", e.message); }

    // Insert Branch
    try {
      await conn.execute(`INSERT INTO BRANCH (branch_id, branch_name, branch_code) VALUES (SEQ_BRANCH.NEXTVAL, 'Computer Science', 'CS')`);
      await conn.execute(`INSERT INTO BRANCH (branch_id, branch_name, branch_code) VALUES (SEQ_BRANCH.NEXTVAL, 'Information Tech', 'IT')`);
      console.log("✅ Branches (CS, IT) added");
    } catch(e) { console.log("Branch exist or error:", e.message); }

    // Insert Academic Year
    try {
      await conn.execute(`INSERT INTO ACADEMIC_YEAR (year_id, year_label, semester, start_date, end_date, is_current) VALUES (SEQ_ACADEMIC_YEAR.NEXTVAL, 'First Year', 1, SYSDATE, SYSDATE + 180, 1)`);
      await conn.execute(`INSERT INTO ACADEMIC_YEAR (year_id, year_label, semester, start_date, end_date, is_current) VALUES (SEQ_ACADEMIC_YEAR.NEXTVAL, 'Second Year', 2, SYSDATE, SYSDATE + 180, 0)`);
      console.log("✅ Academic Years (Sem 1, Sem 2) added");
    } catch(e) { console.log("Year exist or error:", e.message); }

    console.log("Done seeding!");
  } catch (err) {
    console.error(err);
  } finally {
    if (conn) {
      try { await conn.close(); } catch(e) {}
    }
  }
}

seed();
