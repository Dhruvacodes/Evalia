require('dotenv').config();
const oracledb = require('oracledb');

async function seedQuestions() {
  oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
  oracledb.autoCommit = true;

  let conn;
  try {
    conn = await oracledb.getConnection({
      user: process.env.ORACLE_USER,
      password: process.env.ORACLE_PASSWORD,
      connectString: process.env.ORACLE_CONNECTION_STRING
    });

    console.log("Fetching Branch and Year...");
    const branches = await conn.execute(`SELECT branch_id FROM BRANCH WHERE branch_code = 'CS'`);
    const years = await conn.execute(`SELECT year_id FROM ACADEMIC_YEAR WHERE semester = 2`);
    
    if (branches.rows.length === 0 || years.rows.length === 0) {
      console.log("Branch or Year not found! Run seed.js first.");
      return;
    }
    const branchId = branches.rows[0].BRANCH_ID;
    const yearId = years.rows[0].YEAR_ID;

    console.log("Creating Subject 'Database Systems'...");
    await conn.execute(`
      INSERT INTO SUBJECT (subject_id, subject_code, subject_name, branch_id, year_id, credits, description)
      SELECT SEQ_SUBJECT.NEXTVAL, 'CS204', 'Database Management Systems', :b, :y, 4, 'Intro to DB'
      FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM SUBJECT WHERE subject_code = 'CS204')`, [branchId, yearId]);

    const subj = await conn.execute(`SELECT subject_id FROM SUBJECT WHERE subject_code = 'CS204'`);
    const subjectId = subj.rows[0].SUBJECT_ID;

    console.log("Creating Topics...");
    const topics = [
      { name: 'SQL Fundamentals', order: 1 },
      { name: 'Normalization', order: 2 },
      { name: 'Transactions & Concurrency', order: 3 }
    ];

    for (const t of topics) {
      await conn.execute(`
        INSERT INTO TOPIC (topic_id, topic_name, subject_id, order_sequence)
        SELECT SEQ_TOPIC.NEXTVAL, :n, :s, :o
        FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM TOPIC WHERE topic_name = :n2 AND subject_id = :s2)`,
        [t.name, subjectId, t.order, t.name, subjectId]);
    }

    console.log("Creating Questions...");
    // Clear out old questions for these topics to prevent infinite duplication
    await conn.execute(`DELETE FROM QUESTION_BANK WHERE topic_id IN (SELECT topic_id FROM TOPIC WHERE subject_id = :s)`, [subjectId]);

    const tops = await conn.execute(`SELECT topic_id, topic_name FROM TOPIC WHERE subject_id = :s`, [subjectId]);
    
    let qCount = 0;
    for (const row of tops.rows) {
      const topicId = row.TOPIC_ID;
      const tname = row.TOPIC_NAME;

      // Add 15 questions per topic across difficulty 1-5
      for (let d = 1; d <= 5; d++) {
        for (let i = 1; i <= 3; i++) {
            await conn.execute(`
            INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation)
            VALUES (SEQ_QUESTION.NEXTVAL, :tid, :qt, :oa, :ob, :oc, :od, :cop, :diff, :exp)`,
            [
                topicId, 
                `What is a key concept of ${tname} (Sample ${i})?`,
                'Option A concept', 'Option B concept', 'Option C concept', 'Option D concept',
                ['A','B','C','D'][Math.floor(Math.random()*4)],
                d,
                'This is an automatically generated sample explanation.'
            ]
            );
            qCount++;
        }
      }
    }

    console.log(`✅ Successfully seeded ${qCount} questions!`);

  } catch (err) {
    console.error("Error seeding questions:", err);
  } finally {
    if (conn) {
      try { await conn.close(); } catch(e) {}
    }
  }
}

seedQuestions();
