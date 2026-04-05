require('dotenv').config();
const oracledb = require('oracledb');
async function test() {
  try {
    const pool = await oracledb.createPool({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: process.env.DB_CONNECT_STRING,
      poolMin: 4, poolMax: 10
    });
    console.log("POOL SUCCESS!");
    await pool.close();
  } catch(e) {
    console.error("FAIL:", e);
  }
}
test();
